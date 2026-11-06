# Open Questions & Business Logic Clarifications

This document tracks ambiguous requirements, statutory configuration placeholders, and business logic decisions that require input from stakeholders or the company's Chartered Accountant (CA).

## 1. Statutory & Compliance Placeholders (Requires CA Confirmation)
The following statutory rates and rules will be seeded with placeholder values and must be configurable. We need the CA to confirm the default/starting values and rules:
- **PF (Provident Fund)**: What is the current employer vs. employee share %? Is the wage ceiling fixed at ₹15,000 for PF deduction?
- **ESI (Employee State Insurance)**: Current employer vs. employee share %? Wage ceiling for ESI eligibility (currently ₹21,000)?
- **Professional Tax (PT)**: What are the PT slabs for Maharashtra (e.g., ₹200/month, ₹300 in Feb)? Are there female worker exemptions?
- **Bonus & LWF (Labour Welfare Fund)**: Standard % for bonus provision? LWF deduction rates and frequency (June/Dec)?
- **Minimum Wages**: What are the official minimum wage rates per skill category (Unskilled, Semi-skilled, Skilled, Highly Skilled) for the current period in the Engineering/Automobile zone in Pune?
- **Overtime Multiplier**: Is it strictly 2x (double rate) as per the Factories Act, or a different agreed rate?
- **TDS Rates**: Standard TDS rate to deduct on contractor payments (Section 194C - 1% for individuals/HUF, 2% for others)?
- **GST SAC Codes**: What exact SAC (Service Accounting Code) should be used for Manpower Supply Services (e.g., 998519)?
- **Statutory Registers**: Exactly which forms/registers need to be generated (e.g., Form B Wage Register, Form D Attendance, Form A Muster Roll)?

## 2. Payroll & Attendance Business Rules
- **Monthly Base Days**: For payroll calculation, do we divide the monthly salary by actual calendar days (28/30/31) or a fixed 26 days to arrive at the daily wage? (The prompt implies daily wage is the base unit, but confirmation is needed for monthly-fixed workers).
- **Holidays & Weekly Offs**: Are weekly offs paid or unpaid for daily wagers? How are national holidays treated?
- **Negative Net Pay**: If advance recovery + statutory deductions exceed earned wages, should we cap deductions at a certain % of gross pay (as per Payment of Wages Act), or allow negative net pay / carry forward the balance?

## 3. Invoicing & Billing
- **Client Certified vs. Company Attendance**: If there is a discrepancy between the supervisor's attendance and the client's certified days, the system bills based on certified days. What happens to the worker's payout? Are they paid for the company days or the certified days?
- **Short Payments**: If Tata Motors short-pays an invoice due to a penalty, does Sonali Enterprises absorb the cost as an expense, or is it recovered from the specific workers/supervisors?

## 4. Workflows & Locking
- **Data Locking**: Once attendance is locked at month-end and payroll is run, any changes require a logged correction. Who has the authority to approve these corrections (e.g., only the Owner or Accountant)?
- **Absconding Workers**: After how many days of unexcused absence is a worker automatically marked as absconding? Does the system automatically hold their pending wages?

## 5. Deployment / Infrastructure
- **WhatsApp/Email API**: Which provider should be used for WhatsApp messaging? (e.g., Twilio, Meta Cloud API, Interakt).
- **File Storage**: Where should uploaded documents (Aadhaar, PAN, photos) and generated PDFs be stored in production? (e.g., AWS S3, Google Cloud Storage).


## 6. Phase 8 Assumptions & Industrial Operations Policies

### 6.1 Billing Models & Cost-Plus Breakdown
- **Cost-Plus Formula**: Configured as: Base Wage + Employer PF (12%) + Employer ESI (3.25%) + Bonus Provision (8.33%) + Agreed Administrative / Service Margin % (typically 8% to 15%).
- **Transparent Annexure**: Client invoice annexure explicitly displays this granular component breakdown line-by-line per worker for contract verification.

### 6.2 Arrears & Retroactive Wage Revision
- **Lock Integrity**: Past finalized payroll runs and client invoices are never mutated or unlocked.
- **Supplementary Runs**: Retroactive wage hikes calculate the difference between historical and revised rates across verified man-days, booking them into a dedicated supplementary payroll run and supplementary debit/tax invoice.

### 6.3 Gate Pass, Induction & Clearance Blocking
- **Zero-Tolerance Site Rules**: Workers holding expired gate passes, unverified medical certificates, or missing plant safety inductions are hard-blocked from roster assignment and deployment exports.

### 6.4 Overtime Multiplier & Rest Interval Rule
- **Factories Act Compliance**: Overtime is calculated at 2× standard hourly wage rate. Roster planning enforces a minimum 8-hour rest interval between consecutive shifts to prevent industrial safety violations.

### 6.5 Client Invoice Credit Period Trigger Point
- **Industrial Billing Custom**: Credit terms (e.g., 30 or 45 days) trigger upon the actual plant gate physical acknowledgment date or client Service Entry Sheet (SES) approval date in SAP, rather than the initial invoice generation date.

### 6.6 Client Penalty Absorption vs Recovery
- **Standard Policy**: Manpower shortage penalties or service-level debit notes from clients are absorbed into company operating expenses by default. Recovery from culpable personnel is restricted by statutory caps under the Payment of Wages Act.

### 6.7 Financial Year-End Closing Carry-Forward
- **Closing Ledger Lock**: Closing an FY freezes all historical ledgers and automatically carries forward cumulative client receivables, vendor payables, worker advances, and earned leave balances into the opening registers of April 1st.
