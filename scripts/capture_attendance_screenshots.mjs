import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const outDir = path.resolve(__dirname, '..', 'docs', 'screenshots', 'ui-2', 'attendance');

if (!fs.existsSync(outDir)) {
  fs.mkdirSync(outDir, { recursive: true });
}

const TABS = [
  { id: 'attendance', name: 'attendance-roster', path: '/attendance' },
  { id: 'mobile', name: 'mobile-supervisor', path: '/supervisor-attendance' },
  { id: 'absent-desk', name: 'absent-desk', path: '/absent-desk' },
  { id: 'overtime', name: 'overtime-shifts', path: '/overtime-roster' },
  { id: 'leaves', name: 'leave-requests', path: '/leave-management' },
  { id: 'gatepass', name: 'gate-pass-safety', path: '/gate-pass-training' },
];

async function capture() {
  console.log('🚀 Launching Chrome for Attendance Hub Screenshots...');
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });

  // Log in as Owner once
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();

  console.log('🔑 Logging in as owner@gmail.com...');
  await page.goto('http://localhost:5000/login');
  await page.waitForLoadState('networkidle');

  // Fill login
  try {
    await page.fill('input[type="email"]', 'owner@gmail.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForNavigation({ waitUntil: 'networkidle', timeout: 8000 }).catch(() => {});
  } catch (e) {
    console.log('Direct form fill note:', e.message);
  }

  // Verify auth state or inject token directly if needed
  const token = await page.evaluate(() => localStorage.getItem('accessToken'));
  console.log('Access token obtained:', token ? 'YES' : 'NO (retrying API login)');

  if (!token) {
    // Direct API login via page evaluate
    await page.evaluate(async () => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'owner@gmail.com', password: 'password123' })
        });
        const data = await res.json();
        if (data.accessToken) {
          localStorage.setItem('accessToken', data.accessToken);
          localStorage.setItem('refreshToken', data.refreshToken || '');
          localStorage.setItem('cachedUser', JSON.stringify(data.user));
        }
      } catch (err) {
        console.error(err);
      }
    });
  }

  // Capture both viewports
  const viewports = [
    { label: '390px', width: 390, height: 844 },
    { label: '1366px', width: 1366, height: 768 },
  ];

  for (const vp of viewports) {
    console.log(`\n📸 Capturing screenshots at ${vp.label} (${vp.width}x${vp.height})...`);
    await page.setViewportSize({ width: vp.width, height: vp.height });

    for (const tab of TABS) {
      console.log(`  Capturing ${tab.name} (${tab.path})...`);
      await page.goto(`http://localhost:5000${tab.path}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1000); // Wait for animations & data rendering

      const filename = `${tab.name}-${vp.label}.png`;
      const filepath = path.join(outDir, filename);
      await page.screenshot({ path: filepath, fullPage: false });
      console.log(`  Saved: docs/screenshots/ui-2/attendance/${filename}`);
    }
  }

  await browser.close();
  console.log('\n✅ All Attendance Hub screenshots successfully captured!');
}

capture().catch((err) => {
  console.error('Screenshot capture failed:', err);
  process.exit(1);
});
