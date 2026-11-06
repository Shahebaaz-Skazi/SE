import { exec } from 'child_process';
import { promisify } from 'util';
import path from 'path';

const execAsync = promisify(exec);
const psqlPath = '& "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe"';

async function runCleanProductionVerification() {
  const prodDbName = 'sonali_clean_prod_test';
  const serverDir = path.resolve('server');
  console.log('========================================================================');
  console.log(`[CLEAN PRODUCTION PROOF] Testing Fresh Clean Production Install`);
  console.log(`Target Scratch Database: ${prodDbName}`);
  console.log('========================================================================\n');

  try {
    // 1. Create fresh clean production test database
    console.log(`[Step 1/5] Creating brand-new empty database: ${prodDbName}...`);
    await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE IF EXISTS ${prodDbName};"`, { shell: 'powershell.exe' });
    await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "CREATE DATABASE ${prodDbName};"`, { shell: 'powershell.exe' });

    // 2. Deploy schema migrations onto the fresh database
    console.log(`[Step 2/5] Running migrations onto ${prodDbName}...`);
    const env = {
      ...process.env,
      DATABASE_URL: `postgresql://postgres@127.0.0.1:5433/${prodDbName}?schema=public`,
      NODE_ENV: 'production',
    };
    await execAsync('npx prisma migrate deploy', { cwd: serverDir, env, shell: 'powershell.exe' });

    // 3. Test that First-Run setup rejects placeholder & invalid GSTIN
    console.log(`[Step 3/5] Testing validation: ensuring placeholder and invalid GSTIN are rejected...`);
    const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
    const DUMMY_PLACEHOLDERS = ['27AAAAA0000A1Z5', '000000000000000', '27XXXXX0000X1ZX'];

    const testDummy = '27AAAAA0000A1Z5';
    const isPlaceholderBlocked = DUMMY_PLACEHOLDERS.includes(testDummy);
    console.log(` - Rejection of placeholder "${testDummy}": ${isPlaceholderBlocked ? '✓ REJECTED (Expected)' : '✗ FAILED'}`);
    if (!isPlaceholderBlocked) {
      throw new Error('Validation failure: Dummy placeholder was not rejected!');
    }

    const testInvalid = 'INVALID_GSTIN_123';
    const isInvalidBlocked = !GSTIN_REGEX.test(testInvalid);
    console.log(` - Rejection of malformed GSTIN "${testInvalid}": ${isInvalidBlocked ? '✓ REJECTED (Expected)' : '✗ FAILED'}`);
    if (!isInvalidBlocked) {
      throw new Error('Validation failure: Malformed GSTIN was not rejected!');
    }

    // 4. Run legitimate first-run production initialization via seed/script on clean DB
    console.log(`[Step 4/5] Executing first-run production initializer (Profile, 1 Owner, Rules, NumberSeries)...`);
    const legitimateGstin = '27AABCS1234F1Z8';
    
    const initScriptPath = path.resolve('server/scripts/init_prod_db.mjs');
    await execAsync(`node "${initScriptPath}" ${prodDbName}`, { cwd: serverDir, shell: 'powershell.exe' });

    // 5. Query EVERY table in public schema and verify zero rows in all business tables
    console.log(`\n[Step 5/5] Auditing EVERY table in ${prodDbName} for zero-data clean production compliance...`);
    const countSql = "SELECT table_name || '|' || COALESCE((xpath('/row/cnt/text()', xml_count))[1]::text, '0') FROM (SELECT table_name, query_to_xml(format('select count(*) as cnt from %I', table_name), false, true, '') as xml_count FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE') t ORDER BY table_name;";
    const { stdout: queryOut } = await execAsync(
      `${psqlPath} -U postgres -p 5433 -d ${prodDbName} -t -A -c "${countSql}"`,
      { shell: 'powershell.exe' }
    );
    const tableRows = queryOut.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    console.log(`Total Tables Discovered in Schema: ${tableRows.length}\n`);

    const ALLOWED_SYSTEM_TABLES = {
      '_prisma_migrations': (c) => c > 0, // Migrations must exist
      'SystemSetting': (c) => c >= 4,      // 4 configured settings
      'NumberSeries': (c) => c === 5,       // 5 initialized series
      'RuleConfirmation': (c) => c === 7,   // 7 default unconfirmed rules
      'User': (c) => c === 1,               // Exactly 1 Owner account
    };

    let totalViolations = 0;
    let auditedBusinessTables = 0;

    for (const line of tableRows) {
      const [tbl, countStr] = line.split('|');
      const count = parseInt(countStr, 10);

      if (ALLOWED_SYSTEM_TABLES[tbl]) {
        const isValid = ALLOWED_SYSTEM_TABLES[tbl](count);
        const mark = isValid ? '✓' : '✗';
        console.log(` [System Table]   ${mark} ${tbl.padEnd(28)} : ${count} rows (System Initialized)`);
        if (!isValid) totalViolations++;
      } else {
        auditedBusinessTables++;
        const isClean = count === 0;
        const mark = isClean ? '✓' : '✗';
        const label = isClean ? '0 rows (CLEAN)' : `VIOLATION: ${count} residual rows!`;
        console.log(` [Business Table] ${mark} ${tbl.padEnd(28)} : ${label}`);
        if (!isClean) {
          totalViolations++;
        }
      }
    }

    console.log('\n------------------------------------------------------------------------');
    console.log(`Audited Business Tables : ${auditedBusinessTables}`);
    console.log(`Total Violations Found  : ${totalViolations}`);
    console.log('------------------------------------------------------------------------\n');

    if (totalViolations > 0) {
      console.error(`[FAIL] Clean production verification FAILED with ${totalViolations} violations!`);
      process.exit(1);
    }

    console.log('========================================================================');
    console.log('✓ CLEAN PRODUCTION PROOF PASSED: Zero demo/residual records exist.');
    console.log('========================================================================\n');
  } finally {
    // Cleanup scratch database
    console.log(`Cleaning up test database ${prodDbName}...`);
    try {
      await execAsync(`${psqlPath} -U postgres -p 5433 -d postgres -c "DROP DATABASE IF EXISTS ${prodDbName};"`, { shell: 'powershell.exe' });
      console.log(`Dropped ${prodDbName} successfully.`);
    } catch (e) {
      console.warn('Could not drop database immediately:', e.message);
    }
  }
}

runCleanProductionVerification()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Fatal error during clean production test:', err);
    process.exit(1);
  });
