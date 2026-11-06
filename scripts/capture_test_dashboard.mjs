import { chromium } from 'playwright';

async function test() {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true,
  });
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();

  await page.goto('http://localhost:5000/login');
  await page.fill('input[type="email"]', 'owner@gmail.com');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForNavigation({ timeout: 6000 }).catch(() => {});

  await page.goto('http://localhost:5000/dashboard');
  await page.waitForTimeout(2000);

  // Click on search input
  await page.click('input[placeholder*="Search workers"]');
  await page.waitForTimeout(500);

  await page.screenshot({ path: 'test_search_open.png', fullPage: false });
  console.log('Saved test_search_open.png');
  await browser.close();
}

test().catch(console.error);
