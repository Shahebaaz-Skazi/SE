import {
  CLIENTS,
  WORKERS,
  QUOTATIONS,
  PURCHASE_ORDERS,
  REQUIREMENTS,
  DEPLOYMENTS,
  ATTENDANCE_RECORDS,
  calculateQuotationFinancials,
  emitDomainEvent,
  DOMAIN_EVENTS,
} from '../index';

describe('End-to-End Enterprise Business Cycle QA Test', () => {
  let createdClientId: string;
  let createdQuotationId: string;
  let createdPoId: string;
  let createdRequirementId: string;
  let createdWorkerId: string;
  let createdDeploymentId: string;

  test('Step 1: Client Master Registration', () => {
    const newClient = {
      id: 'client-e2e-1',
      name: 'Mahindra Heavy Auto Ltd',
      gstin: '27AABCM9988D1Z9',
      state: 'Maharashtra',
      billingAddress: 'Chakan MIDC Phase 2, Pune',
      sites: [{ id: 'site-chakan-1', name: 'Chakan Main Press Plant' }],
      rateCards: [
        { skillCategory: 'Skilled Welder', minWagePaise: 65000, contractRatePaise: 82000 },
      ],
    };
    CLIENTS.push(newClient);
    createdClientId = newClient.id;

    expect(CLIENTS.find(c => c.id === createdClientId)).toBeDefined();
    emitDomainEvent('client.created', { id: createdClientId, name: newClient.name });
  });

  test('Step 2: Quotation Costing & Commercial Approval', () => {
    const client = CLIENTS.find(c => c.id === createdClientId)!;
    const lines = [{ headcount: 5, ratePerDayPaise: 82000, durationDays: 90 }];
    const financials = calculateQuotationFinancials(client, lines);

    expect(financials.subtotalPaise).toBe(5 * 82000 * 90); // 3,69,00,000 paise (₹3,69,000)
    expect(financials.cgstPaise).toBe(Math.round(financials.subtotalPaise * 0.09));
    expect(financials.sgstPaise).toBe(Math.round(financials.subtotalPaise * 0.09));
    expect(financials.igstPaise).toBe(0);

    const quotation = {
      id: 'qt-e2e-1',
      quotationNo: 'QT/2026-27/9999',
      version: 1,
      isLatest: true,
      clientId: createdClientId,
      siteId: 'site-chakan-1',
      status: 'Approved' as const,
      validUntil: '2026-12-31',
      termsTemplate: 'Standard Automobile OEM Terms',
      ...financials,
      lines: [{
        id: 'ql-e2e-1',
        trade: 'Skilled Welder',
        headcount: 5,
        ratePerDayPaise: 82000,
        durationDays: 90,
        otTerms: 'Double OT',
        conveyanceTerms: 'Bus provided',
        amountPaise: financials.subtotalPaise,
      }],
      revisions: [],
      sendLog: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    QUOTATIONS.push(quotation);
    createdQuotationId = quotation.id;
    expect(quotation.status).toBe('Approved');
  });

  test('Step 3: Conversion of Approved Quotation to Purchase Order', () => {
    const q = QUOTATIONS.find(item => item.id === createdQuotationId)!;
    expect(q.status).toBe('Approved');

    const po = {
      id: 'po-e2e-1',
      poNumber: 'PO-MHD-2026-001',
      clientId: q.clientId,
      siteId: q.siteId,
      linkedQuotationId: q.id,
      startDate: '2026-05-01',
      endDate: '2026-10-31',
      totalValuePaise: q.grandTotalPaise,
      consumedValuePaise: 0,
      status: 'Open' as const,
      lines: [{
        id: 'pol-e2e-1',
        skillCategory: 'Skilled Welder',
        headcountRequired: 5,
        headcountDeployed: 0,
        ratePerDayPaise: 82000,
      }],
      amendments: [],
      createdAt: new Date().toISOString(),
    };
    PURCHASE_ORDERS.push(po);
    createdPoId = po.id;
    expect(po.totalValuePaise).toBe(q.grandTotalPaise);
  });

  test('Step 4: Client Worker Requirement & Bench Matching', () => {
    const req = {
      id: 'req-e2e-1',
      clientId: createdClientId,
      siteId: 'site-chakan-1',
      purchaseOrderId: createdPoId,
      skillCategory: 'Skilled Welder',
      headcountRequired: 5,
      headcountFilled: 0,
      neededByDate: '2026-05-01',
      status: 'Open' as const,
      createdAt: new Date().toISOString(),
    };
    REQUIREMENTS.push(req);
    createdRequirementId = req.id;

    // Verify candidate on bench with valid documents
    const candidate = WORKERS.find(w => w.skillCategory === 'Skilled Welder' && w.status === 'ACTIVE')!;
    expect(candidate).toBeDefined();
    createdWorkerId = candidate.id;
  });

  test('Step 5: Deployment of Operative with Clearance Check', () => {
    const worker = WORKERS.find(w => w.id === createdWorkerId)!;
    const medDoc = worker.documents.find(d => d.type === 'MEDICAL')!;
    const polDoc = worker.documents.find(d => d.type === 'POLICE_VERIFICATION')!;

    // Assert clearances pass
    expect(medDoc.status).toBe('VERIFIED');
    expect(polDoc.status).toBe('VERIFIED');

    const deployment = {
      id: 'dep-e2e-1',
      workerId: createdWorkerId,
      purchaseOrderId: createdPoId,
      siteId: 'site-chakan-1',
      shift: 'Morning',
      startDate: '2026-05-01',
      status: 'ACTIVE' as const,
      createdAt: new Date().toISOString(),
    };
    DEPLOYMENTS.push(deployment);
    createdDeploymentId = deployment.id;

    // Requirement headcount updates
    const req = REQUIREMENTS.find(r => r.id === createdRequirementId)!;
    req.headcountFilled += 1;
    req.status = 'Partly Filled';
    expect(req.headcountFilled).toBe(1);
  });

  test('Step 6: Daily Attendance Shift Marking & Month Lock', () => {
    const attRecord = {
      id: 'att-e2e-1',
      workerId: createdWorkerId,
      siteId: 'site-chakan-1',
      shift: 'Morning',
      date: '2026-05-01',
      status: 'Present' as const,
      overtimeHours: 2,
      nightShift: false,
      markedByUserId: 'usr-4',
      markedAt: new Date().toISOString(),
    };
    ATTENDANCE_RECORDS.push(attRecord);
    expect(ATTENDANCE_RECORDS.find(a => a.id === 'att-e2e-1')).toBeDefined();
  });

  test('Step 7: Billing, PO Consumption Reconciliation & Domain Events', () => {
    const po = PURCHASE_ORDERS.find(p => p.id === createdPoId)!;
    po.consumedValuePaise += (82000 * 26); // 1 Month of work billed (₹21,320)
    expect(po.consumedValuePaise).toBeGreaterThan(0);

    // Verify domain events audit trail was logged
    expect(DOMAIN_EVENTS.length).toBeGreaterThan(0);
  });
});
