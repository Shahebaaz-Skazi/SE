# Financial Validation

## FIN-001 — P1 repaired

`Invoices.jsx` now adapts the attendance-preview API's `purchaseOrder` to the UI shape and prevents the observed `undefined.poNumber` crash.

## Open financial gates

- No independent recomputation of quotation, PO, invoice, GST, payroll, deductions, payment, or balance totals.
- No concurrent payment, duplicate invoice, rollback, statement reconciliation, or export verification.
- Currency unit consistency (paise/rupees) is source-inspected only.
- Dashboard collection amount now receives server-computed `unpaidInvoicesPaise`, but still lacks reconciliation evidence.

Classification: **REAL-UNVERIFIED**; do not approve financial production release.
