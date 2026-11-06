# Workflow Boundaries

## Natural task boundaries established from implementation

1. **Worker lifecycle:** candidate identity → document verification → readiness → assignment → attendance → release/final settlement. Current ownership spans Workforce, Attendance, Payroll, Operations, and project detail views. Keep stages distinct but make the worker record the shared context.
2. **Project delivery:** client/site → requirement → quotation → purchase order → deployment → attendance → invoicing → collection → completion. `Project360.jsx` is the only source-level aggregate but it currently presents it as a nested modal and redirects some detail through other screens.
3. **Daily site operation:** deployment roster → attendance/OT → absence cover → safety/PPE event → site update. Supervisor Attendance is a legitimate role/device-specific entry mode; it should not become a disconnected duplicate.
4. **Quote-to-cash:** commercial offer → approval → work order → attendance/certification → invoice → receipt/TDS → aging. Finance already holds most stages; Project 360 should expose read-only project context and contextual actions rather than a second commercial navigation system.
5. **Payroll close:** attendance/certification/leave/OT → payroll calculation → bank payment evidence → payslip/audit record. A guided close may be useful, but it must use the same underlying records as the daily screens.
6. **Safety and asset control:** safety instruction/fine → PPE issue/return → stock → worker/project evidence. PPE stock and worker issue history are both needed, but their boundary should be explicit: Stock is inventory; worker record is custody; safety register is incident/compliance.

## Current forced context switches

- Worker document and readiness investigation can pass from Workforce overview → Workers → quick verification → external registry.
- Project financial investigation can pass from Project 360 modal → Finance tab → quotation/PO/invoice local views.
- Attendance decisions then payroll require changing top-level hubs even though payroll eligibility depends on attendance lock state.

## Business rules still unresolved

The source demonstrates UI relationships, not confirmed business policy for who owns final verification, whether a supervisor can request requirements, whether PPE uses serialised inventory, and which rate cards legally control billing/payroll. These require business confirmation before restructuring.

