# Design System

## Foundation

The reconstruction retains Plus Jakarta Sans, restrained slate surfaces, and a
deep Sonali primary colour. It uses them for information hierarchy rather than
decoration.

| Token | Current value | Intended use |
|---|---|---|
| Primary | `#012737` | Primary actions, active navigation, keyboard focus |
| Base surface | `#F8FAFC` | Application background |
| Card surface | `#FFFFFF` | Records, forms, action panels |
| Main text | `#0F172A` | Titles and important content |
| Muted text | `#64748B` | Supporting instructions, never sole error channel |
| Success | `#10B981` | Confirmed positive state only |
| Warning | `#F59E0B` | Needs review or pending action |
| Danger | `#EF4444` | Errors, blocked states, destructive action |

## Rules

- Use an 8px spacing rhythm with compact variants only in dense tables.
- Every screen has one explicit title, a plain-language purpose, and one
  primary action when appropriate.
- Use white cards with subtle borders; gradients, glass, and animation never
  communicate status by themselves.
- Status uses text plus colour. Key actions use icon plus text where space
  allows.
- Buttons and navigation show a 3px visible focus indicator.
- Forms use a label, required marker, helper/example where needed, field error,
  and page-level save outcome.

## Reusable components

| Component | Use | Reconstruction status |
|---|---|---|
| `Button` | Primary, secondary, tertiary, destructive action | Focus-visible behavior added |
| `PageHeader` / `ContextActionHeader` | Location, purpose, next action | Adopt on high-frequency pages next |
| `FormField` | Label, helper, error, required marker | Adopt on onboarding/invoice forms next |
| State views | Honest loading, error, and empty state | Audit page coverage next |
| `SegmentedControl` | Small related workflow views | Hub labels simplified |
| `StatusPill` | Semantic lifecycle/status state | Standardise vocabulary next |

## Prohibited patterns

- Fake online, active-sync, or success states without a verified source.
- Primary actions labelled only Process, Execute, or Manage.
- Colour-only status, icon-only critical actions, and focusless controls.
- Forms that silently discard typed input.

