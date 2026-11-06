# Sonali Enterprises — Industrial ERP Design System (UI-2)

## 1. Principles & Visual Identity
Sonali Enterprises ERP is designed for high-density, real-time industrial operations (MIDC Maharashtra contract manufacturing). The visual design uses an executive glassmorphic light luxury aesthetic with high contrast, calm clarity, and zero cognitive friction.

- **Primary Accent:** Governed by CSS variable `var(--color-primary)` (default Midnight Cyan `#012737` with accent `#00384D`).
- **Glow & Ambient Lighting:** `var(--color-theme-glow)` with subtle floating radial gradients.
- **Glass Card Containers:** `backdrop-blur-2xl bg-white/70 border border-white/80 shadow-xl rounded-[28px]`.
- **Zero Raw Inline Colors:** Hardcoded hex styles (e.g. `style={{ color: '#123456' }}`) are strictly banned. Use theme tokens or Tailwind classes.
- **Zero Arbitrary Tailwind Spacers:** Use standard Tailwind scale classes (`p-4`, `p-6`, `gap-3`, `h-10`, `rounded-2xl`).

---

## 2. Page & Hub Architecture
Every module adheres to the standard layout template:

1. **One-Level Tabs Only:**
   - The parent Hub component manages primary navigation using a single `SegmentedControl`.
   - Sub-screens must **never** introduce a second nested tab row. Screen-internal filters must use filter pills, toggle groups, or dropdown chips.

2. **Standard Page Header & Actions:**
   - Title: Bold semantic header (e.g., `Worker List & Master Registry`).
   - Subtitle: 1-sentence plain-language explanation.
   - Primary action buttons anchored top-right using `<Button>`.

3. **KPI / Metrics Summary Row:**
   - 2 to 4 summary `<KpiCard>` or `<StatCard>` components displaying key counts, active statuses, and financial totals.
   - Format all currency with the rupee symbol and Indian grouping: `₹1,25,000` (`toLocaleString('en-IN')`).

---

## 3. Data Tables & Mobile Cards
Every data table must use the shared `<DataTable>` component:

- **Desktop (md+):** Dense glassmorphic table with column headers, sort indicators, hover highlighting, and formatted cells.
- **Mobile (<md):** Automatic responsive Card Stack mode (`renderCard` or default card view) ensuring zero horizontal scrolling on phone viewports (390px).
- **Text Truncation:** Any field with `truncate` or ellipsis **must** provide a tooltip or `title` attribute so full content is inspectable on hover/tap.
- **Empty State:** Clean `<EmptyState>` with semantic icon, title, description, and call-to-action button when 0 items match.
- **Loading State:** Skeleton shimmer rows matching the column structure.
- **Error State:** `<ErrorState>` card with a "Retry" button.

---

## 4. Forms & Inline Validation
All forms, filters, and inputs must use the shared `<FormField>` component:

- **Required Indicators:** Red asterisk `<span className="text-rose-500">*</span>` on required inputs.
- **Inline Error Messages:** Displayed directly beneath the input with an `<AlertCircle className="w-3.5 h-3.5" />` icon in `text-rose-600`.
- **No Native Alerts:** `window.alert()` and `window.confirm()` are banned. Use `<Modal>` or `useToast()` notifications.

---

## 5. UI Consistency Checklist Mapping
Every screen in each hub must be audited and verified for:
1. Shared `<Button>` usage (no raw unstyled `<button>`).
2. Single-level tab hierarchy.
3. `<DataTable>` with mobile card view mode.
4. `<FormField>` with inline validation.
5. Triad of states: Empty state, Loading state, Error state.
6. Responsive viewports verified at 390px (Mobile) and 1366px (Desktop).
