import prisma from '../prisma';

export type CompanyHoliday = {
  date: string;
  name: string;
  type: 'NATIONAL' | 'WEEKLY_OFF';
  source: 'SYSTEM' | 'OWNER_CONFIRMED';
};

const CALENDAR_KEY_PREFIX = 'attendance-national-holidays-';

const toDateKey = (value: Date | string) => {
  if (typeof value === 'string') return value.slice(0, 10);
  return value.toISOString().slice(0, 10);
};

export const getDefaultNationalHolidays = (year: number): CompanyHoliday[] => [
  { date: `${year}-01-26`, name: 'Republic Day', type: 'NATIONAL', source: 'SYSTEM' },
  { date: `${year}-08-15`, name: 'Independence Day', type: 'NATIONAL', source: 'SYSTEM' },
  { date: `${year}-10-02`, name: 'Gandhi Jayanti', type: 'NATIONAL', source: 'SYSTEM' },
];

export async function getNationalHolidayCalendar(year: number): Promise<CompanyHoliday[]> {
  const defaults = getDefaultNationalHolidays(year);
  const setting = await prisma.systemSetting.findUnique({ where: { key: `${CALENDAR_KEY_PREFIX}${year}` } });
  if (!setting) return defaults;

  try {
    const configured = JSON.parse(setting.value);
    const additions = Array.isArray(configured?.holidays) ? configured.holidays : [];
    const byDate = new Map(defaults.map(holiday => [holiday.date, holiday]));
    additions.forEach((holiday: any) => {
      if (
        typeof holiday?.date === 'string'
        && holiday.date.startsWith(`${year}-`)
        && typeof holiday?.name === 'string'
        && holiday.name.trim()
      ) {
        byDate.set(holiday.date.slice(0, 10), {
          date: holiday.date.slice(0, 10),
          name: holiday.name.trim(),
          type: 'NATIONAL',
          source: 'OWNER_CONFIRMED',
        });
      }
    });
    return Array.from(byDate.values()).sort((left, right) => left.date.localeCompare(right.date));
  } catch {
    return defaults;
  }
}

export async function getCompanyHoliday(date: Date | string): Promise<CompanyHoliday | null> {
  const dateKey = toDateKey(date);
  const year = Number(dateKey.slice(0, 4));
  if (!Number.isInteger(year)) return null;
  const holidays = await getNationalHolidayCalendar(year);
  const nationalHoliday = holidays.find(holiday => holiday.date === dateKey);
  if (nationalHoliday) return nationalHoliday;
  const dayOfWeek = new Date(`${dateKey}T00:00:00.000Z`).getUTCDay();
  return dayOfWeek === 0
    ? { date: dateKey, name: 'Weekly Sunday Holiday', type: 'WEEKLY_OFF', source: 'SYSTEM' }
    : null;
}

export async function addConfirmedNationalHoliday(date: string, name: string) {
  const dateKey = toDateKey(date);
  const year = Number(dateKey.slice(0, 4));
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey) || !Number.isInteger(year)) {
    throw new Error('Use a valid holiday date in YYYY-MM-DD format.');
  }
  const settingKey = `${CALENDAR_KEY_PREFIX}${year}`;
  const existing = await prisma.systemSetting.findUnique({ where: { key: settingKey } });
  let holidays: { date: string; name: string }[] = [];
  try {
    const parsed = existing ? JSON.parse(existing.value) : {};
    holidays = Array.isArray(parsed?.holidays) ? parsed.holidays : [];
  } catch {}
  const nextHoliday = { date: dateKey, name: name.trim() };
  const withoutDuplicate = holidays.filter(holiday => holiday?.date !== dateKey);
  const value = JSON.stringify({ policy: 'NATIONAL_ONLY', holidays: [...withoutDuplicate, nextHoliday] });
  await prisma.systemSetting.upsert({
    where: { key: settingKey },
    update: { value, effectiveFrom: new Date(`${year}-01-01T00:00:00.000Z`) },
    create: { key: settingKey, value, effectiveFrom: new Date(`${year}-01-01T00:00:00.000Z`) },
  });
  return { ...nextHoliday, type: 'NATIONAL' as const, source: 'OWNER_CONFIRMED' as const };
}

export async function getWorkingLeaveDates(startDate: Date | string, endDate: Date | string) {
  const start = toDateKey(startDate);
  const end = toDateKey(endDate);
  if (start > end) throw new Error('Leave end date cannot be before the start date.');
  const dates: string[] = [];
  const cursor = new Date(`${start}T00:00:00.000Z`);
  const finalDate = new Date(`${end}T00:00:00.000Z`);
  while (cursor <= finalDate) {
    const dateKey = toDateKey(cursor);
    if (!(await getCompanyHoliday(dateKey))) dates.push(dateKey);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates;
}
