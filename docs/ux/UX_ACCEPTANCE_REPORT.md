# UX Acceptance Report

Status: **not accepted**.

## Completed evidence

- Audit evidence in `docs/audit/` was reviewed and carried forward.
- Login, desktop dashboard, and mobile dashboard baseline screenshots captured.
- First navigation reconstruction implemented and frontend production build
  passes.
- Browser check confirms Workers opens the consolidated hub with Overview, All
  Workers, Add Worker, Assign Workers, Client Requirements, and Worker Exit.
- Focus-visible treatment added to shared Button and navigation controls.
- Local development now exposes a clearly marked demo sign-in when the backend
  is unavailable or unseeded; production remains opt-in only.
- Browser sweep opened and selected all 40 owner-visible top-level sub-tabs
  across Workforce, Attendance, Finance, Payroll, Operations, and Settings.
- Browser check confirms supervisor users can open authorised workforce views,
  retain the attendance shortcut, and do not receive the onboarding shortcut.
- Shared tabs, table rows, buttons, inputs, selects, modals, and recovery
  controls now carry consistent keyboard and accessible-state treatment.
- Worker onboarding Step 2 now embeds one Quick Verification Workspace inline;
  the duplicate manual KYC checklist and modal overlay are not rendered in that
  flow. Evidence: `docs/ux/evidence/inline-quick-verification-workspace.png`.
- Step 2 also contains medical fitness and police-clearance decisions; its
  completion path moves directly to final review instead of repeating those
  standalone stages.

## Not yet accepted

- Real login, data persistence, and server-authorised workflow outcomes.
- Worker onboarding, KYC, assignment, attendance, quotation, invoice, payroll,
  collection, approval, and offboarding task completion.
- Full role matrix, object scope, responsive screens, keyboard paths,
  screen-reader semantics, contrast, zoom, and localisation.
- Business outcome verification for every create, edit, approve, export, and
  state-changing control against a controlled database. The tab sweep verifies
  navigation and rendered controls, not persistence integrity.
- Honest distinction between live records and sample/fallback dashboard data.

## Blocking conditions

1. PostgreSQL is present locally but its credentials/database cannot be used by
   the application; the controlled integration suite remains blocked.
2. Worker/assignment storage is split between Prisma and JSON (`WORKFLOW-001`).
3. Phase 8 has process-local records (`WORKFLOW-003`).
4. Month-end and invoice integrity findings remain open (`WORKFLOW-004` through
   `WORKFLOW-006`).

## Later acceptance criteria

- Critical role workflows pass against a controlled database and are recorded
  in `USABILITY_TEST_SCENARIOS.md`.
- No core task is hidden behind ambiguous navigation or a dead-end action.
- High-frequency forms have understandable validation, recovery, and persisted
  outcome feedback.
- Accessibility checks produce evidence rather than assertions.
- Architectural blockers have explicit, accepted mitigations.
