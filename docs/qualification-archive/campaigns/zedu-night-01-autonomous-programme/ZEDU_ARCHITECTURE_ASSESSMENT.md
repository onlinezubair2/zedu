# Zedu Architecture Assessment

## Strengths

- Clear local-first separation: no server or cloud dependency in the core path.
- Router is small and exact-path, with lazy view imports.
- Views consistently use DOM construction and `textContent`; no `innerHTML` usage found.
- Pure-service layer for scoring, ranking, validation, reporting and backup validation is well covered by self-tests.
- Both databases are versioned with additive migrations and a drift-heal path.
- Backup import validates duplicate keys, dangling references and malformed tables before mutation.
- CSP is restrictive; no external network use found in application source apart from the local branding asset fetch.

## Risks

- Large bundle: ExcelJS, jsPDF, PDF worker, demo seed and PDF chunks exceed 500 kB. Acceptable for a local app but expensive on slow devices.
- Result shapes are normalized at multiple boundaries. This is tested but remains a maintenance risk; a single canonical view model would be preferable in a future refactor.
- Quick-scan and sheet modules are large; future changes need regression coverage.
- Browser storage is local-only, so device loss is the dominant data risk; backup/restore is critical.
- Experimental OMR evidence is strong but separate from production; integration remains a deliberate future decision.

## Assessment

Architecture is coherent for a local-first examination tool. The main application risk is breadth and bundle weight, not fundamental design failure. No production OMR changes were made.
