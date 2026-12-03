// Erzeugt die PNG-Symbole für das Web-App-Manifest aus public/icon.svg (über Chrome).
// Aufruf: npx tsx scripts/icons.ts
import puppeteer from 'puppeteer-core';
import { readFileSync } from 'node:fs';

const svg = readFileSync('public/icon.svg', 'utf8');
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
for (const [size, maskable] of [[192, false], [512, false], [512, true]] as const) {
  await page.setViewport({ width: size, height: size, deviceScaleFactor: 1 });
  // Maskierbar: Motiv auf 80 % verkleinert, voller Hintergrund (Sicherheitszone)
  const inner = maskable ? `<div style="width:100%;height:100%;background:#1c1b19;display:grid;place-items:center"><div style="width:80%;height:80%">${svg}</div></div>` : svg;
  await page.setContent(`<html><body style="margin:0;width:${size}px;height:${size}px;background:transparent">${inner.replace('<svg ', '<svg width="100%" height="100%" ')}</body></html>`);
  const name = maskable ? `icon-maskable-${size}.png` : `icon-${size}.png`;
  await page.screenshot({ path: `public/${name}`, omitBackground: !maskable });
  console.log('geschrieben:', name);
}
await browser.close();
