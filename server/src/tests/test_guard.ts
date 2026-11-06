const dbUrl = process.env.DATABASE_URL || '';
const match = dbUrl.match(/\/([^/?]+)(?:\?|$)/);
const dbName = match ? match[1] : '';

if (!dbName.endsWith('_test')) {
  console.error(`\n========================================================================`);
  console.error(`[SECURITY GUARD FATAL] Tests must run against an isolated test database!`);
  console.error(`DATABASE_URL: ${dbUrl}`);
  console.error(`Extracted DB Name: "${dbName}"`);
  console.error(`Refusing to run tests because database name does not end with "_test".`);
  console.error(`========================================================================\n`);
  throw new Error(`SECURITY GUARD: Refusing to run tests against non-test database: "${dbName}". Target database name MUST end with "_test".`);
}
