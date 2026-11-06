# Worker Record Reconstruction

## Implemented change

The selected-worker record in `src/pages/Workers.jsx` no longer makes authorised staff choose between internal **KYC** and **Employment & Attribution** tabs. The tab switcher is hidden and the record renders both contextual sections in one workflow:

1. Verification information/actions (`KycVerificationSection`) for authorised workforce managers.
2. Recruiter attribution, current supervisor, and authorised supervisor-transfer action.
3. Existing edit worker action and quick verification launch remain in the same record.

The record summary surfaces employment status, KYC state, current assignment, and responsible supervisor before the detailed sections. This gives authorised staff the worker's current operational position without switching contexts.

Owners remain subject to existing `canManageWorkforce` visibility and do not receive verification operations merely through this display change.

## Preserved functionality

- Worker selection, search and filters.
- KYC verification service calls and update refreshes.
- Quick verification workspace launch.
- Edit worker service call and validation.
- Supervisor transfer, audit reason, role gate and API call.
- Existing worker history deep link and workforce role guards.
- Status summary for employment, verification, assignment, and supervisor context.

## Path change (source-derived)

| Task | Before | After | Result |
|---|---|---|---|
| Review identity, employment and verification | Workers → select worker → select KYC/Employment tab | Workers → select worker | One record-level navigation choice removed |
| Transfer supervisor while reviewing worker | Workers → select worker → Employment tab → Transfer | Workers → select worker → Transfer | One local tab choice removed |
| Start verification | Workers → select worker → KYC tab/quick action | Workers → select worker → Start Verification | Same backend operation, no local tab change |

## Remaining limitation

The selected worker is still presented with the shared modal component. Moving it to a persistent in-page/drawer record requires extracting the 2,402-line `Workers.jsx` safely; that is a separate refactor to avoid breaking KYC, edit and transfer flows.
