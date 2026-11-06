# Action Registry

## Enabled

| Action | Policy |
|---|---|
| Navigate to authorised workspace | Confirmation required in chat |
| Read bounded role/site-scoped operational context | Automatic after authentication |
| Upload/link private chat attachment | Conversation owner only |

## Disabled pending hardening

`createPurchaseOrderDraft`, `submitPurchaseOrderForApproval`, `createDeploymentPreparation`, `proposeWorkerAssignments`, `createQuotationDraft`, `createInvoiceDraft`, and attendance import actions.

Every future registry entry must define argument schema, record scope, preconditions, idempotency key, approval policy, transaction/compensation policy, receipt, and audit event. Model output never maps directly to a route, SQL query, or shell command.
