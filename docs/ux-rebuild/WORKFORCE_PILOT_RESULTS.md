# Controlled Workforce UX Pilot Results

**Date:** 2026-11-05  
**Branch/checkpoint:** `pilot/workforce-directory-landing-20261104` from `9be678d88b5d55f760246a9360f310876d773be9`  
**Scope:** Workforce landing only. No remaining domain migration was started.

## Baseline recorded

| Concern | Baseline behaviour | Evidence |
|---|---|---|
| Workers sidebar landing | `WorkforceHub.jsx` defaulted to `command-center` for an allowed owner/HR user | `src/pages/hubs/WorkforceHub.jsx` before pilot |
| Worker-directory landing | `Workers.jsx` then defaulted to `recruiter`, not the Master Worker Directory | `src/pages/Workers.jsx` before pilot |
| Resulting path | Workers sidebar → Workforce Operations → All Workers → Master worker directory | source trace and prior implementation matrix |
| Legacy access | `SUBPAGE_ROUTING_MAP` exposed `command-center`, `workers`, onboarding, assignment and history aliases | `src/App.jsx` |
| Permission model | hub tabs use existing role lists and `isSubtabAllowed`; backend guards are unchanged | `WorkforceHub.jsx`, `subtabAccess.js` |

## Change implemented

| File | Change | Why it is low risk |
|---|---|---|
| `src/config/featureFlags.js` | Added `workforceDirectoryLandingEnabled`; defaults on and turns off only when `VITE_WORKFORCE_DIRECTORY_LANDING=false`. | Frontend presentation flag only; no API or persisted state. |
| `src/pages/hubs/WorkforceHub.jsx` | Uses the existing `workers` subtab as the initial landing when the flag is on. Explicit/legacy `command-center` navigation remains unchanged. The guide is omitted only above the flagged direct-directory landing. | Reuses the same tabs, components, role filtering and handlers. |
| `src/pages/Workers.jsx` | Uses existing Master Worker Directory as initial local mode, places it first in the existing workspace selector, and gives it a directory-specific existing-style heading. Recruiter dashboard remains selectable. | No worker query, record modal, action handler, or RBAC condition changed. |
| `docs/ux-rebuild/IMPLEMENTATION_MATRIX.md` | Records this pilot and its rollback. | Documentation only. |
| `docs/ux-rebuild/WORKFORCE_PILOT_RESULTS.md` | This evidence record. | Documentation only. |

## Old versus new navigation

| Task | Flag off (prior behaviour) | Flag on (pilot behaviour) | Improvement |
|---|---|---|---|
| Open worker directory from Workers sidebar | Workforce Operations → All Workers → Master worker directory | Workers → Master worker directory | removes two default, non-record steps |
| Search a worker | reach directory, then use existing search | use existing search immediately | search is first operational control |
| Open worker record | reach directory, select existing worker row/View | same existing row/View action | no handler changed |
| Start onboarding | select existing Add Worker hub tab | same existing Add Worker hub tab | preserved |
| Open recruiter dashboard | Workforce Operations/All Workers then recruiter workspace | All Workers → Recruiter dashboard workspace | still available, one explicit choice |
| Use old command-centre link | legacy alias opens Command Center | same alias opens Command Center | fully preserved |

## Functions preserved

- Worker list fetch and existing search/filter behaviour.
- Existing worker record modal and role-gated View/Edit/Verify/Activate actions.
- Existing onboarding, assignment, history, PPE, project, requirements and offboarding hub tabs.
- Existing `command-center` and `workforce-command` aliases in `SUBPAGE_ROUTING_MAP`.
- Existing `isSubtabAllowed` checks and role lists; no frontend role is broadened.
- Existing backend services, schemas, business calculations, authentication, audit behaviour and theme tokens.

## Feature-flag rollback

Set the frontend build/runtime environment value below, rebuild and reload:

```text
VITE_WORKFORCE_DIRECTORY_LANDING=false
```

This restores the previous Command Center hub default and Recruiter Dashboard local default. No data migration, API rollback, browser-storage reset, or route change is needed.

## Role-specific expected results

This is an expected-result matrix based on existing source guards. It is **not** a claim of completed browser acceptance.

| Role | Workers sidebar with flag on | Direct `command-center` | Directory record/action expectation |
|---|---|---|---|
| Owner | opens Master Worker Directory | existing Command Center remains available | existing role-dependent UI remains unchanged; no new backend authority |
| HR | opens Master Worker Directory | existing Command Center remains available | existing manage/verify actions remain subject to current UI/backend rules |
| Supervisor | opens Master Worker Directory because Command Center is not in its tab role list | falls back through current allowed-tab handling; no Command Center exposure | existing allowed directory actions only |
| Viewer | opens Master Worker Directory because Command Center is not in its tab role list | falls back through current allowed-tab handling; no Command Center exposure | existing view-only scope must remain enforced by UI and backend |
| Accountant | denied at the existing Workforce module guard unless that module has already been granted; if granted, the existing Workforce role list falls back to its permitted Project 360 tab | denied/falls back through existing module and subtab handling; no Command Center exposure | no directory or write authority is granted by this pilot |

