import { PrismaClient } from '@prisma/client';

const dbUrl = process.env.DATABASE_URL || '';
const match = dbUrl.match(/\/([^/?]+)(?:\?|$)/);
const dbName = match ? match[1] : '';

if (process.env.NODE_ENV === 'test') {
  if (!dbName.endsWith('_test')) {
    throw new Error(
      `[SECURITY GUARD] Test runner execution REFUSED: DATABASE_URL points to database "${dbName}", which does not end in "_test". Tests are strictly forbidden from touching development or production databases.`
    );
  }
}

export const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'test' ? [] : ['warn', 'error'],
});

export default prisma;
