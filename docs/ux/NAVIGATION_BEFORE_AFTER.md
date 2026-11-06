# Navigation Before and After

## Before

```mermaid
flowchart TD
  Home[Dashboard] --> WorkersTeam[Workers & Team]
  Home --> Attendance[Daily Attendance]
  Home --> Quotes[Quotations & Orders]
  Home --> Factories[Client Factories]
  WorkersTeam --> Assignments[Site Assignments & Bench]
  Factories --> Assignments
  Home --> Settings[Settings]
  Home --> Help[Help & Manual]
  Help --> Reports[Reports route]
  Settings --> Reports
```

## First-pass information architecture

```mermaid
flowchart TD
  Home[Home] --> Workers[Workers]
  Home --> Attendance[Attendance]
  Home --> Billing[Sales & Billing]
  Home --> Payroll[Payroll & Accounts]
  Home --> Operations[Approvals & Operations]
  Home --> Reports[Reports & Settings]
  Home --> Help[Help & Training]
  Workers --> Add[Add Worker]
  Workers --> Assign[Assign Workers]
  Workers --> Requirements[Client Requirements]
  Workers --> Exit[Worker Exit]
  Billing --> Quote[Quotations]
  Billing --> Invoice[Invoices]
  Billing --> Payment[Payments]
```

| Before | After | Reason | Compatibility |
|---|---|---|---|
| Dashboard | Home | Plain entry-point wording | `dashboard` retained |
| Workers & Team | Workers | Makes records the clear primary area | `workforce` retained |
| Client Factories | Removed from sidebar | Duplicate of Assign Workers | `deployments` retained |
| Quotations & Orders | Sales & Billing | Includes invoices and payments | `finance` retained |
| Salary & Profits | Payroll & Accounts | Separates payroll from owner-only analysis | `payroll` retained |
| Safety & Approvals | Approvals & Operations | Makes approval task discoverable | `operations` retained |
| Settings | Reports & Settings | Better describes shared entry | `settings` retained |
| Help & Manual | Help & Training | Separate training destination | legacy aliases retained |

No legacy route was deleted. Aliases remain until usage evidence supports a
separate redirect/telemetry migration.

