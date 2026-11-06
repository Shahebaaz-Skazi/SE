import { Role } from '@prisma/client';

// Simple mock for testing permission logic independently
const checkRole = (userRole: Role, allowedRoles: Role[]) => allowedRoles.includes(userRole);

describe('Permissions Logic', () => {
  it('Owner should access owner-only routes', () => {
    expect(checkRole(Role.OWNER, [Role.OWNER])).toBe(true);
  });
  
  it('Accountant should not access owner-only routes', () => {
    expect(checkRole(Role.ACCOUNTANT, [Role.OWNER])).toBe(false);
  });
  
  it('HR should access HR or Owner routes', () => {
    expect(checkRole(Role.HR, [Role.OWNER, Role.HR])).toBe(true);
  });
});

// Mocking Prisma for Number Series Test
const mockPrisma = {
  $transaction: jest.fn(),
  numberSeries: {
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  }
};

const generateNumberSeries = async (prefix: string, financialYear: string): Promise<string> => {
  return await mockPrisma.$transaction(async (tx: any) => {
    const series = await tx.numberSeries.findUnique({
      where: { prefix_financialYear: { prefix, financialYear } }
    });
    
    if (!series) {
      await tx.numberSeries.create({
        data: { prefix, financialYear, currentSeq: 1 }
      });
      return `${prefix}/${financialYear}/0001`;
    }

    const updated = await tx.numberSeries.update({
      where: { id: series.id },
      data: { currentSeq: { increment: 1 } }
    });

    return `${prefix}/${financialYear}/${String(updated.currentSeq).padStart(4, '0')}`;
  });
};

describe('Number Series Generation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should generate 0001 for a new series', async () => {
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(mockPrisma));
    mockPrisma.numberSeries.findUnique.mockResolvedValue(null);
    mockPrisma.numberSeries.create.mockResolvedValue({ currentSeq: 1 });

    const result = await generateNumberSeries('INV', '2026-27');
    expect(result).toBe('INV/2026-27/0001');
    expect(mockPrisma.numberSeries.create).toHaveBeenCalled();
  });

  it('should increment sequence for an existing series', async () => {
    mockPrisma.$transaction.mockImplementation(async (cb) => cb(mockPrisma));
    mockPrisma.numberSeries.findUnique.mockResolvedValue({ id: '123', currentSeq: 1 });
    mockPrisma.numberSeries.update.mockResolvedValue({ currentSeq: 2 });

    const result = await generateNumberSeries('INV', '2026-27');
    expect(result).toBe('INV/2026-27/0002');
    expect(mockPrisma.numberSeries.update).toHaveBeenCalled();
  });
});
