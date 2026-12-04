// Prüft den fertigen Build: Manifest, Service Worker und Neuladen ohne Netz.
// Aufruf: npm run build && npx tsx scripts/pwa-check.ts
import { preview } from 'vite';
import puppeteer from 'puppeteer-core';

const server = await preview({ preview: { port: 5198 }, logLevel: 'error' });
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox'],
});
const page = await browser.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(String(e)));
const url = 'http://localhost:5198/';
await page.goto(url, { waitUntil: 'networkidle0' });
const manifest = await page.evaluate(async () => (await fetch(document.querySelector('link[rel=manifest]')!.getAttribute('href')!)).json());
console.log('Manifest:', manifest.name, manifest.icons.length, 'Symbole');
await page.evaluate(() => navigator.serviceWorker.ready);
// Kein Neuladen vorher: Schon nach dem allerersten Besuch muss der Offline-Start klappen.
await new Promise((r) => setTimeout(r, 500));
await page.setOfflineMode(true);
await page.reload({ waitUntil: 'domcontentloaded' });
await new Promise((r) => setTimeout(r, 1000));
const controlled = await page.evaluate(() => !!navigator.serviceWorker.controller);
console.log('Service Worker aktiv:', controlled);
const text = await page.evaluate(() => document.body.innerText);
const ok = text.includes('Dorf') || text.includes('Förster') || text.includes('Neues Spiel'); // seit dem Startbildschirm
if (!ok) console.log('Seitentext:', text.slice(0, 200));
console.log('Offline geladen:', ok);
console.log(errors.length ? 'Fehler: ' + errors.join('\n') : 'Keine Fehler.');
await browser.close();
server.httpServer.close();
process.exit(ok && controlled ? 0 : 1);
