// src/views/exams/exam-form-view.js
// Exam create/edit form view (P1.1): creates new exams or edits existing ones.
// Integration plan Phase 4: an optional teaching-assignment selector pre-fills
// the academic context and stores an immutable creation-time context snapshot.

import { View } from '../../utils/router.js';
import { t } from '../../utils/i18n.js';
import { createAcademicAutocomplete } from '../../components/academic-autocomplete.js';
import { deriveTestIdFromProfile, DEFAULT_EXAM_TYPES } from '../../utils/exam-metadata.js';
import { buildExamSnapshot } from '../../services/historical-snapshot.js';

export default class ExamFormView extends View {
  render() {
    this.examId = this.ctx.query?.id || null;
    this._selectedAssignment = null;
    this._contextSnapshot = null;
    this._build();
    this._classesReady = this._loadClasses();
    if (this.examId) {
      this._examReady = this._loadExam(this.examId);
    } else {
      // Profile-assisted creation: prefill from an assignment query param.
      const assignmentId = this.ctx.query?.assignmentId;
      if (assignmentId) this._prefillReady = this._prefillFromAssignment(assignmentId);
    }
    return this.root;
  }

  _build() {
    this._nameInput = this.createElement('input', {
      class: 'field__control',
      type: 'text',
      placeholder: t('exam.name.placeholder'),
      'aria-label': t('exam.name'),
    });

    this._maxMarksInput = this.createElement('input', {
      class: 'field__control',
      type: 'number',
      placeholder: t('exam.maxMarks.placeholder'),
      min: '1',
      'aria-label': t('exam.maxMarks'),
    });

    // Class selection (owner-approved): optional, all register classes,
    // readable label, explicit selection wins over assignment prefill, and
    // legacy/custom IDs remain editable.
    this._classId = '';
    this._classExplicit = false;
    this._classCandidates = [];
    this._classByLabel = new Map();
    this._institutionsById = new Map();
    this._classAuto = null;
    this._classPickerSlot = this.createElement('div', { class: 'class-picker__slot' });
    this._classStatus = this.createElement('p', {
      class: 'help-text class-picker__status',
      'aria-live': 'polite',
    }, [t('exam.classPicker.loading')]);
    this._classClear = this.createElement('button', {
      type: 'button',
      class: 'btn btn--ghost class-picker__clear',
      onClick: () => this._clearClass(),
    }, [t('exam.classPicker.clear')]);
    this._classField = this.createElement('div', { class: 'class-picker' }, [
      this._classPickerSlot,
      this.createElement('div', { class: 'class-picker__actions' }, [this._classClear]),
      this._classStatus,
    ]);

    // Institution identity — printed on the OMR sheet header (asked here).
    this._instituteNameInput = this.createElement('input', {
      class: 'field__control',
      type: 'text',
      placeholder: 'e.g. University of Lahore',
      'aria-label': t('exam.instituteName'),
    });
    this._instituteLogoInput = this.createElement('input', {
      class: 'field__control',
      type: 'file',
      accept: 'image/png,image/svg+xml,image/jpeg',
      'aria-label': t('exam.instituteLogo'),
    });
    // Kept as a data URL string once chosen (small logo; stored with the exam).
    this._instituteLogoData = null;
    this._on(this._instituteLogoInput, 'change', () => this._onLogoChosen());

    // Optional teaching-assignment selector (integration plan §8).
    this._assignmentSlot = this.createElement('div', { class: 'field' }, [
      this.createElement('label', { class: 'field__label' }, [t('exam.assignment')]),
      this.createElement('div', { class: 'field__control-wrap', id: 'assignment-slot' }, [
        this.createElement('span', { class: 'help-text' }, [t('common.loading')]),
      ]),
    ]);
    this._contextSummary = this.createElement('p', { class: 'help-text', id: 'exam-context-summary' });

    // Exam type + number controls (D-065): drive the assigned TEST ID.
    this._examTypeInput = this.createElement('select', { class: 'field__control' });
    this._populateTypeOptions();
    this._examNumberInput = this.createElement('input', {
      class: 'field__control',
      type: 'number',
      inputMode: 'numeric',
      min: 0,
      max: 99,
      placeholder: '00–99',
      'aria-label': t('exam.number'),
    });

    // Negative marking is an exam-level setting (D-075): a toggle plus the marks
    // deducted from each wrong answer. The answer key no longer carries this.
    this._negativeMarkingInput = this.createElement('input', {
      type: 'checkbox',
      id: 'exam-negative-marking',
    });
    this._negativeMarksInput = this.createElement('input', {
      class: 'field__control',
      type: 'number',
      step: '0.01',
      min: '0',
      placeholder: '0.25',
      'aria-label': t('exam.negativeMarks'),
    });
    this._negativeMarksInput.disabled = true;
    this._on(this._negativeMarkingInput, 'change', () => {
      this._negativeMarksInput.disabled = !this._negativeMarkingInput.checked;
    });

    const form = this.createElement('form', {
      class: 'exam-form',
      onSubmit: (e) => {
        e.preventDefault();
        this._save();
      },
    }, [
      this._formField('exam.name', this._nameInput),
      this._formField('exam.maxMarks', this._maxMarksInput),
      this.createElement('div', { class: 'field' }, [
        this.createElement('label', { class: 'field__label' }, [t('exam.classId')]),
        this._classField,
      ]),
      this._formField('exam.type', this._examTypeInput),
      this._formField('exam.number', this._examNumberInput),
      this.createElement('p', { class: 'help-text exam-profile-hint' }, [t('exam.profileHint')]),
      this._formField('exam.negativeMarking', this._negativeMarkingInput),
      this._formField('exam.negativeMarks', this._negativeMarksInput),
      this._formField('exam.instituteName', this._instituteNameInput),
      this._formField('exam.instituteLogo', this._instituteLogoInput),
      this._assignmentSlot,
      this._contextSummary,
      this.createElement('div', { class: 'form-actions' }, [
        this.createElement('button', {
          type: 'submit',
          class: 'btn btn--primary',
        }, [t('action.save')]),
        this.createElement('button', {
          type: 'button',
          class: 'btn',
          onClick: () => this.app.routeTo('/exams'),
        }, [t('action.cancel')]),
      ]),
    ]);

    this.root = this.createElement('article', { class: 'view' }, [
        this.createElement('header', {}, [
          this.createElement('h1', {}, [this.ctx.query?.id ? t('exam.edit') : t('exam.new')]),
          this.backLink(this.examId ? `/exams/detail?id=${this.examId}` : '/exams'),
        ]),
        this.createElement('div', { class: 'view__body' }, [form]),
    ]);

    this._assignmentsReady = this._loadAssignments();
    this._profileReady = this._loadProfile();
  }