## Automated verification

| Check | Result | Evidence / limitation |
|---|---|---|
| Static route preservation | PASS | `SUBPAGE_ROUTING_MAP` was not changed; the hub still renders `command-center` when explicitly selected. |
| Static role-gate preservation | PASS | Existing `ALL_TABS` role lists and `isSubtabAllowed` remain the only hub access gate. |
| Flag-on build (`VITE_WORKFORCE_DIRECTORY_LANDING=true`) | PASS | Vite production build completed on 2026-11-05 after transforming 2,654 modules. Static source trace selects `workers` and `master`. |
| Flag-off build (`VITE_WORKFORCE_DIRECTORY_LANDING=false`) | PASS | Vite production build completed on 2026-11-05. Static source trace selects the existing `command-center` and `recruiter` defaults. |
| Legacy command-center route trace | PASS | `command-center` and `workforce-command` still resolve through `SUBPAGE_ROUTING_MAP`; `WorkforceHub` still renders `WorkforceCommandCenter` when explicitly selected. |
| `npm run lint` | PASS with existing warnings | `oxlint` exited 0; warning backlog exists across unrelated frontend/backend files, including pre-existing `Workers.jsx` warnings. |
| `npm run verify:ui` | FAIL — 66 consistency findings | Full finding ledger below. The verifier is a static convention scanner, not a browser test. No finding overlaps the pilot's landing/default/selector edits. |
| Backend/DB tests | Not run for this UI-only pilot | Existing release audit documents remain authoritative for blocked integration evidence. |
| Browser visual/interaction acceptance | BLOCKED | No browser automation or authenticated multi-role session was available in this execution. |

## `verify:ui` finding ledger (2026-11-05)

The verifier does not assign severity. This pilot triage assigns **no P0/P1** findings: no listed issue overlaps the pilot's `WorkforceHub` landing selection or the `Workers.jsx` default/selector lines. The existing worktree predates the pilot checkpoint, so this is a scope determination, not a repository-history claim.

### P2 — accessibility/usability blockers (16)

| Hub | File | Line(s) | Rule | Pilot relation |
|---|---|---:|---|---|
| Workforce | `Workers.jsx` | 2177, 2178 | `TRUNCATE_NO_TOOLTIP` | Existing outside pilot landing/selector delta |
| Workforce | `Onboarding.jsx` | 990 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Workforce | `Deployments.jsx` | 336 | `NATIVE_CONFIRM` | Existing, unrelated |
| Workforce | `Requirements.jsx` | 884 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Workforce | `WorkforceCommandCenter.jsx` | 1059, 1062, 1077, 1083 | `TRUNCATE_NO_TOOLTIP` | Existing legacy route, not changed |
| Finance | `CollectionsCockpit.jsx` | 302 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Payroll | `Payroll.jsx` | 526 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Payroll | `ClientPenalties.jsx` | 193 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Settings | `UserManagement.jsx` | 617, 1016, 1022 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |
| Settings | `DocumentTemplates.jsx` | 102 | `TRUNCATE_NO_TOOLTIP` | Existing, unrelated |

### P3 — legacy technical debt / design-system inconsistency (50)

Every finding below is `RAW_TABLE`. It violates the shared `DataTable` convention, but the static scan cannot prove a broken responsive or semantic table. Treat these as P3 legacy/design-system debt until browser evidence shows a user impact; none is in the pilot delta.

| Hub | File | Line(s) |
|---|---|---:|
| Workforce | `Workers.jsx` | 1567, 1721, 1889 |
| Workforce | `Onboarding.jsx` | 301 |
| Workforce | `Deployments.jsx` | 535, 961, 1395 |
| Workforce | `Requirements.jsx` | 651 |
| Workforce | `Offboarding.jsx` | 292, 786 |
| Workforce | `WorkforceCommandCenter.jsx` | 647, 825, 1164, 1274, 1377, 1824 |
| Finance | `Quotations.jsx` | 1012 |
| Finance | `PurchaseOrders.jsx` | 468, 517 |
| Finance | `Invoices.jsx` | 88, 130, 930, 959, 1028, 1355 |
| Finance | `CollectionsCockpit.jsx` | 248 |
| Finance | `BillingModels.jsx` | 313 |
| Finance | `ArrearsRevision.jsx` | 195 |
| Finance | `InvoiceSubmissions.jsx` | 139 |
| Payroll | `Payroll.jsx` | 621 |
| Payroll | `ProfitLoss.jsx` | 270, 323 |
| Payroll | `PayablesCashBook.jsx` | 191, 279 |
| Payroll | `AccountingTax.jsx` | 173, 221 |
| Payroll | `ClientPenalties.jsx` | 154 |
| Operations | `StockInventory.jsx` | 117, 180 |
| Operations | `WorkerWelfare.jsx` | 186, 237, 286, 339 |
| Operations | `LeadsPipeline.jsx` | 143 |
| Settings | `UserManagement.jsx` | 583 |
| Settings | `ReportsHub.jsx` | 214 |
| Settings | `DataImportKit.jsx` | 266 |
| Settings | `ParallelReconciliation.jsx` | 166 |
| Settings | `SystemOperationsHealth.jsx` | 233 |
| Settings | `SecurityMatrix.jsx` | 145 |

