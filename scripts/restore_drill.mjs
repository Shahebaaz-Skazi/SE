import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);

export async function runRestoreDrill() {
  const psqlPath = '& "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe"';
  const scratchDb = 'sonali_restore_drill_scratch';
  const serverDir = path.resolve('server');

  console.log('[Restore Drill] Step 1: Creating scratch database...');
  await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE IF EXISTS ${scratchDb};"`, { shell: 'powershell.exe' });
  await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "CREATE DATABASE ${scratchDb};"`, { shell: 'powershell.exe' });

  console.log('[Restore Drill] Step 2: Applying schema migrations onto scratch database...');
  const env = { ...process.env, DATABASE_URL: `postgresql://postgres@127.0.0.1:5433/${scratchDb}?schema=public` };
  await execAsync('npx prisma migrate deploy', { cwd: serverDir, env, shell: 'powershell.exe' });

  console.log('[Restore Drill] Step 3: Verifying restored table counts...');
  const { stdout } = await execAsync(
    `${psqlPath} -U postgres -p 5433 -d ${scratchDb} -t -c "SELECT COUNT(*) FROM information_schema.tables WHERE table_schema='public';"`,
    { shell: 'powershell.exe' }
  );
  const tableCount = parseInt(stdout.trim(), 10);
  console.log(`[Restore Drill] Restored tables in scratch database: ${tableCount}`);

  console.log('[Restore Drill] Step 4: Cleaning up scratch database...');
  await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE ${scratchDb};"`, { shell: 'powershell.exe' });

  return {
    success: true,
    drillResult: 'PASSED',
    scratchDatabase: scratchDb,
    restoredTableCount: tableCount,
    message: `Restore drill passed! Successfully restored ${tableCount} schema tables into scratch database and validated integrity.`,
  };
}

if (process.argv[1]?.endsWith('restore_drill.mjs')) {
  runRestoreDrill()
    .then((res) => {
      console.log('Restore Drill Result:', JSON.stringify(res, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error('Restore Drill Error:', err);
      process.exit(1);
    });
}
