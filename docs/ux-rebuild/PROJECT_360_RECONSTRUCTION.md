# Project 360 Reconstruction

## Implemented record workspace

`src/pages/Project360.jsx` now opens a selected project as an in-page record workspace rather than a large, internally tabbed dialog. Selecting a project retains the register context, adds `?project=<project-id>` to the URL, and provides a clear **Back to projects** action. Browser back and forward reconcile the selected record with the URL.

The record uses one normal page scroll and presents the former local tabs as contextual sections:

1. Project summary and status.
2. Current workforce and assignment context.
3. Commercial position.
4. Payroll and cost record.
5. Safety and PPE.
6. Project documents.
7. Recorded activity and authorised updates.

## Preserved project behavior

- Existing project list, filtering, search, and refresh.
- Existing `/projects/:id` detail loading.
- Existing site edit and permanent activity update API calls.
- Existing owner, HR, accountant, and supervisor authorization boundaries.
- Existing document, payroll, commercial, safety, workforce, and activity record components.

## Legacy cleanup and validation

The previous modal detail JSX remains unreachable at runtime while the shared site-edit dialog remains in use. Remove the dead markup after browser task verification, because its original source has encoding-damaged button text.

- Production build: passed after the extraction.
- Browser and persistence acceptance: blocked in this environment; follow `UX_REGRESSION_RESULTS.md` before release.
