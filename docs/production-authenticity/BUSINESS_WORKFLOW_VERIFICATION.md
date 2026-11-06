# Business Workflow Verification

| Workflow | State | Evidence / gap |
|---|---|---|
| Worker → onboarding → KYC → assignment | PARTIAL | JSON-backed KYC/workforce paths block authoritative end-to-end claim |
| Assignment → attendance → payroll | REAL-UNVERIFIED | No isolated database calculation/restart tests |
| Client → quotation → PO → billing → collection | REAL-UNVERIFIED | Invoice preview contract fixed, but financial workflow not reconciled |
| Deployment → WhatsApp notice | REAL-UNVERIFIED | Queue/provider code exists; credentials and delivery webhook are unverified |
| Worker exit / PPE return | PARTIAL | No complete persistence and negative-path proof in this audit |

No workflow is classified REAL-VERIFIED without an isolated database outcome and reload/restart proof.