  _formField(label, control) {
    return this.createElement('div', { class: 'field' }, [
      this.createElement('label', { class: 'field__label' }, [t(label)]),
      this.createElement('div', { class: 'field__control-wrap' }, [control]),
    ]);
  }

  // Load register classes and institutions through the application layer. The
  // form never reaches IndexedDB directly. A class-loading failure is non-fatal:
  // the user can still type a custom/legacy class ID.
  async _loadClasses() {
    const slot = this._classPickerSlot;
    if (!slot) return;
    slot.textContent = '';

    let classes = [];
    let institutions = [];
    let failed = false;
    try {
      classes = (await this.app.getClasses?.()) ?? [];
    } catch {
      failed = true;
    }
    if (!failed) {
      try {
        institutions = (await this.app.getInstitutions?.()) ?? [];
      } catch {
        institutions = [];
      }
    }

    this._classCandidates = failed ? [] : (classes || []).filter(Boolean);
    this._institutionsById = new Map((institutions || []).filter(Boolean).map((institution) => [institution.id, institution]));
    this._classByLabel = new Map();
    for (const klass of this._classCandidates) {
      const label = this._classLabel(klass);
      if (label) this._classByLabel.set(label, klass);
    }

    this._classAuto = createAcademicAutocomplete({
      candidates: this._classCandidates,
      labelOf: (klass) => this._classLabel(klass),
      placeholder: t('exam.classId.placeholder'),
      allowCustom: true,
      onSelect: (klass) => this._selectClass(klass),
      onCustom: (text) => this._selectCustomClass(text),
    });
    const input = this._classAuto.el.querySelector('input');
    if (input) {
      input.setAttribute('aria-label', t('exam.classId'));
      input.addEventListener('input', () => {
        this._classExplicit = input.value.trim() !== '';
      });
    }
    slot.appendChild(this._classAuto.el);

    if (failed) {
      this._classStatus.textContent = t('exam.classPicker.failed');
    } else if (this._classCandidates.length === 0) {
      this._classStatus.textContent = t('exam.classPicker.none');
    } else {
      this._classStatus.textContent = t('exam.classPicker.help');
    }
    this._syncClassDisplay();
  }

