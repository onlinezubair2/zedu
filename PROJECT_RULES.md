# Project Rules — AI-Led Image Testing and Validation

**Status:** Permanent project-wide policy
**Adopted:** 2026-12-16
**Applies to:** P0.8 and all later image processing, OMR, recognition, fine-tuning and validation work.

This file is the canonical workflow policy for image-testing preparation, execution, diagnosis and reporting. It supplements, and does not replace, the ground rules in `README.md`, the update protocol in `PROGRESS.md`, the decisions in `DECISIONS.md`, or the release gates in the programme files.

## 1. Owner role

The owner is a nontechnical decision-maker and is not responsible for routine technical test preparation.

The owner must not be routinely asked to:

- create test images manually;
- print multiple sheets for software debugging;
- rename or move images between folders;
- find or create the correct import directory;
- troubleshoot image formats, dimensions or MIME types;
- repeat tests because the AI failed to prepare the environment;
- perform steps that the AI can safely automate.

Owner involvement is required only for:

- genuine physical-device, printer, paper or environmental validation;
- explicit policy, scope, release, approval or production-change decisions;
- information that cannot be obtained safely or automatically.

## 2. AI responsibilities

The implementation AI is responsible for:

- test preparation and fixture generation;
- test-workspace creation and placement;
- input validation before recognition;
- safe test execution and diagnosis;
- correction of safe operational/test-workflow defects;
- reproducible reporting and evidence preservation;
- keeping synthetic, digital-reference and physical evidence separate.

## 3. Evidence classes

Every image record must carry exactly one evidence class:

| Label | Meaning |
|---|---|
| `SYNTHETIC_TEST` | Generated image or controlled software fixture |
| `DIGITAL_REFERENCE_TEST` | Original digital sheet or image exported from a source document |
| `PHYSICAL_DEVICE_TEST` | Photograph captured from a real camera and printed sheet |

These classes must never be combined into one accuracy figure. Synthetic or digital success must never be reported as physical-device success.

## 4. Automated fixture generation

Each image-recognition module must have a reproducible fixture generator.

Generated fixtures must have:

- a unique filename;
- a known expected result;
- a recorded generation configuration;
- a deterministic seed when randomness is used;
- an explicit `SYNTHETIC_TEST` classification.

Bubble-recognition fixtures should cover, where applicable:

- fill patterns and answer combinations;
- empty, light, moderate and heavy marks;
- pencil/pen shade variation;
- bubble-outline thickness variation;
- supported sheet/template variations;
- image resolutions and dimensions;
- brightness, contrast, shadows and illumination changes;
- blur, rotation, perspective and geometric distortion;
- noise, compression and realistic degradation;
- blank, incomplete and invalid inputs.

Do not generate arbitrary images without known expected results.

## 5. Test-folder management

The AI must:

1. identify the correct project and test workspace;
2. create missing test directories when appropriate;
3. generate or select fixtures in supported formats;
4. validate fixtures before testing;
5. place files in the correct workspace automatically;
6. prevent duplicate, stale or cross-stage files from contaminating a run;
7. keep synthetic, digital-reference and physical evidence separate;
8. preserve original user evidence and production data.

A clean run must be achievable through one documented command or one simple owner-facing action. The owner must not have to copy files into multiple folders.

## 6. Input validation

Before recognition, automatically verify:

- file existence and readability;
- actual MIME type and supported format;
- image dimensions and color mode;
- orientation;
- required page/marker geometry;
- ground-truth availability;
- duplicate images and stale records;
- correct test-workspace/evidence-class assignment.

Safe normalization may be performed on a test copy only, with the operation recorded. Never silently alter original evidence.

If an input is invalid, identify the precise defect and correct the test preparation where possible. Do not spend a recognition run on a known-invalid input.

## 7. Test execution and reporting

Every test run must:

- start from a known clean test state;
- generate or select the required fixtures;
- run the relevant suites;
- compare results against ground truth;
- calculate accuracy, false-positive rate, false-negative rate and review rate where applicable;
- record per-image and per-bubble measurements;
- preserve configuration and results;
- be reproducible.

Results must be reported under the correct evidence class. A `SYNTHETIC_TEST` pass is not a `DIGITAL_REFERENCE_TEST` pass and is not a `PHYSICAL_DEVICE_TEST` pass.

## 8. Failure diagnosis and safe correction

When a test fails, the AI must investigate before requesting owner involvement. Classify the failure as one or more of:

- test-input preparation;
- file-format/import handling;
- dimensions/resolution;
- orientation;
- marker detection;
- geometric alignment/homography;
- bubble localization;
- bubble measurement;
- classification thresholds;
- ground-truth mismatch;
- test-environment/dependency issue;
- genuine algorithm limitation.

Safe operational defects may be corrected automatically:

- incorrect generated filenames;
- wrong test-folder placement;
- missing test directories;
- stale temporary results;
- incorrect export settings;
- incorrect test configuration;
- reproducible test-script defects.

After correction, rerun the affected tests and report before/after evidence.

Do not silently change recognition algorithms, thresholds, production settings or acceptance criteria to make a failed test pass. Any proposed algorithm or threshold change requires:

1. documented diagnosis;
2. separate proposed correction;
3. before-and-after comparison;
4. regression testing;
5. owner approval before protected production logic changes.

## 9. Physical testing is the final limited owner task

Do not repeatedly request physical photographs while basic software tests remain unreliable.

First complete:

- synthetic testing;
- digital-reference testing;
- automated regression testing;
- format/input validation;
- software-side geometry and recognition diagnostics.

When physical testing is necessary:

- give one simple, clearly illustrated instruction;
- name the exact sheet;
- state the required number of photographs;
- specify device/capture conditions only when essential;
- validate imported photographs automatically;
- explain failures in ordinary language.

Do not ask the owner to diagnose technical image problems.

## 10. Evidence and status safety

- Preserve original user files.
- Keep generated fixtures separate from original evidence.
- Never overwrite original images.
- Never delete uncertain files.
- Label synthetic, digital-reference and physical evidence clearly.
- Do not claim physical validation from synthetic or digital results.
- Do not claim PASS when acceptance criteria are unmet.
- Use `PASS`, `FAIL`, `INCONCLUSIVE`, `BLOCKED` and `NOT VERIFIED` accurately.
- Do not commit or push without owner authorization.
- Do not advance project phases without authorization.

## 11. Precedence and reconciliation

This policy applies project-wide but does not override:

- `D-003` local-first posture;
- `D-004` classical-first recognition;
- `D-033` opt-in relay boundary;
- `D-087` Zedu maturity before Zedeco implementation;
- release, security, privacy and institutional gates.

**D-030 reconciliation:** the human-run-command rule remains the default for production, release and owner-environment commands. For disposable, isolated, non-production test workspaces, the AI may run fixture generation, validation, tests and diagnostics directly under this policy. Physical capture, production changes, algorithm/threshold changes, dependency installation, commit and push still require owner authorization.

## 12. Handoff rule

Every future project handoff must include this policy and the current evidence-class boundaries. No handoff may silently revert to owner-driven manual image preparation.

## 13. First bounded adoption task

Create one reusable, documented command that:

1. generates a deterministic synthetic bubble-image set with ground truth and configuration;
2. validates formats, dimensions, orientation and duplicates;
3. runs the existing bubble measurement/classification path;
4. writes per-bubble results and an evidence-class manifest;
5. proves synthetic results cannot be mixed with physical or digital-reference results.

No recognition algorithm, threshold, marker detection or production setting changes in that task.
