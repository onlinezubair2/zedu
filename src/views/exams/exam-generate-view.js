// src/views/exams/exam-generate-view.js
// Exam generation view (Rev4 G1.1-G1.4 UI). Drives the existing deterministic
// generation service from the browser: pick set count + template + optional QR
// (with reuse warning), preview the dry-run, then commit atomically (DOCX paper
// + bubble sheet per set + native keys + generation record). Extends View;
// mutations via app.*; textContent only.
import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { generateExam } from '../../services/exam-generation.js';
import { buildRenderModel, renderQuestionPaperDocx } from '../../services/question-paper-docx.js';
import { QR_REUSE_WARNING } from '../../services/bubble-sheet-generation.js';
import { listTemplates, renderTemplate } from '../../services/sheet-templates.js';
import { buildUsageRecord, DEFAULT_BILLING_FLAGS } from '../../services/billing.js';
import { sha256Hex } from '../../services/hash-util.js';

export default class ExamGenerateView extends View {
  render() {
    this.examId = this.ctx.query?.id || null;
    this.exam = null;
    this.questions = [];
    this.draft = null;
    this._bubblePdfBySet = {};

    // D-075: question-paper generation (MCQ + True/False) is deferred. The
    // pre-designed blank sheets (S50/S100/S150/S200) remain on the Sheets page.
    this.root = this.createElement('article', { class: 'view exam-generate__view' }, [
      this.createElement('header', {}, [
        this.createElement('h1', {}, [t('generate.title')]),
        this.examId ? this.backLink(`/exams/detail?id=${this.examId}`) : null,
      ]),
      this.createElement('div', { class: 'view__body' }, [
        this.createElement('div', { class: 'card coming' }, [
          this.createElement('h2', { class: 'coming__title' }, [t('generate.soonTitle')]),
          this.createElement('p', { class: 'help-text' }, [t('generate.soonBody')]),
        ]),
      ]),
    ]);
    return this.root;
  }

  async _load() {
    try {
      const exams = await this.app.getAllExams();
      this.exam = (exams || []).find((e) => e.id === this.examId) || null;
      this.questions = (await this.app.getQuestionsByExam(this.examId) || []).filter((q) => q.status === 'approved');
      this._renderConfig();
    } catch (err) {
      this.root.querySelector('#gen-config').textContent = `Error: ${err.message}`;
    }
  }