  // Build a human-readable label from the fields that actually exist. Missing
  // optional fields are omitted; nothing is invented.
  _classLabel(klass) {
    if (!klass) return '';
    const parts = [];
    const institution = this._institutionsById.get(klass.institutionId);
    if (institution?.name) parts.push(String(institution.name));
    if (typeof klass.programme === 'string' && klass.programme.trim()) {
      parts.push(klass.programme.trim());
    }
    if (klass.semester !== undefined && klass.semester !== null && klass.semester !== '') {
      parts.push(`${t('register.classes.semester')} ${klass.semester}`);
    }
    if (klass.section !== undefined && klass.section !== null && klass.section !== '') {
      parts.push(`${t('register.classes.section')} ${klass.section}`);
    }
    const name = String(klass.name ?? '').trim();
    if (name) parts.push(name);
    if (klass.id) parts.push(`(${klass.id})`);
    return parts.join(' | ');
  }

  _syncClassDisplay() {
    if (!this._classAuto) return;
    if (!this._classId) {
      this._classAuto.setValue('');
      return;
    }
    const match = this._classCandidates.find((klass) => klass.id === this._classId);
    this._classAuto.setValue(match ? this._classLabel(match) : String(this._classId));
  }

  _selectClass(klass) {
    if (!klass) return;
    this._classId = String(klass.id);
    this._classExplicit = true;
  }

  _selectCustomClass(text) {
    this._classId = String(text ?? '').trim();
    this._classExplicit = this._classId !== '';
  }

  _clearClass() {
    this._classId = '';
    this._classExplicit = false;
    this._classAuto?.setValue('');
  }

  // Resolve the current input to the exact class ID. A selected class label maps
  // back to its record ID; any other non-empty text is a custom/legacy ID.
  _resolvedClassId() {
    const input = this._classAuto?.el?.querySelector('input');
    const raw = String(input?.value ?? '').trim();
    if (!raw) return '';
    const match = this._classByLabel.get(raw);
    return match ? String(match.id) : raw;
  }

  _populateTypeOptions() {
    for (const def of DEFAULT_EXAM_TYPES) {
      this._examTypeInput.appendChild(
        this.createElement('option', { value: String(def.code) }, [`${def.label}`]),
      );
    }
  }

  // D-065: prefill the exam profile (type + next occurrence number) on create,
  // and restore the existing values when editing.
  async _loadProfile() {
    this._examTypeInput.value = String(DEFAULT_EXAM_TYPES[0].code);
    try {
      const code = Number(this._examTypeInput.value);
      const next = this.app.store?.nextExamNumber?.(code);
      if (next && typeof next.then === 'function') await next;
      const num = Number.isFinite(next) && next >= 0 && next <= 99 ? next : 0;
      this._examNumberInput.value = String(num);
    } catch { /* keep defaults */ }

    if (this.examId) {
      try {
        const exams = await this.app.getAllExams();
        const existing = (exams || []).find((e) => e.id === this.examId);
        if (existing) {
          if (existing.examType !== undefined && existing.examType !== null) this._examTypeInput.value = String(existing.examType);
          if (existing.examNumber !== undefined && existing.examNumber !== null) this._examNumberInput.value = String(existing.examNumber);
        }
      } catch { /* keep defaults */ }
    }
  }

