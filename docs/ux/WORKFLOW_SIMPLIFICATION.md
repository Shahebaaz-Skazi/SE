# Workflow Simplification

Status: target design and source evidence. Completion counts are not claimed
until workflows run against a controlled database.

| Workflow | Current route/surface | Observed blocker | First redesign target | Verification state |
|---|---|---|---|---|
| Add worker | Workers, Onboarding, alternate worker APIs | Multiple creation paths and premature active status | One guided intake entry with status-driven next step | Blocked by `WORKFLOW-001` |
| Check documents | Onboarding/KYC, worker lists | Missing-document status is not one obvious queue | Documents needing review with direct worker detail action | Source only |
| Assign worker | Deployments plus duplicate factory nav | Assignment appeared in several mental locations | Workers -> Assign Workers -> choose site -> confirm | Navigation verified; persistence blocked |
| Mark attendance | Attendance hub and supervisor page | Broad module labels hide supervisor task | Attendance -> Supervisor Attendance -> mark current site | Source only |
| Create quotation | Finance hub | Commercial flow mixed with rates and arrears | Sales & Billing -> Quotations -> create and submit | Source only |
| Create invoice | Finance hub | Source fallback and number allocation risks | Sales & Billing -> Invoices -> select billable evidence | Blocked by `WORKFLOW-005/006` |
| Month end | Payroll hub | Wizard wording and optimistic states | Payroll & Accounts -> Month-End Checklist | Source only |

## Measurement policy

The baseline supports only a one-click measurement to open the consolidated
Workers hub. It does not support end-to-end timing or persistence measurement
because the local demo API is intentionally unavailable. Before/after counts for
completed business tasks are **not measured**.

## Worker lifecycle language

```mermaid
flowchart LR
  Added[Worker added] --> Documents[Documents needed]
  Documents --> Review[Documents under review]
  Review --> Ready[Ready to assign]
  Ready --> Assigned[Assigned to a site]
  Assigned --> Exit[Exit / release]
```

This is a UX representation target. The backend state model must be reconciled
before it becomes an authoritative lifecycle display.

