const puppeteer = require('puppeteer');
const path = require('path');
(async () => {
  const browser = await puppeteer.launch();
  const page = await browser.newPage();
  const file = 'file://' + path.resolve(__dirname, 'reveal.html');
  await page.goto(file, {waitUntil: 'networkidle0'});
  await page.waitForTimeout(1500);
  await page.pdf({path: 'apresentacao.pdf', format: 'A4', printBackground: true});
  await browser.close();
})();
