import { PrismaClient, Role } from '@prisma/client';

const targetDb = process.argv[2] || 'sonali_clean_prod_test';
const prisma = new PrismaClient({
  datasources: {
    db: {
      url: `postgresql://postgres@127.0.0.1:5433/${targetDb}?schema=public`
    }
  }
});

async function main() {
  console.log(`[Init Prod DB] Seeding initial clean production defaults in ${targetDb}...`);

  // Settings
  const settings = [
    { key: 'COMPANY_NAME', value: JSON.stringify('Sonali Enterprises') },
    { key: 'COMPANY_LEGAL_NAME', value: JSON.stringify('Pratik Ravindra Salvi') },
    { key: 'COMPANY_GSTIN', value: JSON.stringify('27GFYPS8107D1ZR') },
    { key: 'COMPANY_PAN', value: JSON.stringify('GFYPS8107D') },
    { key: 'COMPANY_ADDRESS', value: JSON.stringify('Gat No. 1323, Yashwant Colony, Morewasti, Sane Chowk, Near Sai Mandir, Chikhali, Pune, Maharashtra - 411062') },
    { key: 'IS_PRODUCTION', value: JSON.stringify(true) },
    { key: 'IS_DEMO_MODE', value: JSON.stringify(false) },
    { key: 'MAINTENANCE_MODE', value: JSON.stringify(false) },
  ];
  for (const s of settings) {
    await prisma.systemSetting.create({ data: s });
  }

  // Number Series
  const series = [
    { prefix: 'INV', financialYear: '2026-27', currentSeq: 0 },
    { prefix: 'PO', financialYear: '2026-27', currentSeq: 0 },
    { prefix: 'QT', financialYear: '2026-27', currentSeq: 0 },
    { prefix: 'EMP', financialYear: '2026-27', currentSeq: 0 },
    { prefix: 'ADV', financialYear: '2026-27', currentSeq: 0 },
  ];
  for (const ns of series) {
    await prisma.numberSeries.create({ data: ns });
  }

  // 1 Owner Account
  await prisma.user.create({
    data: {
      email: 'owner@sonalienterprises.com',
      passwordHash: '$2a$10$abcdefghijklmnopqrstuvwxyz123456',
      name: 'Sonali Patil',
      role: Role.OWNER,
    }
  });

  // Default unconfirmed rules
  const rules = [
    { ruleKey: 'PF_WAGE_CEILING', category: 'STATUTORY_CA', title: 'PF Wage Ceiling', description: 'Cap 15000', currentValue: '15000', requiredRole: 'CA' },
    { ruleKey: 'ESIC_WAGE_CEILING', category: 'STATUTORY_CA', title: 'ESIC Ceiling', description: 'Cap 21000', currentValue: '21000', requiredRole: 'CA' },
    { ruleKey: 'STATUTORY_BONUS', category: 'STATUTORY_CA', title: 'Statutory Bonus', description: '8.33%', currentValue: '8.33%', requiredRole: 'CA' },
    { ruleKey: 'MAHARASHTRA_PT_SLABS', category: 'STATUTORY_CA', title: 'PT Slabs', description: 'Maharashtra', currentValue: '200', requiredRole: 'CA' },
    { ruleKey: 'GRATUITY_ACCRUAL', category: 'STATUTORY_CA', title: 'Gratuity', description: '4.81%', currentValue: '4.81%', requiredRole: 'CA' },
    { ruleKey: 'OVERTIME_MULTIPLIER', category: 'COMPANY_POLICY_OWNER', title: 'OT Multiplier', description: '2.0x', currentValue: '2.0x', requiredRole: 'OWNER' },
    { ruleKey: 'TDS_194C_RATE', category: 'STATUTORY_CA', title: 'TDS 194C', description: '2.0%', currentValue: '2.0%', requiredRole: 'CA' },
  ];
  for (const r of rules) {
    await prisma.ruleConfirmation.create({ data: r });
  }

  console.log('[Init Prod DB] Successfully initialized clean production settings, rules, and owner.');
}

main()
  .catch(e => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