  _onLogoChosen() {
    const file = this._instituteLogoInput.files && this._instituteLogoInput.files[0];
    if (!file) return;
    // Guard: keep logos small (they are stored as data URLs in the exam record).
    if (file.size > 512 * 1024) {
      this.app.toast?.(t('exam.instituteLogo.tooLarge'));
      this._instituteLogoInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => { this._instituteLogoData = String(reader.result); };
    reader.onerror = () => this.app.toast?.(t('exam.instituteLogo.readError'));
    reader.readAsDataURL(file);
  }

  async _loadExam(id) {
    if (this._classesReady) {
      try {
        await this._classesReady;
      } catch {
        // Class loading is non-fatal; editing still works with a custom ID.
      }
    }
    try {
      const exams = await this.app.getAllExams();
      const exam = (exams || []).find((e) => e.id === id);
      if (!exam) {
        this.app.toast?.(t('common.notFound'));
        return this.app.routeTo('/exams');
      }
      this._nameInput.value = exam.name ?? '';
      this._maxMarksInput.value = exam.maxMarks ?? '';
      this._classId = exam.classId ? String(exam.classId) : '';
      this._classExplicit = Boolean(this._classId);
      this._syncClassDisplay();
      this._negativeMarkingInput.checked = Boolean(exam.negativeMarking);
      this._negativeMarksInput.disabled = !this._negativeMarkingInput.checked;
      this._negativeMarksInput.value = exam.negativeMarks ?? '';
      this._instituteNameInput.value = exam.instituteName ?? '';
      this._instituteLogoData = exam.instituteLogo ?? null;
      this._existingContext = exam.contextSnapshot || null;
      this._assignmentId = exam.assignmentId || null;
      if (this._existingContext) this._renderContextSummary(this._existingContext);
    } catch (err) {
      this.app.toast?.(`${t('error.loadExam')} ${err.message}`);
    }
  }

  // Build a read-only assignment picker from the teacher's saved assignments.
  async _loadAssignments() {
    const slot = this.root.querySelector('#assignment-slot');
    if (!slot) return;
    try {
      const assignments = (await this.app.getTeachingAssignments?.()) || [];
      if (assignments.length === 0) {
        slot.textContent = '';
        slot.appendChild(this.createElement('span', { class: 'help-text' }, [t('exam.noAssignments')]));
        return;
      }
      const institutions = (await this.app.getInstitutions?.()) || [];
      const instById = new Map(institutions.map((i) => [i.id, i]));
      const labelOf = (a) => {
        const inst = instById.get(a.institutionId)?.name || '';
        return `${a.label}${inst ? ` · ${inst}` : ''}`;
      };
      slot.textContent = '';
      const auto = createAcademicAutocomplete({
        candidates: assignments.filter((a) => a.active !== false),
        labelOf,
        placeholder: t('exam.selectAssignment'),
        onSelect: (a) => this._applyAssignment(a),
      });
      slot.appendChild(auto.el);
      // If editing an exam that already used an assignment, show it.
      if (this._assignmentId) {
        const existing = assignments.find((a) => a.id === this._assignmentId);
        if (existing) auto.setValue(labelOf(existing));
      }
    } catch {
      slot.textContent = '';
      slot.appendChild(this.createElement('span', { class: 'help-text' }, [t('exam.noAssignments')]));
    }
  }

  async _prefillFromAssignment(assignmentId) {
    if (this._classesReady) {
      try {
        await this._classesReady;
      } catch {
        // Class loading is non-fatal.
      }
    }
    try {
      const assignment = await this.app.getTeachingAssignment?.(assignmentId);
      if (assignment) this._applyAssignment(assignment);
    } catch { /* ignore prefill failures */ }
  }

  // Apply an explicit assignment selection: prefill (not lock) fields and build
  // a fresh context snapshot capturing stable ids + display labels.
  _applyAssignment(assignment) {
    this._selectedAssignment = assignment;
    const ctx = assignment.academicContext || {};
    const snapshot = {
      schemaVersion: 1,
      createdAt: Date.now(),
      assignmentId: assignment.id,
      institutionId: assignment.institutionId,
      context: {
        ...ctx,
        academicYear: ctx.academicYear ?? null,
        semester: ctx.semester ?? null,
        subjectCode: ctx.subjectCode ?? null,
        subjectLabel: ctx.subjectLabel ?? null,
      },
    };
    this._contextSnapshot = snapshot;
    // Assignment changes may update or clear an automatically populated class,
    // but must never overwrite an explicit class selection.
    if (!this._classExplicit) {
      this._classId = ctx.classId ? String(ctx.classId) : '';
      this._syncClassDisplay();
    }
    this._renderContextSummary(snapshot);
  }

  _renderContextSummary(snapshot) {
    const el = this.root.querySelector('#exam-context-summary');
    if (!el || !snapshot) return;
    const c = snapshot.context || {};
    const parts = [c.subjectLabel || c.subjectCode, c.academicYear, c.semester ? `Sem ${c.semester}` : null]
      .filter(Boolean);
    el.textContent = parts.length ? `${t('exam.context')}: ${parts.join(' · ')}` : '';
  }

  async _save() {
    const name = this._nameInput.value.trim();
    const maxMarks = Number(this._maxMarksInput.value);
    const classId = this._resolvedClassId();

    if (!name) {
      this.app.toast?.(t('exam.validation.nameRequired'));
      this._nameInput.focus();
      return;
    }

    if (!maxMarks || maxMarks < 0) {
      this.app.toast?.(t('exam.validation.maxMarksInvalid'));
      this._maxMarksInput.focus();
      return;
    }

    // D-065: exam profile drives the assigned TEST ID.
    const examType = Number(this._examTypeInput.value);
    const examNumber = Number(this._examNumberInput.value);
    const expectedTestId = deriveTestIdFromProfile({ examType, examNumber });

    const instituteName = this._instituteNameInput.value.trim();
    const negativeMarking = Boolean(this._negativeMarkingInput.checked);
    const negativeMarksRaw = this._negativeMarksInput.value.trim();
    const negativeMarks = negativeMarking && negativeMarksRaw !== '' && Number(negativeMarksRaw) >= 0
      ? Number(negativeMarksRaw) : null;
    const examData = {
      name,
      maxMarks,
      classId,
      instituteName: instituteName || null,
      instituteLogo: this._instituteLogoData || null,
      examType: Number.isFinite(examType) ? examType : null,
      examNumber: Number.isFinite(examNumber) ? examNumber : null,
      expectedTestId: expectedTestId || null,
      negativeMarking,
      negativeMarks,
    };
    const examId = this.examId;

    // Rev4 I0.3: capture an immutable historical snapshot at creation so later
    // edits to institution/class/course/teacher master records never rewrite
    // this exam. Built once; edits preserve the existing snapshot.
    const historicalSnapshot = buildExamSnapshot({
      institution: instituteName
        ? { name: instituteName, logo: this._instituteLogoData || null }
        : (this._selectedAssignment?.institutionId ? { id: this._selectedAssignment.institutionId } : null),
      klass: classId ? { id: classId } : null,
      course: (() => {
        const c = this._contextSnapshot?.context || {};
        return (c.subjectCode || c.subjectLabel)
          ? { code: c.subjectCode ?? null, name: c.subjectLabel ?? null }
          : null;
      })(),
      examType: (() => {
        const opt = this._examTypeInput.options?.[this._examTypeInput.selectedIndex];
        return { code: Number.isFinite(examType) ? examType : null, label: opt?.textContent ?? null };
      })(),
      creator: await this._creatorSnapshot(),
      examNumber: Number.isFinite(examNumber) ? examNumber : null,
      testId: expectedTestId || null,
    });

    try {
      if (examId) {
        const exams = await this.app.getAllExams();
        const existing = (exams || []).find((e) => e.id === examId);
        if (!existing) {
          this.app.toast?.(t('common.notFound'));
          return;
        }
        // Snapshot immutability: preserve the existing context unless the
        // teacher explicitly selected a new assignment in this edit (§6.7).
        const contextUpdate = this._contextSnapshot
          ? { assignmentId: this._selectedAssignment?.id ?? existing.assignmentId ?? null, contextSnapshot: this._contextSnapshot }
          : { assignmentId: existing.assignmentId ?? null, contextSnapshot: existing.contextSnapshot ?? null };
        // Preserve the original historical snapshot on edit (§4.7): only set it
        // when the exam does not yet have one (legacy exams).
        const histUpdate = existing.historicalSnapshot
          ? { historicalSnapshot: existing.historicalSnapshot }
          : { historicalSnapshot };
        await this.app.updateExam({ ...existing, ...examData, ...contextUpdate, ...histUpdate });
        this.app.toast(t('exam.updated'));
      } else {
        await this.app.createExam({
          ...examData,
          assignmentId: this._selectedAssignment?.id ?? null,
          contextSnapshot: this._contextSnapshot,
          historicalSnapshot,
          createdAt: Date.now(),
        });
        this.app.toast(t('exam.created'));
      }
      return this.app.routeTo('/exams');
    } catch (err) {
      this.app.toast?.(`Error: ${err.message}`);
    }
  }

  // Creator display identity for the historical snapshot (best-effort).
  async _creatorSnapshot() {
    try {
      const userId = this.app.getCurrentUserId?.() ?? null;
      const teacher = await this.app.getTeacher?.();
      return {
        userId,
        displayName: teacher?.displayName ?? teacher?.name ?? null,
      };
    } catch {
      return { userId: null, displayName: null };
    }
  }
}
