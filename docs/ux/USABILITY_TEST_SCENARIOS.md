# Usability Test Scenarios

These are expert walkthrough scenarios, not participant research. Run them
against a controlled seeded database before acceptance.

| ID | Persona | Starting point | Task | Evidence to capture | Current state |
|---|---|---|---|---|---|
| UXR-001 | HR | Home | Add a worker and identify missing documents | Click count, validation, draft recovery, persisted record | Blocked by database and worker split |
| UXR-002 | HR | Workers | Find a worker and send missing documents for review | Search result, status wording, direct next action | Source only |
| UXR-003 | Supervisor | Home | Find an available worker and assign to authorised site | Role access, site scope, prerequisite failure copy | Shell route corrected; persistence blocked |
| UXR-004 | Supervisor | Attendance | Mark site attendance and correct an error safely | Touch target, duplicate-submit guard, saved outcome | Source only |
| UXR-005 | Accountant | Sales & Billing | Find an approved quotation and continue billing | Status progression, amount source, recovery | Finance verification blocked |
| UXR-006 | Accountant | Payroll & Accounts | Review payroll exception and month-end checklist | Role visibility, blocker explanation, no fake completion | Month-end evidence gap |
| UXR-007 | Owner | Home | Find pending approval and decide | Audit confirmation, idempotency, feedback | Approval convergence blocked |
| UXR-008 | Viewer | Home | Find a worker without write controls | Read-only cues and backend denial of mutation | Source only |
| UXR-009 | Keyboard user | Login/Home | Open Workers and Help & Training without mouse | Focus order, focus visible, Enter/Escape | Focus styling added; full audit pending |
| UXR-010 | Mobile supervisor | Mobile Home | Reach attendance and return Home | Screenshot, bottom-nav, long-text behavior | Baseline only |

## Protocol

Record initial role, input data, clicks, page transitions, error messages,
persisted identifiers, downstream effects, and screenshot evidence. Do not count
an API error or placeholder as task completion.

