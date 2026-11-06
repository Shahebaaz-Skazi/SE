# Usability Completeness Review

The application has many specialist pages. The highest usability gap was not a missing visual card: it was the absence of a clear answer to “what do I do next?” and “what if the prerequisite is missing?”

Current remediation adds role-aware workflow guides to Workforce, Attendance, Sales & Billing, Payroll & Accounts, Approvals & Operations, and Reports & Settings. Each guide:

- names ordinary business tasks in plain language;
- points to the required first screen;
- describes the prerequisite or fallback condition; and
- filters shortcut cards through the same permitted subtabs as the current user.

Remaining work: use controlled browser sessions for each role to enumerate every create/edit/approve/reject/empty/error/locked state. No source-level guide can prove that all downstream workflows complete correctly.
