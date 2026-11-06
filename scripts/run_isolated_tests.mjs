import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);
const psqlPath = '"C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe"';
const commandShell = process.env.ComSpec || (process.platform === 'win32' ? 'cmd.exe' : '/bin/sh');

export async function runIsolatedTests(testFilter = '') {
  const testDbName = 'sonali_test';
  const testDatabaseUrl = `postgresql://postgres@127.0.0.1:5433/${testDbName}?schema=public`;
  const serverDir = path.resolve('server');

  console.log('========================================================================');
  console.log(`[TEST ISOLATION RUNNER] Setting up isolated test database: ${testDbName}`);
  console.log('========================================================================\n');

  try {
    // 1. Create fresh isolated test database
    console.log(`[Step 1/4] Dropping & recreating ${testDbName}...`);
    await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE IF EXISTS ${testDbName};"`, { shell: commandShell });
    await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "CREATE DATABASE ${testDbName};"`, { shell: commandShell });

    // 2. Deploy all Prisma migrations onto sonali_test
    console.log(`[Step 2/4] Deploying Prisma schema migrations onto ${testDbName}...`);
    const env = {
      ...process.env,
      DATABASE_URL: testDatabaseUrl,
      NODE_ENV: 'test',
    };
    await execAsync('npx prisma migrate deploy', { cwd: serverDir, env, shell: commandShell });

    // 3. Run Jest tests strictly with DATABASE_URL=sonali_test
    console.log(`[Step 3/4] Running tests with DATABASE_URL pointing strictly to ${testDbName}...`);
    const jestCmd = testFilter ? `npx jest ${testFilter}` : 'npx jest src/tests/pilot_readiness.test.ts';
    const { stdout, stderr } = await execAsync(jestCmd, { cwd: serverDir, env, shell: commandShell });
    console.log(stdout);
    if (stderr) console.error(stderr);

    console.log('\n========================================================================');
    console.log('[TEST ISOLATION RUNNER] Tests completed successfully in isolated database.');
    console.log('========================================================================\n');

    return { success: true };
  } catch (err) {
    console.error('[TEST ISOLATION RUNNER] Test execution failed:', err.stdout || err.message);
    if (err.stderr) console.error(err.stderr);
    throw err;
  } finally {
    // 4. Drop test database to guarantee zero residue
    console.log(`[Step 4/4] Cleaning up & dropping isolated test database ${testDbName}...`);
    try {
      await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE IF EXISTS ${testDbName};"`, { shell: commandShell });
      console.log(`[Step 4/4] Successfully dropped ${testDbName}. Development DB untouched.`);
    } catch (cleanupErr) {
      console.warn('Warning: Could not drop test database immediately:', cleanupErr.message);
    }
  }
}

if (process.argv[1]?.endsWith('run_isolated_tests.mjs')) {
  const filter = process.argv[2] || '';
  runIsolatedTests(filter)
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}
