// ============================================================
// SONALI ENTERPRISES — DUMMY DATA (Realistic Indian Context)
// ============================================================

export const COMPANY = {
  name: "Sonali Enterprises",
  address: "Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune, Maharashtra - 411062",
  phone: "(020) 66305559",
  email: "sonalient10@gmail.com",
  gst: "27GFYPS8107D1ZR",
  pan: "GFYPS8107D",
  client: "Tata Motors Passenger Vehicles Ltd.",
  clientAddress: "Pune Plant PCBU, Chikhali, Pune, Maharashtra - 410501",
};

export const WORKERS = [
  // Kiran Supervisor (usr-4) - Tata Motors deployments & bench
  { id: "SE-001", workerId: "EMP-001", name: "Rajesh Kumar Sharma", phone: "9823401122", skill: "Welding", skillCategory: "Skilled Welder", dailyWage: 820, dailyWagePaise: 82000, status: "Active", joiningDate: "2023-03-15", daysWorked: 24, department: "Assembly", recruitedBy: { userId: "usr-4", userName: "Kiran Supervisor", userRole: "SUPERVISOR", recruitedAt: "2023-03-15T09:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Tata Motors", activeAssignment: { id: "asgn-tm-1", clientName: "Tata Motors", clientId: "client-1", siteName: "Pimpri Car Plant - Line 1", siteId: "site-tm-1", jobRole: "Skilled Welder", startDate: "2025-06-01", expectedReleaseDate: "2026-10-22", agreedDailyWagePaise: 82000, status: "RELEASE_DUE", shift: "Morning" } },
  { id: "SE-002", workerId: "EMP-002", name: "Suresh Pandurang Jadhav", phone: "9765432100", skill: "Fitter", skillCategory: "Semi-skilled Fitter", dailyWage: 700, dailyWagePaise: 70000, status: "Active", joiningDate: "2023-05-01", daysWorked: 26, department: "Fabrication", recruitedBy: { userId: "usr-4", userName: "Kiran Supervisor", userRole: "SUPERVISOR", recruitedAt: "2023-05-01T10:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Tata Motors", activeAssignment: { id: "asgn-tm-2", clientName: "Tata Motors", clientId: "client-1", siteName: "Pimpri Car Plant - Line 1", siteId: "site-tm-1", jobRole: "Semi-skilled Fitter", startDate: "2025-08-15", expectedReleaseDate: "2026-12-31", agreedDailyWagePaise: 70000, status: "ACTIVE", shift: "General" } },
  { id: "SE-003", workerId: "EMP-003", name: "Mahesh Vitthal Kale", phone: "9812345678", skill: "Electrician", skillCategory: "Industrial Electrician", dailyWage: 800, dailyWagePaise: 80000, status: "Active", joiningDate: "2022-11-10", daysWorked: 22, department: "Electrical", recruitedBy: { userId: "usr-4", userName: "Kiran Supervisor", userRole: "SUPERVISOR", recruitedAt: "2022-11-10T11:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Tata Motors", activeAssignment: { id: "asgn-tm-3", clientName: "Tata Motors", clientId: "client-1", siteName: "Chakan Industrial Robot Bay 4", siteId: "site-tm-4", jobRole: "Industrial Electrician", startDate: "2025-09-01", expectedReleaseDate: "2026-11-15", agreedDailyWagePaise: 80000, status: "ACTIVE", shift: "Night" } },
  { id: "SE-004", workerId: "EMP-004", name: "Vinod Ramesh Patil", phone: "9900112233", skill: "Helper", skillCategory: "Unskilled Helper", dailyWage: 550, dailyWagePaise: 55000, status: "Active", joiningDate: "2024-01-05", daysWorked: 25, department: "General", recruitedBy: { userId: "usr-4", userName: "Kiran Supervisor", userRole: "SUPERVISOR", recruitedAt: "2024-01-05T09:30:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED" },
  { id: "SE-005", workerId: "EMP-005", name: "Santosh Dnyandev More", phone: "9876123456", skill: "Painter", skillCategory: "Industrial Painter", dailyWage: 650, dailyWagePaise: 65000, status: "Active", joiningDate: "2023-07-20", daysWorked: 20, department: "Finishing", recruitedBy: { userId: "usr-4", userName: "Kiran Supervisor", userRole: "SUPERVISOR", recruitedAt: "2023-07-20T14:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "PENDING" },

  // Rahul HR (usr-2) - Mahindra Heavy Auto deployments & bench
  { id: "SE-006", workerId: "EMP-006", name: "Anil Baburao Gaikwad", phone: "9654321789", skill: "CNC Operator", skillCategory: "CNC Operator", dailyWage: 950, dailyWagePaise: 95000, status: "Active", joiningDate: "2022-08-15", daysWorked: 26, department: "Machining", recruitedBy: { userId: "usr-2", userName: "Rahul HR", userRole: "HR", recruitedAt: "2022-08-15T09:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Mahindra Heavy Auto", activeAssignment: { id: "asgn-mha-1", clientName: "Mahindra Heavy Auto", clientId: "client-3", siteName: "Chakan Assembly Plant 2", siteId: "site-mha-1", jobRole: "CNC Operator", startDate: "2025-05-10", expectedReleaseDate: "2026-10-25", agreedDailyWagePaise: 95000, status: "RELEASE_DUE", shift: "Morning" } },
  { id: "SE-007", workerId: "EMP-007", name: "Prakash Shankar Bhosale", phone: "9988776655", skill: "Assembly Fitter", skillCategory: "Assembly Fitter", dailyWage: 750, dailyWagePaise: 75000, status: "Active", joiningDate: "2023-02-28", daysWorked: 25, department: "Assembly", recruitedBy: { userId: "usr-2", userName: "Rahul HR", userRole: "HR", recruitedAt: "2023-02-28T10:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Mahindra Heavy Auto", activeAssignment: { id: "asgn-mha-2", clientName: "Mahindra Heavy Auto", clientId: "client-3", siteName: "Talegaon High-Tonnage Press Line", siteId: "site-mha-2", jobRole: "Assembly Fitter", startDate: "2025-07-01", expectedReleaseDate: "2026-12-15", agreedDailyWagePaise: 75000, status: "ACTIVE", shift: "General" } },
  { id: "SE-008", workerId: "EMP-008", name: "Dinesh Narayan Shinde", phone: "9123456780", skill: "Turner", skillCategory: "Lathe Turner", dailyWage: 700, dailyWagePaise: 70000, status: "Active", joiningDate: "2023-09-10", daysWorked: 24, department: "Machining", recruitedBy: { userId: "usr-2", userName: "Rahul HR", userRole: "HR", recruitedAt: "2023-09-10T11:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED" },
  { id: "SE-009", workerId: "EMP-009", name: "Amol Ramchandra Deshmukh", phone: "9765001122", skill: "Forklift Operator", skillCategory: "Forklift Operator", dailyWage: 850, dailyWagePaise: 85000, status: "Active", joiningDate: "2023-11-01", daysWorked: 22, department: "Logistics", recruitedBy: { userId: "usr-2", userName: "Rahul HR", userRole: "HR", recruitedAt: "2023-11-01T15:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "MANUAL_REVIEW" },

  // Sonali Patil (usr-1) - Bharat Forge Ltd deployments & bench
  { id: "SE-010", workerId: "EMP-010", name: "Ganesh Maruti Waghmare", phone: "9800234567", skill: "Quality Inspector", skillCategory: "Quality Inspector", dailyWage: 900, dailyWagePaise: 90000, status: "Active", joiningDate: "2022-06-01", daysWorked: 26, department: "Quality", recruitedBy: { userId: "usr-1", userName: "Sonali Patil", userRole: "OWNER", recruitedAt: "2022-06-01T09:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED", client: "Bharat Forge Ltd", activeAssignment: { id: "asgn-bf-1", clientName: "Bharat Forge Ltd", clientId: "client-2", siteName: "Forging Shop Mundra", siteId: "site-bf-1", jobRole: "Quality Inspector", startDate: "2025-04-01", expectedReleaseDate: "2026-11-30", agreedDailyWagePaise: 90000, status: "ACTIVE", shift: "General" } },
  { id: "SE-011", workerId: "EMP-011", name: "Sandip Tukaram Salunkhe", phone: "9823112244", skill: "Heavy Press Operator", skillCategory: "Heavy Press Operator", dailyWage: 920, dailyWagePaise: 92000, status: "Active", joiningDate: "2023-04-12", daysWorked: 25, department: "Fabrication", recruitedBy: { userId: "usr-1", userName: "Sonali Patil", userRole: "OWNER", recruitedAt: "2023-04-12T10:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED", client: "Bharat Forge Ltd", activeAssignment: { id: "asgn-bf-2", clientName: "Bharat Forge Ltd", clientId: "client-2", siteName: "Heavy Press Division Baramati", siteId: "site-bf-2", jobRole: "Heavy Press Operator", startDate: "2025-07-15", expectedReleaseDate: "2027-01-15", agreedDailyWagePaise: 92000, status: "ACTIVE", shift: "Morning" } },
  { id: "SE-012", workerId: "EMP-012", name: "Manoj Baban Chavan", phone: "9823223355", skill: "Fitter", skillCategory: "Precision Tool Fitter", dailyWage: 720, dailyWagePaise: 72000, status: "Active", joiningDate: "2024-02-01", daysWorked: 23, department: "Maintenance", recruitedBy: { userId: "usr-1", userName: "Sonali Patil", userRole: "OWNER", recruitedAt: "2024-02-01T11:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED" },

  // Sachin Supervisor (usr-6) - Thermax Ltd deployments & bench
  { id: "SE-013", workerId: "EMP-013", name: "Nitin Pandurang Rane", phone: "9823334466", skill: "Pressure Welder", skillCategory: "Pressure Welder", dailyWage: 960, dailyWagePaise: 96000, status: "Active", joiningDate: "2023-08-10", daysWorked: 25, department: "Fabrication", recruitedBy: { userId: "usr-6", userName: "Sachin Supervisor", userRole: "SUPERVISOR", recruitedAt: "2023-08-10T09:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED", client: "Thermax Ltd", activeAssignment: { id: "asgn-tx-1", clientName: "Thermax Ltd", clientId: "client-4", siteName: "Bhosari Boiler & Heat Recovery Plant", siteId: "site-tx-1", jobRole: "Pressure Welder", startDate: "2025-06-20", expectedReleaseDate: "2026-12-20", agreedDailyWagePaise: 96000, status: "ACTIVE", shift: "Morning" } },
  { id: "SE-014", workerId: "EMP-014", name: "Ajay Ashok Kadam", phone: "9823445577", skill: "Boiler Attendant", skillCategory: "Boiler Attendant", dailyWage: 780, dailyWagePaise: 78000, status: "Active", joiningDate: "2024-01-15", daysWorked: 24, department: "Maintenance", recruitedBy: { userId: "usr-6", userName: "Sachin Supervisor", userRole: "SUPERVISOR", recruitedAt: "2024-01-15T14:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED", client: "Thermax Ltd", activeAssignment: { id: "asgn-tx-2", clientName: "Thermax Ltd", clientId: "client-4", siteName: "Chinchwad Clean Energy Systems", siteId: "site-tx-2", jobRole: "Boiler Attendant", startDate: "2025-08-01", expectedReleaseDate: "2027-02-28", agreedDailyWagePaise: 78000, status: "ACTIVE", shift: "General" } },
  { id: "SE-015", workerId: "EMP-015", name: "Vijay Dattatray Pawar", phone: "9823556688", skill: "HVAC Technician", skillCategory: "HVAC Technician", dailyWage: 860, dailyWagePaise: 86000, status: "Active", joiningDate: "2024-03-01", daysWorked: 22, department: "Maintenance", recruitedBy: { userId: "usr-6", userName: "Sachin Supervisor", userRole: "SUPERVISOR", recruitedAt: "2024-03-01T10:00:00Z" }, responsibleSupervisorId: "usr-6", responsibleSupervisorName: "Sachin Supervisor", kycStatus: "VERIFIED" },

  // Priya Sharma (usr-7) - Tata Motors CVBU deployments & bench
  { id: "SE-016", workerId: "EMP-016", name: "Rohit Ramesh Shinde", phone: "9823667799", skill: "Automotive Mechanic", skillCategory: "Automotive Mechanic", dailyWage: 840, dailyWagePaise: 84000, status: "Active", joiningDate: "2023-10-05", daysWorked: 26, department: "Assembly", recruitedBy: { userId: "usr-7", userName: "Priya Sharma", userRole: "HR", recruitedAt: "2023-10-05T09:30:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Tata Motors CVBU", activeAssignment: { id: "asgn-cv-1", clientName: "Tata Motors CVBU", clientId: "client-1", siteName: "Chikhali Commercial Vehicle Depot", siteId: "site-tm-2", jobRole: "Automotive Mechanic", startDate: "2025-05-01", expectedReleaseDate: "2026-10-28", agreedDailyWagePaise: 84000, status: "RELEASE_DUE", shift: "Morning" } },
  { id: "SE-017", workerId: "EMP-017", name: "Deepak Laxman Jagtap", phone: "9823778800", skill: "Component Assembler", skillCategory: "Component Assembler", dailyWage: 760, dailyWagePaise: 76000, status: "Active", joiningDate: "2024-01-10", daysWorked: 25, department: "Assembly", recruitedBy: { userId: "usr-7", userName: "Priya Sharma", userRole: "HR", recruitedAt: "2024-01-10T11:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "VERIFIED", client: "Tata Motors CVBU", activeAssignment: { id: "asgn-cv-2", clientName: "Tata Motors CVBU", clientId: "client-1", siteName: "Bhosari Component Assembly", siteId: "site-tm-3", jobRole: "Component Assembler", startDate: "2025-07-20", expectedReleaseDate: "2026-11-20", agreedDailyWagePaise: 76000, status: "ACTIVE", shift: "General" } },
  { id: "SE-018", workerId: "EMP-018", name: "Prashant Balasaheb Jagdale", phone: "9823889911", skill: "Quality Inspector", skillCategory: "Quality Inspector", dailyWage: 880, dailyWagePaise: 88000, status: "Active", joiningDate: "2024-04-01", daysWorked: 22, department: "Quality", recruitedBy: { userId: "usr-7", userName: "Priya Sharma", userRole: "HR", recruitedAt: "2024-04-01T15:00:00Z" }, responsibleSupervisorId: "usr-4", responsibleSupervisorName: "Kiran Supervisor", kycStatus: "PENDING" },
];

export const QUOTATIONS = [
  {
    id: "QT-2025-001",
    date: "2025-09-01",
    client: "Tata Motors Ltd.",
    description: "Supply of skilled welders and fitters for chassis assembly line at MIDC, Pimpri plant",
    workers: 8,
    duration: 30,
    ratePerWorkerPerDay: 750,
    total: 8 * 30 * 750,
    status: "Approved",
    notes: "Includes safety gear and PPE"
  },
  {
    id: "QT-2025-002",
    date: "2025-09-10",
    client: "Tata Motors Ltd.",
    description: "Provision of electricians and CNC operators for new production line setup",
    workers: 5,
    duration: 45,
    ratePerWorkerPerDay: 875,
    total: 5 * 45 * 875,
    status: "Sent",
    notes: "Includes overtime clause at 1.5x rate"
  },
  {
    id: "QT-2025-003",
    date: "2025-09-20",
    client: "Tata Motors Ltd.",
    description: "General helpers and material handling workers for paint shop operations",
    workers: 12,
    duration: 20,
    ratePerWorkerPerDay: 575,
    total: 12 * 20 * 575,
    status: "Draft",
    notes: "Seasonal requirement during Diwali rush period"
  },
];

export const PURCHASE_ORDERS = [
  {
    id: "PO-TM-2025-078",
    date: "2025-09-02",
    workType: "Chassis Assembly Line Support — Welding & Fitting",
    workersRequired: 8,
    duration: 30,
    value: 180000,
    status: "In Progress",
    linkedQuotation: "QT-2025-001",
    workers: ["SE-001", "SE-002", "SE-003", "SE-004", "SE-005", "SE-006", "SE-008", "SE-010"],
    startDate: "2025-09-05",
    endDate: "2025-10-05",
    contactPerson: "Mr. Ramesh Mehta, GM Operations"
  },
  {
    id: "PO-TM-2025-055",
    date: "2025-08-01",
    workType: "Paint Shop Material Handling",
    workersRequired: 6,
    duration: 25,
    value: 82500,
    status: "Completed",
    linkedQuotation: null,
    workers: ["SE-004", "SE-005", "SE-007", "SE-009"],
    startDate: "2025-08-05",
    endDate: "2025-08-30",
    contactPerson: "Mr. Sunil Verma, Plant Manager"
  },
  {
    id: "PO-TM-2025-062",
    date: "2025-08-15",
    workType: "Engine Assembly Plant — CNC & Machining Support",
    workersRequired: 4,
    duration: 20,
    value: 76000,
    status: "Open",
    linkedQuotation: "QT-2025-002",
    workers: ["SE-006", "SE-008"],
    startDate: "2025-10-01",
    endDate: "2025-10-21",
    contactPerson: "Mr. Ashok Kulkarni, Production Head"
  },
];

export const INVOICES = [
  {
    id: "INV-SE-2025-001",
    date: "2025-08-31",
    po: "PO-TM-2025-055",
    billTo: "Tata Motors Ltd.",
    billToAddress: "MIDC, Pimpri, Pune - 411018",
    description: "Paint Shop Material Handling — 6 workers × 25 days",
    workerCount: 6,
    daysWorked: 25,
    ratePerDay: 550,
    subtotal: 6 * 25 * 550,
    gst: 6 * 25 * 550 * 0.18,
    grandTotal: 6 * 25 * 550 * 1.18,
    status: "Paid",
    paidDate: "2025-09-10",
    dueDate: "2025-09-15"
  },
  {
    id: "INV-SE-2025-002",
    date: "2025-09-15",
    po: "PO-TM-2025-078",
    billTo: "Tata Motors Ltd.",
    billToAddress: "MIDC, Pimpri, Pune - 411018",
    description: "Chassis Assembly Line Support — 8 workers × 30 days (Welding & Fitting)",
    workerCount: 8,
    daysWorked: 30,
    ratePerDay: 750,
    subtotal: 8 * 30 * 750,
    gst: 8 * 30 * 750 * 0.18,
    grandTotal: 8 * 30 * 750 * 1.18,
    status: "Pending",
    paidDate: null,
    dueDate: "2025-09-30"
  },
  {
    id: "INV-SE-2025-003",
    date: "2025-07-31",
    po: null,
    billTo: "Tata Motors Ltd.",
    billToAddress: "MIDC, Pimpri, Pune - 411018",
    description: "Electrical Maintenance Team — 3 workers × 22 days",
    workerCount: 3,
    daysWorked: 22,
    ratePerDay: 825,
    subtotal: 3 * 22 * 825,
    gst: 3 * 22 * 825 * 0.18,
    grandTotal: 3 * 22 * 825 * 1.18,
    status: "Overdue",
    paidDate: null,
    dueDate: "2025-08-15"
  },
];

export const PAYROLL = [
  { workerId: "SE-001", daysWorked: 24, dailyWage: 750, grossPay: 24 * 750, pf: 24 * 750 * 0.12, esic: 24 * 750 * 0.0075, netPay: 24 * 750 * (1 - 0.12 - 0.0075), status: "Paid" },
  { workerId: "SE-002", daysWorked: 26, dailyWage: 700, grossPay: 26 * 700, pf: 26 * 700 * 0.12, esic: 26 * 700 * 0.0075, netPay: 26 * 700 * (1 - 0.12 - 0.0075), status: "Paid" },
  { workerId: "SE-003", daysWorked: 22, dailyWage: 800, grossPay: 22 * 800, pf: 22 * 800 * 0.12, esic: 22 * 800 * 0.0075, netPay: 22 * 800 * (1 - 0.12 - 0.0075), status: "Pending" },
  { workerId: "SE-004", daysWorked: 25, dailyWage: 550, grossPay: 25 * 550, pf: 25 * 550 * 0.12, esic: 25 * 550 * 0.0075, netPay: 25 * 550 * (1 - 0.12 - 0.0075), status: "Pending" },
  { workerId: "SE-005", daysWorked: 20, dailyWage: 650, grossPay: 20 * 650, pf: 20 * 650 * 0.12, esic: 20 * 650 * 0.0075, netPay: 20 * 650 * (1 - 0.12 - 0.0075), status: "Paid" },
  { workerId: "SE-006", daysWorked: 26, dailyWage: 950, grossPay: 26 * 950, pf: 26 * 950 * 0.12, esic: 26 * 950 * 0.0075, netPay: 26 * 950 * (1 - 0.12 - 0.0075), status: "Pending" },
  { workerId: "SE-008", daysWorked: 24, dailyWage: 700, grossPay: 24 * 700, pf: 24 * 700 * 0.12, esic: 24 * 700 * 0.0075, netPay: 24 * 700 * (1 - 0.12 - 0.0075), status: "Pending" },
  { workerId: "SE-009", daysWorked: 22, dailyWage: 850, grossPay: 22 * 850, pf: 22 * 850 * 0.12, esic: 22 * 850 * 0.0075, netPay: 22 * 850 * (1 - 0.12 - 0.0075), status: "Pending" },
  { workerId: "SE-010", daysWorked: 26, dailyWage: 900, grossPay: 26 * 900, pf: 26 * 900 * 0.12, esic: 26 * 900 * 0.0075, netPay: 26 * 900 * (1 - 0.12 - 0.0075), status: "Paid" },
];

export const PL_HISTORY = [
  {
    month: "July 2025",
    revenue: 162855,
    workerWages: 108900,
    otherExpenses: 12000,
    netProfit: 162855 - 108900 - 12000,
    invoiceCount: 2,
    workerCount: 8
  },
  {
    month: "August 2025",
    revenue: 248850,
    workerWages: 156400,
    otherExpenses: 15000,
    netProfit: 248850 - 156400 - 15000,
    invoiceCount: 3,
    workerCount: 10
  },
  {
    month: "September 2025",
    revenue: 338040,
    workerWages: 214200,
    otherExpenses: 18000,
    netProfit: 338040 - 214200 - 18000,
    invoiceCount: 2,
    workerCount: 9
  }
];

export const ONBOARDING = [
  {
    id: "ONB-2025-001",
    name: "Vikram Ramesh More",
    phone: "9890123456",
    address: "Plot 42, Sector 10, Bhosari, Pune - 411026",
    dob: "1996-05-14",
    gender: "Male",
    emergencyName: "Ramesh More (Father)",
    emergencyPhone: "9890001122",
    skill: "Welding",
    expectedWage: 750,
    department: "Assembly",
    currentStep: 2, // Document Collection
    status: "In Progress",
    daysStarted: 3,
    startDate: "2025-09-02",
    documents: {
      aadhaar: "Uploaded",
      pan: "Uploaded",
      photo: "Uploaded",
      passbook: "Pending",
      experience: "Pending",
    },
    medical: {
      date: "2025-09-06",
      center: "Apex Occupational Health Center, Chinchwad",
      result: "Pending",
      remarks: "Scheduled for Saturday morning",
    },
    police: {
      submittedDate: "2025-09-03",
      refNo: "PUN-POL-2025-8841",
      status: "Pending",
    }
  },
  {
    id: "ONB-2025-002",
    name: "Pravin Tukaram Shinde",
    phone: "9766554433",
    address: "Flat 201, Shanti Nagar, Akurdi, Pune - 411035",
    dob: "1994-11-20",
    gender: "Male",
    emergencyName: "Sunita Shinde (Wife)",
    emergencyPhone: "9766554400",
    skill: "Electrician",
    expectedWage: 800,
    department: "Electrical",
    currentStep: 3, // Medical Verification
    status: "Blocked",
    daysStarted: 5,
    startDate: "2025-08-31",
    documents: {
      aadhaar: "Verified",
      pan: "Verified",
      photo: "Verified",
      passbook: "Verified",
      experience: "Verified",
    },
    medical: {
      date: "2025-09-03",
      center: "Lifepoint Multispecialty Hospital, Wakad",
      result: "Unfit",
      remarks: "BP 165/105 mmHg detected. Re-examination recommended after medication.",
    },
    police: {
      submittedDate: "2025-09-01",
      refNo: "PUN-POL-2025-7712",
      status: "Cleared",
    }
  },
  {
    id: "ONB-2025-003",
    name: "Rahul Devendra Thorat",
    phone: "9922334455",
    address: "Near Water Tank, Nigdi Pradhikaran, Pune - 411044",
    dob: "1998-02-08",
    gender: "Male",
    emergencyName: "Devendra Thorat (Father)",
    emergencyPhone: "9922334400",
    skill: "Fitter",
    expectedWage: 700,
    department: "Fabrication",
    currentStep: 5, // Final Review & Activation
    status: "Completed",
    daysStarted: 7,
    startDate: "2025-08-29",
    documents: {
      aadhaar: "Verified",
      pan: "Verified",
      photo: "Verified",
      passbook: "Verified",
      experience: "Verified",
    },
    medical: {
      date: "2025-09-01",
      center: "Apex Occupational Health Center, Chinchwad",
      result: "Fit",
      remarks: "Physically fit for industrial workshop activities.",
    },
    police: {
      submittedDate: "2025-08-30",
      refNo: "PUN-POL-2025-6610",
      status: "Cleared",
    }
  }
];

export const OFFBOARDING = [
  {
    id: "OFF-2025-001",
    workerId: "SE-007",
    workerName: "Prakash Shankar Bhosale",
    skill: "Welder",
    department: "Assembly",
    joiningDate: "2023-02-28",
    exitType: "Contract End",
    lastDate: "2025-08-30",
    reason: "Completion of 6-month chassis welding contract project",
    daysWorked: 26,
    dailyWage: 750,
    pendingWages: 19500,
    advanceDeductions: 0,
    netSettlement: 19500,
    settlementStatus: "Paid",
    completionStatus: "Completed",
    clearance: {
      idCard: true,
      uniform: true,
      noDues: true,
      exitInterview: true,
    }
  },
  {
    id: "OFF-2025-002",
    workerId: "SE-005",
    workerName: "Santosh Dnyandev More",
    skill: "Painter",
    department: "Finishing",
    joiningDate: "2023-07-20",
    exitType: "Resignation",
    lastDate: "2025-09-15",
    reason: "Moving back to hometown in Satara due to personal reasons",
    daysWorked: 20,
    dailyWage: 650,
    pendingWages: 13000,
    advanceDeductions: 2000,
    netSettlement: 11000,
    settlementStatus: "Pending",
    completionStatus: "In Progress",
    clearance: {
      idCard: true,
      uniform: true,
      noDues: false,
      exitInterview: true,
    }
  }
];

export const ACTIVITY_FEED = [
  { id: 1, type: "invoice", text: "Invoice INV-SE-2025-002 raised for ₹2,12,400", time: "2 hours ago", icon: "📄" },
  { id: 2, type: "payment", text: "Payment received for INV-SE-2025-001 — ₹96,030", time: "1 day ago", icon: "💰" },
  { id: 3, type: "po", text: "New PO received: PO-TM-2025-078 from Tata Motors", time: "2 days ago", icon: "📋" },
  { id: 4, type: "worker", text: "Amol Deshmukh (SE-009) marked attendance for 22 days", time: "3 days ago", icon: "👷" },
  { id: 5, type: "quotation", text: "Quotation QT-2025-001 approved by Tata Motors", time: "4 days ago", icon: "✅" },
];

export const REVENUE_CHART = [
  { month: "Apr", value: 120000 },
  { month: "May", value: 195000 },
  { month: "Jun", value: 145000 },
  { month: "Jul", value: 162855 },
  { month: "Aug", value: 248850 },
  { month: "Sep", value: 338040 },
];
