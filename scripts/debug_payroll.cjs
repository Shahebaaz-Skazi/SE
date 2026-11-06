const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.stack || err.message));

  await page.goto('http://127.0.0.1:5000');
  await page.click('button:has-text("Director / Owner")');
  await page.waitForTimeout(1000);

  console.log('Navigating to Salary & Profits...');
  await page.click('aside button:has-text("Salary & Profits")');
  await page.waitForTimeout(2000);

  console.log('Body Text after click:', (await page.textContent('body')).substring(0, 500));
  await browser.close();
})();
