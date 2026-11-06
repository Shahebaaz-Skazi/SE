const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: true
  });
  const page = await browser.newPage();
  page.on('console', msg => console.log('PAGE LOG:', msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));

  await page.goto('http://127.0.0.1:5000');
  console.log('Initial URL:', page.url());
  console.log('Title:', await page.title());

  const buttons = await page.locator('button').allTextContents();
  console.log('Buttons on page:', buttons);

  console.log('Clicking Director / Owner button...');
  await page.click('button:has-text("Director / Owner")');
  await page.waitForTimeout(2000);

  const bodyText = await page.textContent('body');
  console.log('Body Text after click (first 500 chars):', bodyText.substring(0, 500));

  await browser.close();
})();
