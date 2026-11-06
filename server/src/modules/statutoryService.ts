import prisma from '../prisma';

export interface StatutoryCalculationResult {
  grossPayPaise: number;
  pfWageEligiblePaise: number;
  pfEmployeePaise: number;
  pfEmployerPaise: number;
  pfAdminEdliPaise: number;
  esiExempt: boolean;
  esiEmployeePaise: number;
  esiEmployerPaise: number;
  bonusWageEligiblePaise: number;
  bonusProvisionPaise: number;
  gratuityProvisionPaise: number;
  totalEmployeeDeductionsPaise: number;
  totalEmployerStatutoryPaise: number;
  employerCostPaise: number; // Gross + Employer Statutory
  rulesStatus: string;
  isConfirmed: boolean;
  disclaimer: string;
}

export class StatutoryService {
  /**
   * Fetch active effective-dated statutory rule configuration.
   * Auto-seeds default unconfirmed settings if not present.
   */
  static async getActiveConfig(targetDate: Date = new Date()) {
    let config = await prisma.statutoryRuleConfig.findFirst({
      where: {
        effectiveFrom: { lte: targetDate },
        OR: [
          { effectiveTo: null },
          { effectiveTo: { gte: targetDate } },
        ],
      },
      orderBy: { effectiveFrom: 'desc' },
    });

    if (!config) {
      config = await prisma.statutoryRuleConfig.create({
        data: {
          effectiveFrom: new Date('2026-01-01'),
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
          notes: 'Standard statutory provisions per EPF & MP Act 1952, ESI Act 1948, Payment of Bonus Act 1965 pending formal CA confirmation.',
        },
      });
    }

    return config;
  }

  /**
   * Calculate statutory employee deductions and employer costs for a given monthly gross wage.
   * Accurately enforces statutory wage ceilings per worker.
   */
  static calculateMonthlyStatutory(grossPayPaise: number, config: any): StatutoryCalculationResult {
    // 1. PF (EPF & MP Act 1952)
    // Eligible wage capped at ₹15,000 / month (1,500,000 paise)
    const pfCeiling = config.pfWageCeilingPaise || 1500000;
    const pfWageEligiblePaise = Math.min(grossPayPaise, pfCeiling);
    const pfEmployeePaise = Math.round(pfWageEligiblePaise * (config.pfEmployeePercent / 100));
    const pfEmployerPaise = Math.round(pfWageEligiblePaise * (config.pfEmployerPercent / 100));
    const adminEdliRate = (config.pfAdminPercent || 0.5) + (config.pfEdliPercent || 0.5);
    const pfAdminEdliPaise = Math.round(pfWageEligiblePaise * (adminEdliRate / 100));

    // 2. ESI (ESI Act 1948)
    // Wage ceiling is ₹21,000 / month (2,100,000 paise).
    // If monthly gross > ceiling, worker is completely EXEMPT from ESI.
    const esiCeiling = config.esiWageCeilingPaise || 2100000;
    const esiExempt = grossPayPaise > esiCeiling;
    const esiEmployeePaise = esiExempt ? 0 : Math.round(grossPayPaise * (config.esiEmployeePercent / 100));
    const esiEmployerPaise = esiExempt ? 0 : Math.round(grossPayPaise * (config.esiEmployerPercent / 100));

    // 3. Statutory Bonus (Payment of Bonus Act 1965)
    // Minimum 8.33% capped at ₹7,000 / month or min wage (700,000 paise)
    const bonusCeiling = config.bonusWageCeilingPaise || 700000;
    const bonusWageEligiblePaise = Math.min(grossPayPaise, bonusCeiling);
    const bonusProvisionPaise = Math.round(bonusWageEligiblePaise * (config.bonusEmployerPercent / 100));

    // 4. Gratuity provision (4.81% equivalent to 15 days per year on 26-day basis)
    const gratuityPercent = config.gratuityPercent || 4.81;
    const gratuityProvisionPaise = Math.round(grossPayPaise * (gratuityPercent / 100));

    // Totals
    const totalEmployeeDeductionsPaise = pfEmployeePaise + esiEmployeePaise;
    const totalEmployerStatutoryPaise = pfEmployerPaise + pfAdminEdliPaise + esiEmployerPaise + bonusProvisionPaise + gratuityProvisionPaise;
    const employerCostPaise = grossPayPaise + totalEmployerStatutoryPaise;

    const isConfirmed = config.status === 'CONFIRMED_BY_CA';
    const disclaimer = isConfirmed
      ? 'Statutory rules confirmed by Chartered Accountant'
      : 'Based on unconfirmed rules pending CA confirmation';

    return {
      grossPayPaise,
      pfWageEligiblePaise,
      pfEmployeePaise,
      pfEmployerPaise,
      pfAdminEdliPaise,
      esiExempt,
      esiEmployeePaise,
      esiEmployerPaise,
      bonusWageEligiblePaise,
      bonusProvisionPaise,
      gratuityProvisionPaise,
      totalEmployeeDeductionsPaise,
      totalEmployerStatutoryPaise,
      employerCostPaise,
      rulesStatus: config.status,
      isConfirmed,
      disclaimer,
    };
  }

  /**
   * Calculate daily employer CTC for contract rate cards & Margin Guard.
   * Converts daily wage to 26-day standard monthly basis, evaluates ceilings, and derives daily CTC.
   */
  static calculateDailyRateCtc(dailyWagePaise: number, config: any) {
    const monthlyGrossPaise = dailyWagePaise * 26;
    const monthlyCalc = this.calculateMonthlyStatutory(monthlyGrossPaise, config);
    const dailyEmployerCostPaise = Math.round(monthlyCalc.employerCostPaise / 26);
    const effectiveMultiplier = Number((dailyEmployerCostPaise / dailyWagePaise).toFixed(4));

    return {
      dailyWagePaise,
      dailyEmployerCostPaise,
      effectiveMultiplier,
      rulesStatus: config.status,
      isConfirmed: config.status === 'CONFIRMED_BY_CA',
      disclaimer: config.status === 'CONFIRMED_BY_CA'
        ? 'Statutory rates confirmed by CA'
        : 'Based on unconfirmed rules pending CA confirmation',
      statutoryBreakdownMonthly: monthlyCalc,
    };
  }
}
