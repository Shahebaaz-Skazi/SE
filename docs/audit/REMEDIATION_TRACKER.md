# Remediation Tracker

| ID | Priority | Action | Owner | Status | Verification |
|---|---|---|---|---|---|
| SEC-001 | P0 | Require strong JWT secrets; retain test-only fallback | Engineering | Done in source | Rerun backend build/tests |
| SEC-002 | P0 | Remove universal password, mock auth, and role guessing | Engineering | Done in source | Run auth/RBAC integration suite |
| SEC-003 | P0 | Disable fabricated frontend identity by default | Engineering | Done in source | Run frontend build and offline-login test |
| SEC-004 | P1 | Make upload serving authenticated | Engineering | Partial/done in source | Test anonymous/authenticated download |
| SEC-007 | P0 | Authenticate Phase 8 and first-run/setup routes | Engineering | Partial/done in source | Run anonymous and role matrix tests |
| SEC-005 | P1 | Add object/company-scoped document authorization | Engineering | Open | Add API security tests |
| SEC-006 | P1 | Remove deployment secret fallbacks | DevOps | Open | Compose config validation |
| DATA-001 | P1 | Converge JSON/in-memory repositories on Prisma boundaries | Architecture | Open | Dual-read/reconciliation tests |
| DATA-002 | P1 | Persist audit logs and domain events | Backend | Open | Restart durability test |
| WORKFLOW-001 | P0 | Select one worker/assignment command and reconcile Prisma versus JSON records | Architecture/Workforce | Open | Duplicate-create, stable-ID, and reconciliation tests |
| WORKFLOW-002 | P0 | Enforce onboarding/KYC state transitions before deployment | Workforce/Compliance | Open | Negative deployment and status-transition tests |
| WORKFLOW-003 | P0 | Replace or quarantine Phase 8 in-memory production-looking stores | Backend/Architecture | Open | Restart and multi-process persistence tests |
| WORKFLOW-004 | P1 | Derive month-end completion from persisted evidence | Payroll/Operations | Open | Incomplete-prerequisite finalization test |
| WORKFLOW-005 | P1 | Allocate invoice numbers through transactional `NumberSeries` | Finance/Backend | Open | Concurrent invoice-number test |
| WORKFLOW-006 | P1 | Remove invoice fallback that bills without deployment/attendance evidence | Finance/Product | Open | Invoice source-evidence negative test |
| WORKFLOW-007 | P1 | Share one availability calculation across workforce and bench views | Workforce/Operations | Open | Cross-screen availability consistency test |
| WORKFLOW-008 | P1 | Centralize approval transitions and audit events | Governance/Backend | Open | Role matrix, idempotency, and audit trail tests |
| WORKFLOW-009 | P1 | Add object/company-scoped upload authorization | Security/Backend | Open | Cross-user and cross-company download tests |
| WORKFLOW-010 | P1 | Remove or visibly quarantine static/sample production fallbacks | Product/Frontend | Open | Empty database and seeded-data UI tests |
| WORKFLOW-011 | P2 | Define canonical navigation and redirect legacy aliases | Product/Frontend | Open | Route map and navigation walkthrough |
| WORKFLOW-012 | P2 | Align frontend role visibility with backend operation scope | Security/Backend | Open | Route-by-role matrix tests |
| UX-001 | P1 | Consolidate duplicate navigation and use task-first labels | Product/Frontend | Complete for current route map | Browser sweep: all 40 owner-visible hub tabs plus supervisor route review |
| UX-002 | P1 | Rebuild worker onboarding into a guided, draft-safe workflow | Product/Workforce | Open | HR usability scenario and persisted worker test |
| UX-003 | P1 | Make dashboard data source and demo state explicit | Product/Frontend | Open | Empty/live/demo screenshot comparison |
| UX-004 | P1 | Standardise high-frequency forms, tables, and recovery states | Product/Frontend | In progress | Shared keyboard/form/table/modal treatment; complete CRUD outcome walkthroughs remain |
| UX-005 | P2 | Complete responsive and WCAG evidence for critical workflows | QA/Frontend | In progress | Screenshot, zoom, keyboard, axe, and manual checks |
| OPS-001 | P1 | Restore controlled PostgreSQL test service | DevOps | Blocked | Health check and isolated suite |
| QA-001 | P2 | Reduce lint warnings and add release gates | QA | Open | Zero-warning target by category |
| UI-001 | P2 | Complete authenticated visual/accessibility workflow audit | Product/QA | Open | Screenshots and keyboard/viewport evidence |
