# Night 10 Process Interruption Report

## Tested

- **Tab close immediately after Accept click**: the write did not commit. Reopened state was still pre-commit: item `open`, total 0, review history 0. Consistent.
- **Browser restart after a completed review**: Night 07 and Night 09 evidence confirms the committed review persists after a new browser launch.
- **Locked exam review**: UI and store-level guards prevent a second write.

## Not tested

- Hard process kill, OS crash, power loss.
- IndexedDB quota exhaustion or browser-forced eviction.
- Mid-transaction browser process termination.

## Finding

A closed tab before write completion leaves a consistent pre-commit result. No partial history or partial total was observed. This does **not** establish power-loss durability.
