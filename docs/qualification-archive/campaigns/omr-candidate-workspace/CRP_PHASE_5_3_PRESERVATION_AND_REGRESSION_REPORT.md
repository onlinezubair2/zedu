# ZEDU-OMR-CRP-01 — Phase 5.3 Preservation and Regression Report

**No duration metric is used.**

## 1. Production preservation
| File | SHA-256 |
|---|---|
| `src/services/omr-reader.js` | `E2FCDB75F8D3902E046742F3E92866D36EE34F1B6DE570592143F9D3248D858F` |
| `src/services/mark-confidence.js` | `CE423AD347E818906FE0C70D7C475D7891F553B018A351E24DF3171FE7937B50` |
| `src/services/thresholding.js` | `DC28FD12E13C694A14A6B1ED9CB38D99E0F7BE522855829C5F5EBCDD84731C75` |
| `src/services/sheet-geometry.js` | `C9CD2C998AA93F34D02B7A54F4C6F62780440D08692A701139F6656F6E58647F` |
| `src/services/metadata-geometry.js` | `090DD48D95A3C8EFBA82FC709629A4269C442826B1396A814991CEC42C350D35` |
| `src/services/standard-sheets.js` | `CA7A24F8BFBCB7001DB5D563A63CBACC0A3E99A5EB2EF794F9D8877446C47FF1` |
| `src/services/scan-decoder.js` | `36DDF13B1F51A7A9FE1DF93E91F86EA2CF111C2EAF713800E970513CBCE315FC` |
| `src/services/adm-reader.js` | `38F13D7B8FCD317499A6C91C1BA4FD45977139881C8EF7981D4E6266FC7C14FF` |

## 2. Campaign preservation
| File | SHA-256 |
|---|---|
| `campaign/checkpoint.json` | `2148FA638C40251B2DB3BDCD82B14555B5BB7948EAD6F8249F44653182949D30` |
| `campaign/heartbeat.json` | `681A7EB67FCDD6F6548F1AFF521EEDA4B0E6EF2D2874228D38E8B23D30C882F4` |
| `campaign/worker-state.json` | `2656FB3AFA02B65A678441370CEC0D39445205E80CBA82B1198DAC754F8B8512` |
| `campaign/supervisor-state.json` | `298CCF2323C44EC67D685E19C648F1390B7840DF14E4ED192A82B8F434C44C8E` |

Campaign inactive; no worker/runner; task `Ready`, result `0`.

## 3. Compliance
- Candidate code/generator only in `D:\REA cloned apps\spikes\omr-candidate-workspace`.
- Production functions imported read-only; no production changes.
- No injected marker detection, no QR/ADM bypass.
- No physical/institutional/real student data; no `Worked exam files/`.
- No frozen global holdout created or inspected.
- No campaign execution or state change.
- No Git staging, commit, push, deploy, tag or release.
- No duration metric collected/reported.

## 4. Regression scope
- Actual QR, ADM, marker detection and registration exercised on eight synthetic sheets.
- Baseline and candidate results preserved.
- Historical and prior candidate evidence preserved.
- No production tests modified; no production behavior changed.
