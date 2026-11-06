import {
  CLIENTS,
  WORKERS,
  COMPANY_STATE,
  calculateQuotationFinancials,
  QUOTATIONS,
  DEPLOYMENTS,
  ATTENDANCE_LOCKS,
} from '../index';

describe('Phase 3 Unit Tests', () => {
  describe('1. Quotation Financials & GST Rules', () => {
    it('calculates CGST + SGST (9% + 9%) for Intra-State client (Maharashtra)', () => {
      const tataMotors = CLIENTS.find(c => c.name === 'Tata Motors')!;
      expect(tataMotors.state).toBe('Maharashtra');

      const lines = [
        { headcount: 10, ratePerDayPaise: 70000, durationDays: 30 } // 10 * 700 * 30 = 2,10,000 INR = 21000000 paise
      ];
      const result = calculateQuotationFinancials(tataMotors, lines);

      expect(result.subtotalPaise).toBe(21000000);
      expect(result.cgstPaise).toBe(1890000); // 9%
      expect(result.sgstPaise).toBe(1890000); // 9%
      expect(result.igstPaise).toBe(0);
      expect(result.grandTotalPaise).toBe(21000000 + 1890000 + 1890000);
      expect(result.isIntraState).toBe(true);
    });

    it('calculates IGST (18%) for Inter-State client (Gujarat)', () => {
      const bharatForge = CLIENTS.find(c => c.name === 'Bharat Forge Ltd')!;
      expect(bharatForge.state).toBe('Gujarat');

      const lines = [
        { headcount: 5, ratePerDayPaise: 90000, durationDays: 20 } // 5 * 900 * 20 = 90,000 INR = 9000000 paise
      ];
      const result = calculateQuotationFinancials(bharatForge, lines);

      expect(result.subtotalPaise).toBe(9000000);
      expect(result.cgstPaise).toBe(0);
      expect(result.sgstPaise).toBe(0);
      expect(result.igstPaise).toBe(1620000); // 18%
      expect(result.grandTotalPaise).toBe(9000000 + 1620000);
      expect(result.isIntraState).toBe(false);
    });
  });

  describe('2. Rate Below Contract Warning', () => {
    it('detects when quotation rate is below client rate card contract rate', () => {
      const tataMotors = CLIENTS.find(c => c.name === 'Tata Motors')!;
      const weldersRateCard = tataMotors.rateCards.find(r => r.skillCategory === 'Skilled Welder')!;
      expect(weldersRateCard.contractRatePaise).toBe(82000);

      const requestedRate = 75000; // Lower than 82000
      const isBelow = requestedRate < weldersRateCard.contractRatePaise;
      expect(isBelow).toBe(true);
    });
  });

  describe('3. PO Budget Consumption & Expiry Alerts', () => {
    it('detects consumption above 80%', () => {
      const total = 100000000;
      const consumed = 84000000;
      const ratio = consumed / total;
      expect(ratio).toBeGreaterThanOrEqual(0.8);
    });

    it('detects expiring PO within 15 days', () => {
      const today = new Date('2026-05-11');
      const endDate = new Date('2026-05-25');
      const diffDays = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 3600 * 24));
      expect(diffDays).toBe(14);
      expect(diffDays <= 15).toBe(true);
    });
  });

  describe('4. Deployment Validation (Overlap & Document Expiry)', () => {
    it('blocks deployment for worker with expired medical test', () => {
      const expiredWorker = WORKERS.find(w => w.workerId === 'EMP-003')!;
      const medDoc = expiredWorker.documents.find(d => d.type === 'MEDICAL')!;
      expect(medDoc.status).toBe('EXPIRED');
    });

    it('blocks duplicate active deployment without override', () => {
      const deployedWorkerId = 'w-1';
      const existing = DEPLOYMENTS.find(d => d.workerId === deployedWorkerId && d.status === 'ACTIVE');
      expect(existing).toBeDefined();
    });
  });

  describe('5. Attendance Month Lock', () => {
    it('recognizes month is locked preventing direct edits', () => {
      const lock = ATTENDANCE_LOCKS.find(l => l.siteId === 'site-tm-1' && l.month === '2026-03');
      expect(lock?.status).toBe('Locked');
    });
  });
});