| Classification | Count | Introduced by pilot | Checkpoint action |
|---|---:|---:|---|
| Functional/navigation blocker | 0 | 0 | No static blocker found; browser route testing remains blocked. |
| Accessibility/usability blocker (P2) | 16 | 0 | Defer to the owning workspace; do not broaden this pilot. |
| Styling/design-system inconsistency or legacy debt (P3) | 50 | 0 | Record only; no repository-wide table rewrite. |
| False positive / justified exception | 0 confirmed | 0 | Do not waive a rule without browser/component evidence. |

## Source-level functional evidence

- Flag enabled: `WorkforceHub` selects the existing `workers` hub tab and `Workers` selects the existing `master` directory mode.
- Flag disabled: the same components select their previous `command-center` and `recruiter` defaults.
- Search, worker selection, onboarding, and worker detail still use the existing `Workers.jsx` components, fetches, modals, and action handlers; the pilot did not replace them.
- `command-center` and `workforce-command` still resolve through `SUBPAGE_ROUTING_MAP`, then pass through the existing hub role list and `isSubtabAllowed` check.
- Existing aliases remain: `workers`, `onboarding`, `deployments`, `requirements`, `worker-history`, `ppe`, and `offboarding`.

## Exact manual browser acceptance steps

Run each at desktop 1440px, laptop 1024px, and 768px widths; repeat keyboard steps with Tab, Shift+Tab, Enter and Space.

1. Enable the default flag (omit `VITE_WORKFORCE_DIRECTORY_LANDING` or set anything except `false`), sign in as Owner, choose **Workers**, and confirm the Master Worker Directory search is immediately visible.
2. Search by worker name, ID, skill and recruiter. Open a row and **View**; confirm the existing worker record opens and closes correctly.
3. Open **Add Worker** and complete the existing onboarding start/cancel path. Verify no console/API error.
4. Open **Recruiter dashboard** from the existing local workspace selector and confirm its existing data/actions still load.
5. Directly navigate via every existing route entry: Workers, `command-center`, `workforce-command`, onboarding, deployments, requirements, worker history and PPE. Confirm each resolves to its prior authorised component.
6. Repeat steps 1, 2, 4 and 5 as HR, Supervisor, Viewer and Accountant. Confirm a direct `command-center` request does not expose it to a role that did not previously have access.
7. At each width, ensure the top workspace navigation and the directory search/filter/action controls remain visible, focusable and operable by keyboard.
8. Set `VITE_WORKFORCE_DIRECTORY_LANDING=false`, rebuild/reload, repeat steps 1 and 4, and confirm the prior Command Center/Recruiter Dashboard defaults return.

## Browser acceptance status

**BLOCKED — manual browser verification required.** A successful source/build check cannot establish record-level authorization, worker search responses, modals, keyboard focus, responsive layout, or legacy navigation outcomes in an authenticated browser session.

## Known limits and unresolved problems

- The pilot does not resolve Worker History/KYC/PPE consolidation; those remain future controlled migrations.
- It does not change record-level backend authorization. Existing release findings about unexecuted negative API/DB tests remain open.
- `Workers.jsx` continues to fetch recruiter dashboard data even when the directory is the initial view; this is intentionally left unchanged to avoid an API/request lifecycle change during a navigation-only pilot.
- The feature flag is frontend-only. It is not an authorization control and must not be treated as one.

## Recommendation

**CONDITIONAL ACCEPT.** The flag-on and flag-off builds pass; source review confirms the directory becomes the initial Workforce surface while the legacy command center, worker handlers, aliases, and role checks remain in place. No P0/P1 issue was introduced by the pilot, and all 66 `verify:ui` results sit outside its landing/selector delta. Browser-based role, keyboard, responsive, search, worker-record, and onboarding verification is still **BLOCKED**; do not remove legacy navigation or start another domain migration until the manual acceptance steps pass.
