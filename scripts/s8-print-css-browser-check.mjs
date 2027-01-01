import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const htmlPath = path.resolve('releases/unified-rc4/yforms_unified_rc4.html');
if (!fs.existsSync(htmlPath)) throw new Error(`Missing production HTML: ${htmlPath}`);

const executablePath = process.env.CHROMIUM_PATH || '/opt/google/chrome/chrome';
const browser = await chromium.launch({ headless: true, executablePath });
try {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  await context.route('**/*', route => {
    const url = route.request().url();
    return /^(file|data|blob):/.test(url) ? route.continue() : route.abort();
  });
  await page.goto(`file://${htmlPath}`, { waitUntil: 'domcontentloaded' });
  await page.emulateMedia({ media: 'print' });
  const result = await page.evaluate(() => ({
    printMediaMatches: window.matchMedia('print').matches,
    viewportWidth: innerWidth,
    documentWidth: document.documentElement.scrollWidth,
  }));
  console.log(JSON.stringify({ htmlPath, ...result }, null, 2));
  if (!result.printMediaMatches) throw new Error('Chromium print media did not activate');
  if (result.documentWidth > result.viewportWidth) throw new Error(`Print viewport overflow: ${result.documentWidth} > ${result.viewportWidth}`);
} finally {
  await browser.close();
}
