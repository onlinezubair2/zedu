# Night 09 Complete Browser Scoring Matrix

`test-results/full-scoring-matrix.json`: **18/18 scenarios passed**, covering 20 required behaviours (rank/tie creation/removal combined).

Qualified through the real review route and persisted DB checks:

- wrong→correct, correct→wrong
- marked→empty, unanswered→marked
- ambiguous resolved
- negative marking
- partial credit
- different weights
- negative+partial
- multiple questions
- same question twice/three times
- multiple students/rank/tie creation+removal
- grade upward/downward boundary transitions
- zero and full score
- locked rejection

Every case verified total/max/percentage/grade, history, review state and answer after reload.

Limitations: exact one-mark boundary values are separately covered by the 18-case grade-boundary matrix; camera-recognized sheets are not used.

## Classification

Core complete browser scoring matrix: **PASS**.