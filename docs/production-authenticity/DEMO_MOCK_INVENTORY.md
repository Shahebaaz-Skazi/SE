# Demo, Mock, and Placeholder Inventory

| ID | Classification | Evidence | Risk | Status |
|---|---|---|---|---|
| DASH-001 | Fake business presentation | Former static owner insights, plant names, supervisor roster, and gate handoff in `src/pages/Dashboard.jsx` | Users could make decisions from fabricated facts | Repaired in current worktree |
| IMP-001 | Fake success | `server/src/index.ts` formerly returned a success message from `/api/import/commit` without a write | False import confirmation | Repaired: HTTP 501 |
| ATT-001 | Explicit simulation | `src/pages/Attendance.jsx:handleSimulateExcelUpload` sends hard-coded sample rows; backend bulk preview returns HTTP 410 | UI capability is incomplete | Open P1 |
| IMP-002 | Explicit simulation | `src/pages/ImportExport.jsx:handleSimulateImport` builds sample rows | Not a file import | Open P1 |
| AUTH-001 | Opt-in demo fallback | `src/context/AuthContext.jsx` enables offline demo login only when `VITE_ENABLE_DEMO_AUTH=true` and API is unreachable | Unsafe if enabled in production | Open P1 configuration gate |
| AI-001 | Rule fallback | `server/src/modules/sonaliAiService.ts` returns local rules if no local LLM endpoint exists | AI is not a configured model service | Correctly labelled by provider, integration unverified |
| PERSIST-001 | Legacy persistence | JSON/cache repositories in KYC, automation, AI precheck, and workforce routes | Split source of truth | Open P0 |

This is a confirmed inventory, not an exhaustive count of every repository occurrence.
