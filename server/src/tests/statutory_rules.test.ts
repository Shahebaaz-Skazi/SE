import { StatutoryService } from '../modules/statutoryService';

describe('Statutory Rule Engine & Ceilings (Hardening Phase D)', () => {
  const unconfirmedConfig = {
    id: 'test-config-1',
    effectiveFrom: new Date('2026-01-01'),
    effectiveTo: null,
    status: 'UNCONFIRMED_PENDING_CA',
    pfEmployerPercent: 12.0,
    pfEmployeePercent: 12.0,
    pfWageCeilingPaise: 1500000, // ₹15,000 / month
    pfAdminPercent: 0.5,
    pfEdliPercent: 0.5,
    esiEmployerPercent: 3.25,
    esiEmployeePercent: 0.75,
    esiWageCeilingPaise: 2100000, // ₹21,000 / month
    bonusEmployerPercent: 8.33,
    bonusWageCeilingPaise: 700000, // ₹7,000 / month
    gratuityPercent: 4.81,
    notes: 'Test configuration pending CA confirmation',
  };

  test('Worker BELOW both PF and ESI ceilings (₹13,000/mo - e.g. Unskilled ₹500/day * 26)', () => {
    const grossPaise = 1300000; // ₹13,000.00
    const res = StatutoryService.calculateMonthlyStatutory(grossPaise, unconfirmedConfig);

    // 1. PF: 100% of wage is eligible (< 15,000)
    expect(res.pfWageEligiblePaise).toBe(1300000);
    expect(res.pfEmployeePaise).toBe(Math.round(1300000 * 0.12)); // ₹1,560.00
    expect(res.pfEmployerPaise).toBe(Math.round(1300000 * 0.12)); // ₹1,560.00
    expect(res.pfAdminEdliPaise).toBe(Math.round(1300000 * 0.01)); // ₹130.00

    // 2. ESI: eligible (< 21,000)
    expect(res.esiExempt).toBe(false);
    expect(res.esiEmployeePaise).toBe(Math.round(1300000 * 0.0075)); // ₹97.5 -> ₹98
    expect(res.esiEmployerPaise).toBe(Math.round(1300000 * 0.0325)); // ₹422.5 -> ₹423

    // 3. Bonus: capped at ₹7,000
    expect(res.bonusWageEligiblePaise).toBe(700000);
    expect(res.bonusProvisionPaise).toBe(Math.round(700000 * 0.0833)); // ₹583.1 -> ₹583

    // 4. Status & Disclaimer
    expect(res.rulesStatus).toBe('UNCONFIRMED_PENDING_CA');
    expect(res.isConfirmed).toBe(false);
    expect(res.disclaimer).toContain('unconfirmed rules');

    // 5. Total CTC must exceed gross
    expect(res.employerCostPaise).toBeGreaterThan(grossPaise);
  });

  test('Worker BETWEEN PF ceiling and ESI ceiling (₹19,500/mo - e.g. Semi-skilled ₹750/day * 26)', () => {
    const grossPaise = 1950000; // ₹19,500.00
    const res = StatutoryService.calculateMonthlyStatutory(grossPaise, unconfirmedConfig);

    // 1. PF: CAPPED at ₹15,000 (1,500,000 paise)
    expect(res.pfWageEligiblePaise).toBe(1500000);
    expect(res.pfEmployeePaise).toBe(180000); // Exactly ₹1,800.00 max cap
    expect(res.pfEmployerPaise).toBe(180000); // Exactly ₹1,800.00 max cap
    expect(res.pfAdminEdliPaise).toBe(15000);  // ₹150.00

    // 2. ESI: Gross <= ₹21,000, so NOT exempt
    expect(res.esiExempt).toBe(false);
    expect(res.esiEmployeePaise).toBe(Math.round(1950000 * 0.0075)); // ₹146.25 -> ₹146
    expect(res.esiEmployerPaise).toBe(Math.round(1950000 * 0.0325)); // ₹633.75 -> ₹634

    // 3. Bonus: Capped at ₹7,000
    expect(res.bonusWageEligiblePaise).toBe(700000);
    expect(res.bonusProvisionPaise).toBe(Math.round(700000 * 0.0833));
  });

  test('Worker ABOVE ESI ceiling (₹31,200/mo - e.g. Highly-skilled ₹1,200/day * 26)', () => {
    const grossPaise = 3120000; // ₹31,200.00
    const res = StatutoryService.calculateMonthlyStatutory(grossPaise, unconfirmedConfig);

    // 1. PF: CAPPED at ₹15,000
    expect(res.pfWageEligiblePaise).toBe(1500000);
    expect(res.pfEmployeePaise).toBe(180000); // ₹1,800.00
    expect(res.pfEmployerPaise).toBe(180000); // ₹1,800.00

    // 2. ESI: Gross > ₹21,000, so worker is EXEMPT
    expect(res.esiExempt).toBe(true);
    expect(res.esiEmployeePaise).toBe(0);
    expect(res.esiEmployerPaise).toBe(0);

    // 3. Bonus: Capped at ₹7,000
    expect(res.bonusWageEligiblePaise).toBe(700000);
    expect(res.bonusProvisionPaise).toBe(Math.round(700000 * 0.0833));
  });

  test('Daily CTC calculation for rate cards (Margin Guard)', () => {
    const dailyWagePaise = 75000; // ₹750/day
    const dailyCalc = StatutoryService.calculateDailyRateCtc(dailyWagePaise, unconfirmedConfig);

    expect(dailyCalc.dailyWagePaise).toBe(75000);
    expect(dailyCalc.dailyEmployerCostPaise).toBeGreaterThan(75000);
    // Multiplier is dynamically derived, not hardcoded 1.2358
    expect(dailyCalc.effectiveMultiplier).toBeGreaterThan(1.1);
    expect(dailyCalc.effectiveMultiplier).toBeLessThan(1.3);
    expect(dailyCalc.rulesStatus).toBe('UNCONFIRMED_PENDING_CA');
  });

  test('Confirmed CA rules status update', () => {
    const confirmedConfig = {
      ...unconfirmedConfig,
      status: 'CONFIRMED_BY_CA',
      confirmedByCaName: 'R. K. Sharma & Associates',
      confirmedAt: new Date(),
    };

    const res = StatutoryService.calculateMonthlyStatutory(1500000, confirmedConfig);
    expect(res.rulesStatus).toBe('CONFIRMED_BY_CA');
    expect(res.isConfirmed).toBe(true);
    expect(res.disclaimer).toContain('confirmed by Chartered Accountant');
  });
});
