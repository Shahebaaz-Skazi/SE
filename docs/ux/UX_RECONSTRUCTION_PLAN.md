# UX Reconstruction Plan

Status: **in progress; not a production usability sign-off**.

## Objective

Turn the existing feature-rich ERP into a task-led product for labour-supply
operations without removing legitimate functions, changing backend contracts,
or weakening authorization.

## Evidence base

- Existing security, workflow, dependency, duplication, and feature audits in
  `docs/audit/` were reviewed before this work started.
- Desktop and mobile baseline screenshots are stored in `docs/ux/evidence/`.
- Browser checks use an explicit local demo session. They prove rendering and
  client navigation only; PostgreSQL-backed outcomes remain unverified.

## Phased delivery

| Phase | Outcome | Status |
|---|---|---|
| A. Discover | Read audits, inventory screens, capture baseline | Complete for login and dashboard baseline |
| B. Understand users | Map real configured roles to frequent tasks | Complete from source; validate with business users later |
| C. Rebuild IA | Consolidate duplicate destinations and simplify labels | First implementation pass complete |
| D. Design system | Define tokens, focus behavior, component rules | First implementation pass complete |
| E. Simplify workflows | Worker, assignment, attendance, quotation, invoice | Planned; worker path next |
| F. Reconstruct screens | Consistent headers, forms, states, and tables | Started in shell/hubs only |
| G. Verify integration | Exercise authorised API workflows and regressions | Blocked by PostgreSQL credentials |
| H. Refine access/responsive | Keyboard, zoom, mobile, visual checks | Baseline captured; first focus fix added |
| I. Accept | Measure tasks and remaining blockers | Not started |

## First implementation slice

1. Replace module-jargon navigation labels with task-oriented labels.
2. Remove the duplicate `Client Factories` sidebar destination; assignments
   remain available under Workers and through existing direct-route aliases.
3. Route Help & Training to its own Settings tab instead of the ambiguous
   Reports key.
4. Align client shell access with role capabilities already declared by hubs.
   Backend authorization remains the final authority.
5. Add visible keyboard focus behavior to reusable controls.

## Next implementation slice

1. Rebuild worker onboarding as a guided, draft-safe flow.
2. Add a plain-language worker lifecycle and next-step status component.
3. Replace dashboard sample/fallback presentation with explicit data-source
   state.
4. Standardise table filters, empty states, and error recovery on Workers,
   Attendance, Quotations, and Invoices.
5. Add browser tests after a controlled database is available.

## Guardrails

- Do not hide the JSON/Prisma worker split through UI polish; it remains
  `WORKFLOW-001`.
- Do not expose controls merely because a role dashboard can display them.
- Keep legacy aliases working until usage evidence supports a migration.
- Do not claim translation, WCAG conformance, persistence, or workflow success
  without direct evidence.

