# Repository Audit - Sonali Enterprises ERP Demo

This audit evaluates the current React + Vite + Tailwind frontend codebase. Currently, all data is loaded from `src/data/dummyData.js` and managed in local React state. There is no backend, database, or persistent storage.

## General Architecture & Infrastructure
- **Build System**: Vite (WORKING - `vite.config.js`)
- **Styling**: Tailwind CSS v3 (WORKING - configured properly with custom layers)
- **Routing**: Custom state-based single-page routing `App.jsx` (DEMO-ONLY - needs React Router or TanStack Router for deep linking & auth guards)
- **Data Layer**: In-memory React state initialized from `dummyData.js` (DEMO-ONLY - needs replacement with React Query/Axios + backend APIs)
- **Authentication**: None (BROKEN/MISSING - requires full login flow, JWT handling, role-based guards)

## Modules & Components

### 1. App Shell & Layout (`App.jsx`, `Sidebar.jsx`, `BottomNav.jsx`)
- **Desktop Sidebar**: Renders navigation links, active states (WORKING UI). Navigation click action (DEMO-ONLY state update).
- **Mobile Bottom Nav**: Renders navigation drawer (WORKING UI).
- **User Profile Display**: Hardcoded to "Sonali Patil - Administrator" (DEMO-ONLY).

### 2. Dashboard (`Dashboard.jsx`)
- **KPI Stat Cards**: Renders worker count, POs, invoices, revenue, profit (DEMO-ONLY data).
- **Revenue Trajectory Chart**: Custom SVG bar chart (WORKING UI, DEMO-ONLY data).
- **Quick Action Buttons**: "New Quotation", "New Invoice", "Add Worker" (BROKEN - do nothing or trigger UI state only).
- **Audit Log / Activity Feed**: List of recent events (DEMO-ONLY data).

### 3. Workers (`Workers.jsx`)
- **Worker List Table**: Displays workers with basic info (WORKING UI).
- **Search & Filters**: Local text search and status filter (WORKING purely in-memory).
- **Add Worker Button & Modal**: Opens a form (WORKING UI). Submit action (DEMO-ONLY - updates local state, resets on reload).
- **Worker Detail Drawer**: Slide-over panel with attendance/wage summary (WORKING UI, DEMO-ONLY data).

### 4. Onboarding (`Onboarding.jsx`)
- **Onboarding List Table**: Shows candidates (DEMO-ONLY data).
- **5-Step Stepper Flow**: Navigation between Basic Info, Documents, Medical, Police, Activation (WORKING UI).
- **Generate Digital Link Button**: Opens a modal showing a fake URL and WhatsApp/SMS buttons (DEMO-ONLY - deep links don't have real backend endpoints to target).
- **File Upload Inputs**: File input fields exist but have no file handling/storage (DEMO-ONLY).
- **Activate Worker Button**: Moves candidate to local Worker state (DEMO-ONLY).

### 5. Offboarding (`Offboarding.jsx`)
- **Offboarding List Table**: (DEMO-ONLY data).
- **4-Step Stepper Flow**: Initiation, Settlement, Clearance, Experience Letter (WORKING UI).
- **Settlement Calculator**: Auto-calculates based on daily wage × days - advances (WORKING logic, but in-memory).
- **Mark as Paid Button**: Updates local state (DEMO-ONLY).
- **Settlement Slip Modal**: Generates UI voucher (WORKING UI, no PDF export).
- **Experience Letter Modal**: Generates UI letter (WORKING UI, no PDF export).

### 6. Quotations (`Quotations.jsx`)
- **Quotation List**: (DEMO-ONLY data).
- **Create Quotation Wizard**: Auto-calculates subtotal/GST/Total (WORKING logic). Submit action (DEMO-ONLY).
- **View Quotation Detail Card**: Official layout view (WORKING UI). PDF generation (MISSING).

### 7. Purchase Orders (`PurchaseOrders.jsx`)
- **PO List Cards**: Displays POs with progress bars for deployment (WORKING UI, DEMO-ONLY data).
- **Progress Tracking Logic**: Local calculations of required vs deployed (WORKING logic).

### 8. Invoices (`Invoices.jsx`)
- **Invoice List**: (DEMO-ONLY data).
- **Invoice Generation Logic**: 18% flat GST calculation (DEMO-ONLY - does not handle CGST/SGST/IGST dynamically based on place of supply).
- **Tax Invoice Print Modal**: Generates UI invoice (WORKING UI, no PDF export).
- **Payment Status Toggle**: Updates local state (DEMO-ONLY).

### 9. Payroll (`Payroll.jsx`)
- **Payroll Table**: Monthly summary (DEMO-ONLY data).
- **Wage Calculation Logic**: Gross Pay - Advances - PF (WORKING UI logic, but hardcoded and non-configurable).
- **Margin Analysis Header**: Compares total billed vs wages (DEMO-ONLY).

### 10. Profit & Loss (`ProfitLoss.jsx`)
- **KPI Summary**: Revenue, Wages, Expenses, Profit Margin (DEMO-ONLY).
- **6-Month Historical Table**: (DEMO-ONLY).
- **Visual Margin Progress Bars**: CSS indicators (WORKING UI).

## Summary
The current repository is an excellent **Visual Prototype (UI/UX)**. The visual design system (Tailwind classes, custom components, SVG icons) is robust and reusable. However, **100% of the business logic, state management, and data operations** must be rewritten to interface with a real backend API, replacing `dummyData.js` entirely.
