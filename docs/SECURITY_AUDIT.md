# Intelligent-AML Security Audit & Controls

## Controls Verified in Code & Automated Tests

| ID | Category | Remediation Implemented | Enforcement Test Status |
|---|---|---|---|
| **SEC-01** | Server-Side Authorization | Created [serverGuard.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/lib/auth/serverGuard.ts) and wired into [signoff/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/cases/%5BcaseId%5D/signoff/route.ts), [override/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/alerts/%5Bid%5D/override/route.ts), [sar/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/sar/route.ts), and [rfi/upload/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/rfi/upload/route.ts) | `AUDITOR` and `ANALYST_L1` rejected with HTTP `403` in `digitalTwinCore.test.ts` |
| **SEC-02** | File Upload Hardening | [rfi/upload/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/rfi/upload/route.ts) enforces 10MB cap (`413`), allowlist (`pdf, png, jpg, jpeg, csv, json, txt` -> `415`), sanitized filenames, and SHA-256 verification (`422`) | `.html` upload rejected with HTTP `415` in `digitalTwinCore.test.ts` |
| **SEC-03** | Input Validation | [override/route.ts](file:///c:/Research%20and%20Business%20Project/Intelligent-AML/frontend/src/app/api/v1/alerts/%5Bid%5D/override/route.ts) enforces Zod bounds (`new_score` in `[0,1]`, min rationale length) | Out-of-range score rejected with HTTP `400` in `digitalTwinCore.test.ts` |
| **SEC-04** | Client Secret Hygiene & PII Masking | Zero backend secrets or credentials in `frontend/`; PII unmasking gated behind `canRevealPii` and rate limiting (`5 reveals / 10 min`) | Verified via `roleMatrixSecurity.test.ts` & `static-hygiene.test.ts` |
