import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
const psqlPath = '& "C:\\Program Files\\PostgreSQL\\18\\bin\\psql.exe"';

async function unlockUser(email) {
  if (!email) {
    console.error('Usage: node scripts/unlock_user.mjs <user_email>');
    process.exit(1);
  }

  const cleanEmail = email.toLowerCase().trim();
  console.log(`[Admin Unlock Tool] Unlocking user account: ${cleanEmail}...`);

  // Direct database unlock
  const sql = `UPDATE "User" SET "failedLoginAttempts" = 0, "lockedUntil" = NULL WHERE LOWER(email) = '${cleanEmail}';`;
  try {
    const { stdout } = await execAsync(
      `${psqlPath} -U postgres -p 5433 -d sonali_erp -c "${sql}"`,
      { shell: 'powershell.exe' }
    );
    console.log(stdout);
    console.log(`[Admin Unlock Tool] Successfully cleared account lock and reset failed attempts for ${cleanEmail}.`);
  } catch (err) {
    console.error('[Admin Unlock Tool] Failed to unlock user in database:', err.message);
    process.exit(1);
  }
}

const targetEmail = process.argv[2];
unlockUser(targetEmail);