  _renderConfig() {
    const mount = this.root.querySelector('#gen-config');
    mount.textContent = '';
    const bCount = this.questions.filter((q) => q.section === 'B').length;
    const cCount = this.questions.filter((q) => q.section === 'C').length;

    const setCountInput = this.createElement('input', { type: 'number', min: '1', max: '99', value: '2', class: 'field__control', id: 'gen-set-count' });
    const templateSelect = this.createElement('select', { class: 'field__control', id: 'gen-template' });
    for (const tpl of listTemplates()) {
      templateSelect.appendChild(this.createElement('option', { value: tpl.key }, [tpl.displayName || tpl.key]));
    }
    const qrCheckbox = this.createElement('input', { type: 'checkbox', id: 'gen-qr' });
    const qrWarn = this.createElement('p', { class: 'help-text gen-qr-warning' }, [QR_REUSE_WARNING]);
    qrWarn.classList.add('hidden');
    this._on(qrCheckbox, 'change', () => qrWarn.classList.toggle('hidden', !qrCheckbox.checked));

    const genBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'gen-generate',
      onClick: () => this._generate(Number(setCountInput.value), templateSelect.value, qrCheckbox.checked),
    }, [t('generate.preview')]);

    mount.appendChild(this.createElement('h2', {}, [t('generate.title')]));
    mount.appendChild(this.createElement('p', { class: 'help-text' }, [
      `Approved: Section-B ${bCount}, Section-C ${cCount} (total ${this.questions.length})`,
    ]));
    if (bCount === 0 || cCount === 0) {
      mount.appendChild(this.createElement('p', { class: 'help-text' }, [t('generate.needSections')]));
    }
    mount.appendChild(this.createElement('div', { class: 'form-row' }, [
      this.createElement('div', { class: 'field' }, [this.createElement('label', { class: 'field__label' }, [t('generate.setCount')]), setCountInput]),
      this.createElement('div', { class: 'field' }, [this.createElement('label', { class: 'field__label' }, [t('generate.template')]), templateSelect]),
      this.createElement('div', { class: 'field' }, [this.createElement('label', { class: 'field__label' }, [t('generate.qr')]), qrCheckbox]),
    ]));
    mount.appendChild(qrWarn);
    mount.appendChild(this.createElement('div', { class: 'form-actions' }, [genBtn]));
  }

  async _generate(setCount, templateKey, qrEnabled) {
    const mount = this.root.querySelector('#gen-preview');
    mount.textContent = t('list.loading');
    try {
      const result = await generateExam({
        questions: this.questions,
        exam: this.exam,
        setCount,
        masterSeed: Date.now(),
        hashFn: sha256Hex,
      });
      if (!result.ok) {
        mount.textContent = `Generation blocked: ${result.errors.map((e) => e.message).join('; ')}`;
        return;
      }
      this.draft = { ...result, templateKey, qrEnabled };
      this._renderPreview(mount, result, templateKey, qrEnabled);
    } catch (err) {
      mount.textContent = `Error: ${err.message}`;
    }
  }

  _renderPreview(mount, result, templateKey, qrEnabled) {
    mount.textContent = '';
    const rows = this.createElement('div', { class: 'gen-sets' });
    for (const s of result.sets) {
      rows.appendChild(this.createElement('div', { class: 'gen-set card' }, [
        this.createElement('h3', {}, [`SET ${s.set}`]),
        this.createElement('p', { class: 'help-text' }, [`seed ${s.seed} · questions ${s.keyQuestions.length}`]),
        this.createElement('p', { class: 'help-text' }, [`order: ${s.questionOrder.join(', ')}`]),
      ]));
    }
    const commitBtn = this.createElement('button', {
      type: 'button', class: 'btn btn--primary', id: 'gen-commit',
      onClick: () => this._commit(templateKey, qrEnabled),
    }, [t('generate.commit')]);
    mount.appendChild(this.createElement('div', { class: 'card' }, [
      this.createElement('h2', {}, [t('generate.preview')]),
      this.createElement('p', { class: 'help-text' }, [`TEST ID ${result.testId} · ${result.setCount} sets · algorithm ${result.algorithmVersion}`]),
      rows,
      this.createElement('div', { class: 'form-actions' }, [commitBtn]),
    ]));
  }

  async _commit(templateKey, qrEnabled) {
    const result = this.draft;
    if (!result) return;
    try {
      const artifacts = [];
      const keySets = [];
      // Render a real DOCX + bubble-sheet PDF per set.
      for (const s of result.sets) {
        const model = buildRenderModel(result, s.set, {
          institution: { name: this.exam?.historicalSnapshot?.institution?.name || this.exam?.instituteName || null },
          exam: { name: this.exam?.name, maxMarks: this.exam?.maxMarks },
        });
        const docx = renderQuestionPaperDocx(model);
        const docxHash = await sha256Hex(docx);
        artifacts.push({ set: s.set, artifactType: 'question-paper-docx', fileName: `set-${s.set}-paper.docx`, mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', blob: docx, byteLength: docx.length, sha256: docxHash });

        const bubble = await this._renderBubbleSheet(templateKey, result, s, qrEnabled);
        artifacts.push({ set: s.set, artifactType: 'bubble-sheet-pdf', fileName: `set-${s.set}-sheet.pdf`, mimeType: 'application/pdf', blob: bubble.pdf, byteLength: bubble.pdf.length, sha256: await sha256Hex(bubble.pdf) });

        keySets.push({
          id: `keyset-${result.masterSeed}-${s.set}`,
          examId: this.examId, set: s.set, testId: s.testId,
          negative: false, negativeValue: null,
          questions: s.keyQuestions.map((k) => ({ id: k.id, type: k.type, answerSheetColumn: k.answerSheetColumn, answer: k.answer, marks: k.marks, itemId: k.itemId, section: k.section })),
        });
      }

      const generation = {
        generationId: `gen-${this.examId}-${Date.now()}`,
        examId: this.examId,
        testId: result.testId,
        setCount: result.setCount,
        algorithmVersion: result.algorithmVersion,
        sourceVersion: result.sourceVersion,
        masterSeed: result.masterSeed,
        sets: result.sets.map((s) => ({ set: s.set, seed: s.seed, algorithmVersion: s.algorithmVersion })),
        contentSnapshot: result.contentSnapshot,
        qrEnabled,
        templateChoice: { templateKey },
      };

      await this.app.saveGeneratedExam({ exam: this.exam, keySets, generation, artifacts });

      // Shadow billing record (never charged while disabled).
      void buildUsageRecord({ examId: this.examId, generationId: generation.generationId, sets: result.sets, uniqueQuestionCount: this.questions.length }, DEFAULT_BILLING_FLAGS);

      this.app.toast?.(t('generate.committed', { count: result.setCount }));
      void this.app.routeTo(`/exams/detail?id=${this.examId}`);
    } catch (err) {
      this.app.toast?.(`${t('generate.failed')} ${err.message}`);
    }
  }

  // Render a set's bubble sheet to a PDF blob using the existing OMR pipeline.
  async _renderBubbleSheet(templateKey, generation, set, qrEnabled) {
    const canvas = document.createElement('canvas');
    canvas.width = 2480; canvas.height = 3508;
    const ctx = canvas.getContext('2d');
    renderTemplate(ctx, templateKey, {
      examId: this.examId,
      instituteName: this.exam?.historicalSnapshot?.institution?.name || this.exam?.instituteName || null,
      title: 'OMR ANSWER SHEET',
      testId: set.testId,
      setNumber: set.set,
      qrEnabled,
    });
    const { canvasToSheetPdfBlob } = await import('../../services/sheet-pdf.js');
    const blob = canvasToSheetPdfBlob(canvas);
    const pdf = new Uint8Array(await blob.arrayBuffer());
    return { pdf };
  }
}
