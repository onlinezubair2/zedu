# Night 11 Crop Lifecycle Browser Tests

Evidence: `test-results/crop-lifecycle-browser.json`, status **pass**.

| Stage | Result |
|---|---|
| Crop generation | 2 descriptors generated from 2 open review items |
| Crop persistence | 2 crops; each correct `resultId`, `imageId`, question and review id; blobs non-empty |
| Review retrieval | 2 crop images displayed in the review route |
| Original-image preservation | 179,994-byte, 2480×3508 original still present |
| Reload recovery | 2 crops still displayed after page reload |
| Browser-restart recovery | 2 crops and the original still present after closing and relaunching the persistent browser profile |
| Crop IDs | `crop-ri-crop-1`, `crop-ri-crop-2` (stable) |

## Test setup

- Synthetic 2480×3508 PNG original.
- Identity homography and `tpl-ADM-S50-v1` geometry.
- Two open review items.
- Real application controller, IndexedDB stores and `/scan/review?resultId=...` route.

## Limits

- The test starts at the controller after recognition; it does not upload a real paper scan.
- Crop image content is synthetic; visual readability on real paper is not qualified.
- Object URL revocation is implemented in `destroy()` but was not instrumented; no memory-leak claim is made.
