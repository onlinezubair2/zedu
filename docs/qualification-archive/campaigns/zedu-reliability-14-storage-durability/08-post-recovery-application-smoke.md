# 08 — Post-Recovery Application Smoke

## Verified at data-access level

After restore and browser restart:

- Results load (4 after tab-close test).
- Classes load (4 including demo).
- Students load (79).
- Locked exam state survives.
- Review history survives.
- Pending-review status survives.
- Sheet image reference survives.
- No duplicate result was created by restore.

## Not fully verified

- Full UI navigation across classes/students/exams/results.
- Review queue interaction after recovery.
- Analytics/export rendering after each failure scenario.
- PDF visual smoke in this campaign.

Night 13 multilingual PDF package remains valid and unmodified; production PDF code was not changed. The Night 14 change is limited to `App.updateResult` forwarding `allowLocked`, which does not alter PDF behavior.

**Classification: IMPLEMENTED — NOT FULLY VERIFIED at full application-UI level.**
