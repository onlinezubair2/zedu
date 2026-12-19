# Night 01 End-to-End Results

| Scenario | Result | Evidence | Limitation |
|---|---|---|---|
| 1. Complete examination | PASS | browser verify: create exam, save, list card, toast; exam suites | no answer-key print round-trip in browser |
| 2. Complete class | PARTIAL | register/import/class service suites | full UI enrolment journey not automated |
| 3. Result calculation | PASS (service) | scoring/ranking suites; 1,000-student probe | no populated UI result list |
| 4. Review and correction | PARTIAL | scan-review/review-export/authorization suites | no real flagged image workflow |
| 5. Locking | PARTIAL | authorization/selftests | no full browser lock attempt |
| 6. Export | PASS (service) | PDF/Excel/CSV/JSON report tests | exported files not opened in desktop apps |
| 7. Backup/restore | PASS (isolated) | backup suites + new replace regression | no large/corrupt archive trial |
| 8. Offline operation | PARTIAL | local static browser verify, 0 failed requests | no cold-cache full route matrix |
| 9. Mobile review | PARTIAL | responsive audit 72 cases, 0 overflow | no populated review result on mobile |
| 10. Failure recovery | PARTIAL | malformed import/backup/validation suites | no physical interrupted-write simulation |

## Honest conclusion

The core shell, exam creation, service-level scoring, reports and backup validation are strong. Full populated browser journeys for class enrolment, review images and locking are not yet automated end to end.
