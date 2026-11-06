# Current UX Problems

Status: source and browser baseline observations. User research has not yet
been conducted; no user feedback is fabricated here.

| ID | Problem | Evidence | Impact | First response |
|---|---|---|---|---|
| UX-001 | Duplicate assignment navigation | `Client Factories` duplicated Workforce assignments | Users cannot tell where assignments belong | Removed duplicate sidebar item |
| UX-002 | Help and reports shared a route key | Sidebar used `reports` for Help & Manual | Help was ambiguous and could be guard-blocked | Help & Training now targets Settings training |
| UX-003 | Hub tabs used internal/overloaded language | Command Center, Collections Cockpit, Month-End Wizard | New staff must interpret architecture before acting | Rename around everyday tasks |
| UX-004 | Shell and hub role access disagreed | Supervisor/Viewer workforce and Accountant approvals were declared in hubs but shell-blocked | Actions could lead back to Home | Align client shell defaults with hub declarations |
| UX-005 | Fallback/sample dashboard values are not clearly marked | Baseline shows live-looking metrics while demo API is unreachable | Users may mistake examples for real records | Add explicit data-source state next |
| UX-006 | Decorative GatePass sync widget had no action | Desktop sidebar baseline | Consumes attention and implies unverified live state | Removed; Gate Pass remains under Attendance |
| UX-007 | Mobile starts with departments, not tasks | Mobile dashboard baseline | First-time user must infer task location | Add role task shortcuts next |
| UX-008 | Focus visibility was not guaranteed | Shared Button used `focus:outline-none` | Keyboard users can lose location | Add global and component focus-visible styling |
| UX-009 | Forms/tables vary by page | Source inventory shows independent pages | Validation/recovery behavior is inconsistent | Introduce form/table standards next |
| UX-010 | Local-language controls are partial | Only supervisor attendance consumes language state | Controls can imply full translation | Keep architecture; do not claim localisation |
| UX-011 | Login shows technical refresh wording before sign-in | Local login screenshot | Error is unrelated to user task | Rewrite login status next |
| UX-012 | Real workflow test data is unavailable | PostgreSQL requires unavailable credentials | Persistence cannot be accepted | Restore controlled database |

## Baseline evidence

- `evidence/baseline-login-desktop.png`
- `evidence/baseline-login-mobile.png`
- `evidence/baseline-dashboard-desktop.png`
- `evidence/baseline-dashboard-mobile.png`
- `evidence/first-pass-workers-desktop.png`

