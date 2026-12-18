// UI-Rauchtest: startet Vite, öffnet das Spiel in Chrome (Handy-Format) und macht Bildschirmfotos.
// Aufruf: npx tsx scripts/shots.ts <ausgabeordner> [szenario]
import { createServer } from 'vite';
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import sharp from 'sharp';

const out = process.argv[2] ?? 'shots';
const scenario = process.argv[3] ?? 'nav';
mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 5199 }, logLevel: 'error' });
await server.listen();
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--no-sandbox'],
  // Große Karte ohne Grafikkarte (Cloud): einzelne Schritte dauern länger als die üblichen 3 Minuten
  protocolTimeout: 900000,
});
const page = await browser.newPage();
// Breite per WIDTH (Standard 360 px – das schmalste Zielgerät)
await page.setViewport({ width: Number(process.env.WIDTH ?? 360), height: 780, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: process.env.LIGHT ? 'light' : 'dark' }]);
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let n = 0;
const shot = async (name: string) => {
  await page.screenshot({ path: `${out}/${String(++n).padStart(2, '0')}-${name}.png` });
};
/** Echter Klick (Maus an die Position des Elements), damit Zeigerereignisse wie beim Spieler ablaufen. */
const clickText = async (text: string) => {
  const handles = await page.$$('button,[role=button]');
  for (const h of handles) {
    const label = await h.evaluate((e) => e.getAttribute('aria-label') ?? e.textContent ?? '');
    if (!label.includes(text)) continue;
    await h.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    await sleep(150);
    const box = await h.boundingBox();
    if (!box) continue;
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    return;
  }
  throw new Error('Nicht gefunden: ' + text);
};
/** Runde 3, Phase 2: „Rohstoffe“ steht auch im Ziel-Hinweis (springt nach Nahrung) – dann eine Ebene zurück. */
const openResources = async () => {
  await clickText('Rohstoffe');
  await sleep(800);
  if (await page.evaluate(() => document.body.textContent!.includes('Sammeln, jagen, fischen'))) {
    await clickText('Zurück');
    await sleep(800);
  }
};
const speed = async (v: number) => {
  await page.evaluate((v) => {
    localStorage.setItem('zeitalter-der-baeume/settings', JSON.stringify({ theme: 'auto', numberFormat: 'short', dev: true, speed: v }));
  }, v);
};

await page.goto('http://localhost:5199/');
await page.evaluate(() => {
  localStorage.clear();
  // Phase 7: Standard ist „Nach Tageszeit“ – Fotos folgen hell/dunkel über LIGHT (System-Einstellung)
  localStorage.setItem('zeitalter-der-baeume/settings', JSON.stringify({ theme: 'auto' }));
});
await page.reload();
await sleep(900);
await shot('start-neu');
if (scenario === 'title') {
  // Startbildschirm mit vorhandenem Spielstand: Infos, Bestätigungen, Was ist neu
  await clickText('Neues Spiel');
  await sleep(500);
  await page.evaluate(() => {
    const s = (window as any).__store;
    const g = s.game;
    const D = g.res('trees').constructor;
    g.state.nodes.forester = { tier: 1, level: 3 };
    g.state.res.trees = new D(25);
    g.state.time = 3 * 3600 + 25 * 60;
    s.toTitle();
  });
  await page.evaluate(() => localStorage.setItem('zeitalter-der-baeume/settings', JSON.stringify({ theme: 'auto', numberFormat: 'short', dev: false, speed: 1, seenVersion: '0.1.0' })));
  await page.reload();
  await sleep(900);
  await shot('start-mit-spielstand');
  await clickText('Neues Spiel');
  await sleep(300);
  await shot('start-neues-spiel-bestaetigen');
  await clickText('Löschen');
  await sleep(300);
  await shot('start-loeschen-bestaetigen');
  await clickText('Spielstand laden');
  await sleep(300);
  await shot('start-laden');
  await clickText('Version');
  await sleep(300);
  await shot('start-was-ist-neu');
  await page.evaluate(() => window.scrollTo(0, 0));
  await clickText('Weiterspielen');
  await sleep(900);
}
if (scenario === 'runde3') {
  // Runde 3, Phase 1 / 2.8: Ein alter Spielstand (v17 aus 0.8.6) wird nicht geladen – Hinweis, Sichern, Neu beginnen
  await page.evaluate(() => {
    const raw = { version: 17, time: 7200, savedAt: Date.now() - 60000, age: 3, res: {}, nodes: { forester: { tier: 1, level: 4 } }, stats: {}, flags: {} };
    localStorage.setItem('zeitalter-der-baeume/save', JSON.stringify(raw));
  });
  await page.reload();
  await sleep(900);
  await shot('start-alter-stand');
  await clickText('Alten Stand sichern');
  await sleep(300);
  await shot('start-alter-stand-gesichert');
  await clickText('Neu beginnen');
  await sleep(700);
}
if (scenario !== 'title' && scenario !== 'runde3') {
  await clickText('Neues Spiel');
  await sleep(700);
}
await shot('dorf-start');

try {
  if (scenario === 'nav' || scenario === 'wood') {
    await openResources();
    await shot('reich-rohstoffe');
    await clickText('Holz');
    await sleep(800);
    await shot('kategorie-holz');
    // Runde 3, Phase 2: Der Förster ist Jungsteinzeit – das Blatt des Waldes (Füllstand, Nachwuchs) statt des Försters
    await clickText('Wald');
    await sleep(400);
    await shot('blatt-wald');
    if (scenario === 'wood') {
      await speed(20);
      await page.reload();
      await sleep(500);
      await openResources();
      await clickText('Holz');
      await sleep(700);
      for (const [secs, label] of [[6, 'nach-2-min'], [9, 'nach-5-min'], [15, 'nach-10-min'], [15, 'nach-15-min']] as const) {
        await sleep(secs * 1000);
        // Bot-artig kaufen, was geht
        await page.evaluate(() => {
          for (const b of [...document.querySelectorAll('.lvlbtn')] as HTMLButtonElement[]) if (!b.disabled) b.click();
        });
        await sleep(300);
        await shot(label);
      }
    }
    await clickText('Zurück');
    await sleep(600);
    await clickText('Zurück');
    await sleep(600);
    await shot('dorf-zurueck');
    await clickText('Dorf und Chronik');
    await sleep(400);
    await shot('blatt-dorf');
  }
  if (scenario === 'hero') {
    await clickText('Held');
    await sleep(800);
    await shot('reich-held');
    await clickText('Klasse');
    await sleep(800);
    await clickText('Fernkampf');
    await sleep(200);
    await shot('klasse-auswahl');
    await clickText('wählen');
    await sleep(500);
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.setRes('food', new D(500));
      g.state.res.fame = new D(500);
      g.state.flags.waveSeen = '1';
      g.state.nodes.h_power = { tier: 1, level: 3 };
      g.state.nodes.a_rain = { tier: 1, level: 1 };
      g.recompute();
      g.checkDiscoveries(true);
      s.emit();
    });
    await sleep(300);
    await clickText('Zurück');
    await sleep(800);
    await shot('held-nach-wahl');
    await clickText('Angriff');
    await sleep(800);
    await shot('held-angriff');
    await clickText('Zurück');
    await sleep(800);
    await clickText('Fähigkeiten');
    await sleep(800);
    // Seit 0.9.3 steht „Auslösen“ in der Wellen-Tafel (Karte); das Blatt verweist nur noch dorthin
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.game.startWave?.();
      s.select({ kind: 'node', id: 'a_rain' });
      s.emit();
    });
    await sleep(800);
    await shot('held-faehigkeit');
  }
  if (scenario === 'waves') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 2, lumberjack: 2, sawmill: 2, woodstore: 1, gatherer: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      g.state.stats['made:logs'] = new D(80); // Runde 3: erste Welle nach 60 Stämmen
      g.state.res.logs = new D(45); g.state.res.stone = new D(40); g.setRes('food', new D(60));
      g.recompute();
      g.simulate(1);
      s.emit();
    });
    await sleep(800);
    await shot('angriff-angekuendigt');
    await page.evaluate(() => (window as any).__store.save());
    await clickText('Plünderer am Waldrand');
    await sleep(2500);
    await shot('wellen-reiter-karte'); // 0.9.3: Wellen als eigener Reiter – Karte mit Wellen-Tafel
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.nodes.d_wall = { tier: 1, level: 1 };
      g.state.nodes.tw_wood = { tier: 1, level: 1 };
      g.state.nodes.tp_kern_1 = { tier: 1, level: 1 };
      g.state.nodes.a_rain = { tier: 1, level: 1 };
      g.recompute();
      g.startWave();
      g.simulate(12);
      s.emit();
    });
    await sleep(600);
    await shot('kampf');
    await page.evaluate(() => { const s = (window as any).__store; s.game.simulate(60); s.emit(); });
    await sleep(600);
    await shot('nach-kampf');
    // Runde 3, Phase 2.6: Wellen-Tafel nach Sieg und nach Niederlage, Details aufgeklappt (Spieltest Bild 17/18)
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.waves.last = { wave: 58, won: true, killed: 31, total: 31, fame: 6820, loot: { logs: 5.68, stone: 12, food: 30 }, lost: {}, boss: false, fallen: {}, saved: 0, wounded: [] };
      s.emit();
    });
    await sleep(500);
    await shot('wellen-sieg');
    await clickText('Details');
    await sleep(400);
    await shot('wellen-sieg-details');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.waves.last = {
        wave: 60, won: false, killed: 30, total: 31, fame: 1, loot: {},
        lost: { trees: 595, logs: 225000, bark: 68400, planks: 225000, reed: 8510, ropes: 8500, fibers: 598, flint: 10200, fur: 1360, bonespear: 2610, arrowheads: 2620, stoneaxe: 295, berries: 45400, meat: 45400, fish: 45400, stone: 10200, blocks: 445, copper: 5250, gold: 431 },
        boss: false,
        fallen: { club: 3, sling: 1 },
        saved: 1,
        wounded: ['Frida', 'Dietrich', 'Ulrich'],
      };
      s.emit();
    });
    await sleep(500);
    await shot('wellen-niederlage-details');
    await page.evaluate(() => document.querySelector('.wp-details')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('wellen-pluenderliste');
    await clickText('Wellen · nächste');
    await sleep(500);
    await shot('wellen-eingeklappt');
    await page.evaluate(() => (window as any).__store.save());
    await page.goto('http://localhost:5199/index.html?from=karte');
    await sleep(1200);
    await shot('dorf-wellen-reiter');
    await clickText('Holz: ');
    await sleep(400);
    await shot('leiste-holz-offen');
  }
  // Runde 3, Phase 7: Kampf mit Schadensarten – Tempo-Knöpfe, Kampfbericht, Gegner mit Klasse/Rüstung/Eigenschaften
  if (scenario === 'kampf') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.stats['made:logs'] = new D(80);
      g.state.age = 4;
      g.state.waves.next = 135;
      g.state.waves.best = 134;
      for (const n of g.content.nodes) if (n.category === 'def_scout') g.state.nodes[n.id] = { tier: 1, level: 3 };
      g.state.nodes.d_wall = { tier: 1, level: 3 };
      g.state.nodes.tw_wood = { tier: 1, level: 3 };
      g.state.nodes.tw_bow = { tier: 1, level: 3 };
      g.state.nodes.tp_kern_1 = { tier: 1, level: 3 };
      g.state.nodes.tp_kern_2 = { tier: 1, level: 3 };
      g.state.army.units.sword = { plain: 4, geared: 6 };
      g.state.army.units.spear = { plain: 8, geared: 0 };
      g.setRes('food', new D(500));
      g.recompute();
      g.simulate(1);
      s.emit();
    });
    await page.evaluate(() => (window as any).__store.save());
    await clickText('Wellen öffnen');
    await sleep(2500);
    await page.evaluate(() => { const s = (window as any).__store; s.game.startWave(); s.game.simulate(8); s.emit(); });
    await sleep(600);
    await shot('kampf-laeuft');
    await clickText('Tempo ×1');
    await sleep(300);
    await shot('kampf-tempo2');
    await clickText('Sofort auswerten');
    await sleep(600);
    await shot('kampf-ausgewertet');
    await clickText('Details');
    await sleep(400);
    await page.evaluate(() => document.querySelector('.wp-report')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('kampfbericht');
    await page.evaluate(() => (window as any).__store.select({ kind: 'enemies' }));
    await sleep(500);
    await shot('gegner-eigenschaften');
    await page.evaluate(() => (window as any).__store.save());
    await page.goto('http://localhost:5199/index.html');
    await sleep(1500);
    await clickText('Weiterspielen');
    await sleep(800);
    await page.evaluate(() => (window as any).__store.select({ kind: 'settings' }));
    await sleep(500);
    await shot('einstellungen-darstellung');
    await clickText('Nach Tageszeit');
    await sleep(400);
    await shot('einstellungen-tageszeit');
  }

  if (scenario === 'military') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 2;
      g.state.stats['made:planks'] = new D(60);
      g.state.stats['made:logs'] = new D(200); // Runde 3: Gebäude nach 150 Stämmen
      for (const r of ['food', 'planks', 'bronze', 'fame', 'stone']) g.setRes(r, new D(80));
      g.state.discovered['res:bronze'] = true; g.state.discovered['res:fame'] = true;
      g.state.nodes.d_wall = { tier: 1, level: 2 }; // Runde 3: Militärgebäude nach der Palisade L2
      g.state.nodes.b_barracks = { tier: 1, level: 1 };
      g.state.nodes.u_club = { tier: 1, level: 3 };
      g.recompute();
      g.simulate(1);
      s.emit();
    });
    await sleep(800);
    await clickText('Gebäude');
    await sleep(900);
    await shot('reich-gebaeude');
    await clickText('Militärgebäude');
    await sleep(900);
    await shot('militaergebaeude');
    await clickText('Militär');
    await sleep(400);
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'military', cat: 'm_infantry' }));
    await sleep(900);
    await shot('fusstruppen');
  }
  if (scenario === 'research') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 2;
      g.state.res.knowledge = new D(200);
      g.state.stats.kills = new D(120);
      g.state.discovered['res:knowledge'] = true;
      g.recompute();
      g.checkDiscoveries(false);
      g.queueResearch('writing');
      g.simulate(40);
      s.emit();
    });
    await sleep(600);
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'knowledge' }));
    await sleep(900);
    await shot('reich-wissen');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'knowledge', cat: 'r_war' }));
    await sleep(900);
    await shot('kriegskunst');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'knowledge', cat: 'r_society' }));
    await sleep(900);
    await shot('gesellschaft');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 4;
      for (const r of ['marble', 'coins', 'faith', 'food', 'iron']) { g.setRes(r, new D(150)); g.state.discovered['res:' + r] = true; }
      g.recompute();
      g.checkDiscoveries(true);
      s.go({ level: 3, realm: 'faith', cat: 'f_wonders' });
    });
    await sleep(900);
    await shot('wunder');
    await page.evaluate(() => (window as any).__store.go({ level: 1 }));
    await sleep(900);
    await shot('dorf-antike');
  }
  if (scenario === 'prestige') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.age = 4;
      g.state.waves.best = 42;
      g.setStage('forester', 3, 5);
      g.recompute();
      g.checkDiscoveries(true);
      s.select({ kind: 'village' });
    });
    await sleep(800);
    await page.evaluate(() => document.querySelector('.prestige')?.scrollIntoView());
    await sleep(300);
    await shot('prestige-angebot');
    await clickText('Neues Zeitalter beginnen');
    await sleep(300);
    await clickText('Ja, neu beginnen');
    await sleep(1200);
    await shot('nach-prestige');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'legacy', cat: 'lg_growth' }));
    await sleep(900);
    await shot('vermaechtnis');
  }
  if (scenario === 'runde3') {
    // Kette mit Puffer-Balken (Jungsteinzeit: Sägewerk)
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 2;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 2, sawmill: 2, woodstore: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      g.state.res.trees = new D(30);
      g.state.res.logs = new D(80);
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(40);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
    });
    await sleep(900);
    await shot('kette-holz-jungsteinzeit');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sawmill' }));
    await sleep(500);
    await page.evaluate(() => document.querySelector('.bufbar')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('saegewerk-puffer');
    // Reich in der Bronzezeit
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.game.state.age = 3;
      s.game.recompute();
      s.game.checkDiscoveries(true);
      s.game.drainEvents();
      s.toasts = [];
      s.go({ level: 2, realm: 'resources' });
    });
    await sleep(900);
    await shot('reich-rohstoffe-bronzezeit');
    // Dorf in der Zukunft: 10 Ringe, Epoche 10 gesperrt
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.game.state.age = 9;
      s.game.recompute();
      s.game.drainEvents();
      s.toasts = [];
      s.go({ level: 1 });
    });
    await sleep(900);
    await shot('dorf-10-ringe');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(500);
    await shot('dorf-epoche-10-gesperrt');
    await page.evaluate(() => (window as any).__store.select(null));
    // 3D-Karte (drei räumliche Ringe, eigener Spielstand – Runde 3, Phase 1.5: keine Vorschau mehr)
    await page.evaluate(() => (window as any).__store.save());
    await page.goto('http://localhost:5199/karte.html');
    await sleep(2500);
    await shot('karte-3d');
  }
  if (scenario === 'chain') {
    // Phase 1: Auslastungsregler, Benötigt-Liste, Wird gebraucht für, Engpass, Nebel
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 2, sawmill: 1, woodstore: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      g.state.stats['made:trees'] = new D(120);
      g.state.stats['made:logs'] = new D(300);
      g.state.stats['made:planks'] = new D(60);
      g.state.res.trees = new D(30);
      g.state.res.logs = new D(60);
      g.state.res.planks = new D(20);
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(20);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
    });
    await sleep(900);
    await shot('kette-holz');
    await page.evaluate(() => document.querySelector('.tease')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('benoetigt-plattenwerk');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sawmill' }));
    await sleep(500);
    await shot('blatt-saegewerk');
    await clickText('50 %');
    await sleep(1500);
    await shot('saegewerk-50');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'lumberjack' }));
    await sleep(500);
    await shot('blatt-holzfaeller');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'logs' }));
    await sleep(500);
    await shot('rohstoff-staemme');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'platemill' }));
    await sleep(400);
    await clickText('Voraussetzungen'); // Runde 3, Phase 2.6: Voraussetzungen hinter einem Knopf
    await sleep(300);
    await clickText('Bretter hergestellt');
    await sleep(500);
    await shot('sprung-bretter');
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'resources' }));
    await sleep(900);
    await shot('nebel-ringe');
  }
  if (scenario === 'gebaeude') {
    // Spielerwunsch 0.11.0: Gebäude-Übersicht und Hinweis „steht selbst“ (Grobschmiede ohne Roheisen, Zeugschmiede ohne Eisen)
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 4;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 2, sawmill: 1, woodstore: 1, ironmine: 1, bloomery: 1, forge: 1, charcoal: 1, toolsmith: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      g.state.stats['made:iron'] = new D(20);
      g.state.stats['made:pigIron'] = new D(20);
      g.state.stats['made:ironOre'] = new D(20);
      g.state.res.iron = new D(0);
      g.state.res.pigIron = new D(0);
      g.state.res.coal = new D(30);
      g.state.res.planks = new D(30);
      g.state.discovered.toolsmith = 0;
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(20);
      g.state.res.iron = new D(0);
      g.state.res.pigIron = new D(0);
      g.simulate(2);
      g.drainEvents();
      s.toasts = [];
      s.select({ kind: 'village' });
    });
    await sleep(700);
    await shot('dorf-blatt-gebaeude-knopf');
    await page.evaluate(() => (window as any).__store.select({ kind: 'buildings' }));
    await sleep(500);
    await shot('gebaeude-uebersicht');
    await clickText('Steht');
    await sleep(300);
    await shot('gebaeude-steht');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'toolsmith' }));
    await sleep(500);
    await shot('zeugschmiede-hinweis');
  }
  if (scenario === 'animals') {
    // Phase 2: Nahrung (nur ein Rohstoff) und Weide (Tiere) in der Bronzezeit
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 2;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 2, woodstore: 2, gatherer: 3, hunter: 2, fisher: 1, granary: 2, shepherd: 2, weaver: 1, barn: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      for (const [k, v] of Object.entries({ 'made:trees': 500, 'made:logs': 800, 'made:planks': 300, 'made:food': 400, 'made:wool': 60 })) g.state.stats[k] = new D(v);
      for (const [r, v] of Object.entries({ food: 90, wool: 40, logs: 80, planks: 40 })) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(30);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'food' });
    });
    await sleep(900);
    await shot('nahrung');
    await page.evaluate(() => document.querySelector('.tease')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('nahrung-feld-benoetigt');
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'resources' }));
    await sleep(900);
    await shot('rohstoffe-bronzezeit');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'herding' }));
    await sleep(900);
    await shot('weide');
    await page.evaluate(() => document.querySelector('.tease')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('weide-nebel');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'weaver' }));
    await sleep(500);
    await shot('blatt-weberei');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'cloth' }));
    await sleep(500);
    await shot('rohstoff-stoff');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.nodes.chickens = { tier: 1, level: 1 };
      g.state.nodes.cattle = { tier: 1, level: 1 };
      g.recompute();
      g.simulate(20);
      s.select({ kind: 'node', id: 'cattle' });
    });
    await sleep(500);
    await shot('blatt-viehweide');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'feathers' }));
    await sleep(500);
    await shot('rohstoff-federn');
  }
  if (scenario === 'phase2b') {
    // Phase 2b: Nahrung ohne Pfeile zwischen unabhängigen Quellen, Holz-Kette mit Pfeilen,
    // Welle wartet auf den Spieler, Gegner-Blatt, Toast über einem offenen Blatt
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 1, woodstore: 2, gatherer: 2, hunter: 1, fisher: 1, field: 1, granary: 1, stonecollector: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      for (const [k, v] of Object.entries({ 'made:trees': 300, 'made:logs': 600, 'made:planks': 150, 'made:food': 400, 'made:stone': 20 })) g.state.stats[k] = new D(v);
      for (const [r, v] of Object.entries({ food: 60, logs: 120, planks: 30, stone: 25 })) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(20);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'food' });
    });
    await sleep(900);
    await shot('nahrung-ohne-pfeile');
    await page.evaluate(() => window.scrollTo(0, 400));
    await sleep(300);
    await shot('nahrung-unten');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'wood' }));
    await sleep(900);
    await shot('holz-mit-pfeilen');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sawmill' }));
    await sleep(500);
    await shot('blatt-saegewerk-level2-kosten');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.toast('Neu entdeckt: Plattenwerk', 'Antippen zum Ansehen', '#c08a4a');
      s.emit();
    });
    await sleep(600);
    await shot('blatt-mit-toast');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.toasts = [];
      s.select(null);
      const g = s.game;
      g.state.stats['made:planks'] = new (g.res('trees').constructor)(200);
      g.simulate(1);
      s.emit();
    });
    await sleep(900);
    await shot('welle-angekuendigt');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.simulate(600); // wartet, startet nicht von selbst
      s.toasts = [];
      s.go({ level: 3, realm: 'defense', cat: 'def_kern' });
    });
    await sleep(900);
    await shot('wellen-tafel-wartet');
    await clickText('Gegner');
    await sleep(600);
    await shot('gegner-blatt');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('gegner-blatt-unten');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      if (g.state.waves.battle || g.state.waves.next !== 1) throw new Error('Welle ist von selbst gestartet!');
    });
  }
  if (scenario === 'phase2c' || scenario === 'aufklaerung') {
    // Runde 3, Phase 9: Gegner-Wissen nach Aufklärungsstufe (0 = nichts, 1–6 Schätzungen, ab 7 genau)
    const setScout = async (stage: number) => {
      await page.evaluate((stage) => {
        const s = (window as any).__store;
        const g = s.game;
        for (const n of g.content.nodes) if (n.scout) delete g.state.nodes[n.id];
        for (const n of g.content.nodes) if (n.scout && n.scout.stage <= stage) g.state.nodes[n.id] = { tier: 1, level: n.scout.stage === stage ? 1 : 2 };
        // Versorgung aller Stufen bereitlegen, sonst sinkt die Stufe beim nächsten Tick
        for (const n of g.content.nodes) if (n.scout) for (const r of Object.keys(n.scout.upkeep)) g.state.res[r] = g.res(r).constructor.max(g.res(r), 1000);
        g.state.scout.stage = stage;
        g.recompute();
        g.checkDiscoveries(true);
        g.drainEvents();
        s.toasts = [];
        s.select(null);
        s.go({ level: 3, realm: 'defense', cat: 'def_kern' });
      }, stage);
      await sleep(900);
    };
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 1, woodstore: 2, gatherer: 2, d_wall: 1, tw_wood: 1, tp_kern_1: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      g.state.stats['made:planks'] = new D(200);
      for (const [r, v] of Object.entries({ berries: 60, logs: 120, planks: 30 })) g.setRes(r, new D(v));
      g.state.flags.waveSeen = '1';
      g.state.waves.next = 24;
      g.state.waves.best = 23;
      g.recompute();
      g.simulate(1);
    });
    for (const stage of [0, 1, 4, 5, 6, 7, 9]) {
      await setScout(stage);
      // Die Wellen-Tafel liegt seit 0.9.3 auf der Karte – das Gegner-Blatt direkt öffnen
      await page.evaluate(() => (window as any).__store.select({ kind: 'enemies' }));
      await sleep(600);
      await shot(`gegner-blatt-stufe${stage}`);
      await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
      await sleep(300);
      await shot(`gegner-blatt-stufe${stage}-unten`);
    }
    await setScout(2);
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'defense', cat: 'def_scout' }));
    await sleep(900);
    await shot('kategorie-aufklaerung');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sc_scouts' }));
    await sleep(500);
    await shot('blatt-spaeher');
    // Sprung aus dem Gegner-Blatt zur Stufe, die das Wissen freischaltet
    await page.evaluate(() => (window as any).__store.select({ kind: 'enemies' }));
    await sleep(500);
    await clickText('Boss-Werte');
    await sleep(700);
    await shot('sprung-zur-stufe');
  }
  if (scenario === 'held') {
    // Runde 3, Phase 9: Held – Ausdauer, Schmuck mit Würfen und Neuwürfeln, Edelsteine in Sockeln, Ultimates
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.age = 3;
      g.state.flags.waveSeen = '1';
      g.state.flags['choice:heroClass'] = 'melee';
      for (const [k, v] of Object.entries({ lumberjack: 3, gatherer: 2, d_wall: 1, tp_kern_1: 1, g_weapon_m: 2, g_armor: 2, a_whirl: 1 })) g.state.nodes[k] = { tier: 1, level: v };
      for (let l = 1; l <= 3; l++) g.finishLevel('g_trinket', 1, l, true);
      g.state.hero.gems.push({ kind: 'ruby', value: 0.08 }, { kind: 'sapphire', value: 30 }, { kind: 'topaz', value: 0.04 });
      g.socketGem('g_weapon_m', 0);
      g.setRes('fame', new D(500));
      g.state.waves.best = 60;
      g.state.waves.next = 61;
      g.recompute();
      g.checkDiscoveries(true);
      g.drainEvents();
      s.toasts = [];
      s.select({ kind: 'node', id: 'g_trinket' });
    });
    await sleep(800);
    await shot('blatt-halskette');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-halskette-unten');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'g_weapon_m' }));
    await sleep(600);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-waffe-sockel');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'hero', cat: 'hero_skills' });
    });
    await sleep(900);
    await shot('faehigkeiten-ultimates');
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.hero.stamina = 0.4;
      g.startWave();
      s.go({ level: 1 });
    });
    await sleep(1200);
    await shot('kampf-ausdauer');
  }
  if (scenario === 'phase3') {
    // Phase 3: Schilf-Kette, Waffenkammer, Gegenstands-Blatt (Wird gebraucht für, Sockel), Sägewerk-Kosten
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 1, woodstore: 2, gatherer: 2, stonecollector: 2, d_wall: 1, tw_wood: 1, tp_kern_1: 1, reedcutter: 2, ropery: 1, tipmaker: 1, fletcher: 1 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.state.age = 3;
      g.state.nodes.bowyer = { tier: 1, level: 1 };
      g.state.nodes.armorer = { tier: 1, level: 1 };
      for (const k of ['made:planks', 'made:reed', 'made:arrowheads', 'made:arrows', 'made:leather', 'made:iron', 'made:stone']) g.state.stats[k] = new D(200);
      for (const [r, v] of Object.entries({ food: 60, logs: 120, planks: 40, stone: 50, reed: 30, ropes: 6, arrowheads: 20, arrows: 24, bows: 3, armor: 2, swords: 1, leather: 20, iron: 10 })) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(2);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'reed' });
    });
    await sleep(900);
    await shot('kette-schilf');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'armory' }));
    await sleep(900);
    await shot('waffenkammer');
    await page.evaluate(() => document.querySelector('main, .view, .scroll')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('waffenkammer-unten');
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'resources' }));
    await sleep(900);
    await shot('reich-rohstoffe');
    for (const r of ['swords', 'ropes']) {
      await page.evaluate((r) => (window as any).__store.select({ kind: 'res', id: r }), r);
      await sleep(600);
      await shot(`blatt-${r}`);
    }
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'fletcher' }));
    await sleep(600);
    await shot('blatt-pfeilmacher');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sawmill' }));
    await sleep(600);
    await shot('blatt-saegewerk');
  }
  if (scenario === 'phase4') {
    // Phase 4: Gilden-Reich, Wohnhaus, Berufs-Gilde, Bewohnerkarte, Bewohner-Menü, Arbeiter im Knotenblatt
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 2, woodstore: 2, gatherer: 2, granary: 3, stonecollector: 2, reedcutter: 1, d_wall: 1, house: 2, guild_woodcutter: 3, talent_woodcutter_learn: 1 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.setStage('forester', 2, 2);
      g.state.stats['made:planks'] = new D(300);
      g.state.stats['residents.bought'] = new D(5);
      const rs = g.state.residents;
      const people: Array<[string, boolean, string | null, Record<string, number>, number?]> = [
        ['Hanne', true, 'forester', { woodcutter: 140, gatherer: 20 }],
        ['Jakob', false, 'forester', { woodcutter: 35 }],
        ['Greta', true, 'lumberjack', { woodcutter: 80 }],
        ['Mats', false, 'sawmill', { carpenter: 12, woodcutter: 50 }],
        ['Lotte', true, 'gatherer', { gatherer: 60 }],
        ['Bruno', false, null, { gatherer: 5 }, 200],
      ];
      rs.list = people.map(([name, female, at, xp, hurt], i) => ({ id: i + 1, name, female, at, xp, ...(hurt ? { woundedUntil: g.state.time + hurt } : {}) }));
      rs.nextId = people.length + 1;
      rs.list[0].fixed = true;
      for (const [r, v] of Object.entries({ food: 60, logs: 80, planks: 40 })) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(1);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 2, realm: 'guilds' });
    });
    await sleep(900);
    await shot('reich-gilden');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'guilds', cat: 'g_house' }));
    await sleep(900);
    await shot('wohnhaus');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'guilds', cat: 'gj_woodcutter' }));
    await sleep(900);
    await shot('gilde-holzfaeller');
    await page.evaluate(() => (window as any).__store.select({ kind: 'resident', id: 1 }));
    await sleep(600);
    await shot('bewohnerkarte');
    await clickText('Arbeitsplatz wechseln');
    await sleep(400);
    await shot('bewohnerkarte-wechseln');
    await page.evaluate(() => (window as any).__store.select({ kind: 'residents' }));
    await sleep(600);
    await shot('bewohner-menue');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'wood' }));
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'forester' }));
    await sleep(700);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-foerster-arbeiter');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'stonecollector' }));
    await sleep(700);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await clickText('Einteilen');
    await sleep(400);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-steinsammler-einteilen');
    // Pause: Hinweis im Abschnitt Arbeiter (selbst Eingeteilte bleiben, die Automatik gibt die übrigen frei)
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'forester' }));
    await sleep(700);
    await clickText('Pause');
    await sleep(400);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-foerster-pausiert');
    await clickText('100 %');
    await sleep(300);
    await page.evaluate(() => (window as any).__store.select(null));
    await sleep(500);
    await shot('kette-holz-badges');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(600);
    await shot('dorf-blatt');
  }
  if (scenario === 'phase4b') {
    // Phase 4b: gesperrtes Level 5 mit Hürden-Liste, Forschung „Urwissen“, ein Glied mit Verschleiß, Querverbindung, Aufstieg
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 4, lumberjack: 5, sawmill: 3, woodstore: 5, gatherer: 3, hunter: 2, granary: 3, stonecollector: 3, reedcutter: 2, ropery: 1, campfire: 2, house: 3, mason: 1 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.setStage('lumberjack', 2, 1);
      g.state.age = 2;
      g.state.research.done = { knots: 1, stoneshaping: 1, carpentry: 1 };
      for (const [r, v] of Object.entries({ food: 400, logs: 300, planks: 200, ropes: 60, stone: 200, knowledge: 40, trees: 300 })) g.setRes(r, new D(v));
      g.state.res.stoneaxe = new D(0);
      g.state.stats['made:planks'] = new D(500);
      g.state.stats['made:tools'] = new D(1);
      g.state.stats['made:stoneaxe'] = new D(1);
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(5);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
    });
    await sleep(900);
    await shot('kette-holz-huerde');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'forester' }));
    await sleep(700);
    await shot('blatt-foerster-huerde-l5');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-foerster-huerde-l5-unten');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'lumberjack' }));
    await sleep(700);
    await shot('blatt-holzfaeller-verschleiss');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'hunter' }));
    await sleep(700);
    await shot('blatt-jaeger-querverbindung');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'stoneaxe' }));
    await sleep(700);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('rohstoff-werkzeuge-verschleiss');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'knowledge', cat: 'r_stone' });
    });
    await sleep(900);
    await shot('forschung-urwissen');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.game.state.age = 1;
      s.game.recompute();
      s.select({ kind: 'village' });
    });
    await sleep(700);
    await shot('dorf-aufstieg-bedingungen');
  }
  if (scenario === 'phase4c') {
    // Phase 4c: Werkzeuge als einzelne Güter – Kategorie, Werkbank mit Rezeptwahl, Holzfäller/Feld mit Werkzeugwahl,
    // Rohstoff-Blatt „Wird gebraucht für“, ein stumpfes Glied
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 5, lumberjack: 5, sawmill: 4, platemill: 2, woodstore: 5, gatherer: 3, hunter: 2, field: 4, granary: 3, stonecollector: 3, quarry: 4, mason: 4, reedcutter: 3, ropery: 3, campfire: 2, house: 3, workbench: 3, toolstore: 1, coppermine: 2, tinmine: 2, smelter: 2, foundry: 2 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.state.age = 2;
      for (const [r, v] of Object.entries({ food: 400, logs: 300, planks: 200, ropes: 60, stone: 200, knowledge: 40, trees: 300, bronze: 40, leather: 20, stoneaxe: 12, saw: 0, stonehammer: 0, diggingstick: 6, sickle: 4, scraper: 3, chisel: 2 }))
        g.setRes(r, new D(v));
      for (const r of ['planks', 'stoneaxe', 'stonehammer', 'diggingstick', 'scraper', 'sickle', 'chisel', 'bronze', 'copper', 'tin']) g.state.stats['made:' + r] = new D(10);
      g.state.stats['made:tools'] = new D(30);
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(5);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'tools' });
    });
    await sleep(900);
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.toasts = [];
      s.emit();
    });
    await sleep(200);
    await shot('kette-werkzeuge');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'workbench' }));
    await sleep(700);
    await shot('blatt-werkbank');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-werkbank-rezepte');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'field' }));
    await sleep(700);
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-feld-werkzeugwahl');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.game.setTool('field', 'diggingstick');
      s.toasts = [];
      s.emit();
    });
    await sleep(300);
    await shot('blatt-feld-grabstock-gewaehlt');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'quarry' }));
    await sleep(700);
    await shot('blatt-steinbruch-stumpf');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'stoneaxe' }));
    await sleep(700);
    await shot('rohstoff-steinaxt');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('rohstoff-steinaxt-unten');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
    });
    await sleep(800);
    await shot('kette-holz-werkzeug');
  }
  if (scenario === 'phase5') {
    // Phase 5: Militär – Einheit mit Ausbildung (einfach/ausgerüstet, Warteschlange, Nachschub), Schießhaus,
    // Bürgerwehr mit Miliz, Militär-Reich
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ forester: 5, lumberjack: 5, sawmill: 4, woodstore: 5, gatherer: 4, hunter: 3, field: 4, granary: 4, house: 4, quarry: 3, b_townhall: 2, b_barracks: 2, b_range: 1, u_club: 2, u_sling: 1, m_militia: 2, b_hospital: 2, fletcher: 2, tipmaker: 2, armorer: 1, armorystore: 2 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.state.age = 2;
      g.state.flags.waveSeen = '1';
      for (const [r, v] of Object.entries({ food: 300, logs: 200, planks: 200, stone: 100, bronze: 30, armor: 6, arrowheads: 20, arrows: 30, fame: 20 }))
        g.setRes(r, new D(v));
      for (const r of ['planks', 'bronze', 'armor', 'arrowheads', 'arrows']) g.state.stats['made:' + r] = new D(20);
      g.state.stats['made:planks'] = new D(200);
      g.state.army.units.club = { plain: 3, geared: 2 };
      g.state.army.units.sling = { plain: 2, geared: 0 };
      const rs = g.state.residents;
      while (rs.list.length < 8) rs.list.push({ id: rs.nextId++, name: ['Agnes', 'Bodo', 'Clara', 'Dietrich', 'Edda', 'Hagen', 'Ida', 'Kuno'][rs.list.length], female: rs.list.length % 2 === 0, at: null, xp: {} });
      for (const r of rs.list.slice(4, 8)) { r.at = 'm_militia'; r.fixed = true; r.xp.militia = 40; }
      rs.list[7].woundedUntil = g.state.time + 200;
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(2);
      g.drainEvents();
      (window as any).__trainOrder = true;
      s.toasts = [];
      s.go({ level: 3, realm: 'military', cat: 'm_infantry' });
    });
    await sleep(900);
    await page.evaluate(async () => {
      const s = (window as any).__store;
      const g = s.game;
      // Bestellen über die Engine wie der Knopf (+2 einfach, +1 ausgerüstet)
      const army = await import(/* @vite-ignore */ '/src/engine/army.ts' as string);
      army.train(g, 'club', false, 2);
      army.train(g, 'club', true, 1);
      army.setRefill(g, 'club', 'plain');
      g.simulate(5);
      s.toasts = [];
      s.emit();
    });
    await sleep(300);
    await shot('fusstruppen');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'u_club' }));
    await sleep(700);
    await shot('blatt-keulenkrieger');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-keulenkrieger-ausbildung');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'm_militia' }));
    await sleep(700);
    await shot('blatt-buergerwehr');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 2000));
    await sleep(300);
    await shot('blatt-buergerwehr-unten');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'b_range' }));
    await sleep(700);
    await shot('blatt-schiesshaus');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 2, realm: 'military' });
    });
    await sleep(900);
    await shot('reich-militaer');
  }
  if (scenario === 'bewohner') {
    // 0.9.10: Bewohner zum Höchstpreis – Zähler-Hinweis, dann Sperre mit Sprung zum Lager
    const setup = async (n: number) =>
      page.evaluate((n: number) => {
        const s = (window as any).__store;
        const g = s.game;
        const D = g.res('trees').constructor;
        g.state.age = 3;
        for (const [k, v] of Object.entries({ forester: 3, lumberjack: 3, sawmill: 2, woodstore: 2, gatherer: 2, hunter: 2, granary: 2, stonecollector: 2, house: 20 }))
          g.state.nodes[k] = { tier: 1, level: v };
        g.state.stats['made:cloth'] = new D(1);
        const rs = g.state.residents;
        rs.list = Array.from({ length: 25 }, (_, i) => ({ id: i + 1, name: 'Bewohner ' + (i + 1), female: i % 2 === 0, at: null, xp: {} }));
        rs.nextId = 26;
        g.recompute();
        for (const r of ['planks', 'cloth', 'berries', 'meat', 'logs']) if (g.cap(r)) g.setRes(r, g.cap(r));
        const caps: Record<string, number> = {};
        for (const r of ['food', 'planks', 'cloth']) caps[r] = 1e12; // Sperre bleibt, egal was die Lager gerade fassen
        rs.capBuys = n >= 3 ? { n, caps } : { n, caps: {} };
        g.checkDiscoveries(true);
        g.drainEvents();
        s.toasts = [];
        s.go({ level: 3, realm: 'guilds', cat: 'g_house' });
        s.select({ kind: 'residents' });
      }, n);
    const toBuy = () => page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Bewohner aufnehmen'))?.scrollIntoView({ block: 'center' }));
    await setup(1);
    await sleep(900);
    await toBuy();
    await sleep(300);
    await shot('bewohner-hoechstpreis');
    await setup(3);
    await sleep(900);
    await toBuy();
    await sleep(300);
    await shot('bewohner-lager-ausbauen');
  }

  if (scenario === 'urzeit') {
    // Runde 3, Phase 2: neuer Urzeit-Start – Nahrung aus Sorten, Wald bremst Jäger, Lagerfeuer und Werkplatz
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const [k, v] of Object.entries({ gatherer: 3, hunter: 2, lumberjack: 3, stonecollector: 2, campfire: 2, workbench: 1, reedcutter: 1, d_wall: 1 }))
        g.state.nodes[k] = { tier: 1, level: v };
      g.state.research.done.firemaking = 1;
      g.state.research.done.toolmaking = 1;
      g.state.flags['research:firemaking'] = '1';
      g.state.flags['research:toolmaking'] = '1';
      for (const [r, v] of Object.entries({ berries: 34, meat: 18, roastmeat: 6, logs: 90, bark: 20, fibers: 25, flint: 4, stone: 40, fur: 9, bones: 11, ropes: 5, trees: 150 }))
        g.setRes(r, new D(v));
      for (const r of ['berries', 'meat', 'roastmeat', 'logs', 'bark', 'fibers', 'flint', 'stone', 'fur', 'bones', 'ropes']) g.state.stats['made:' + r] = new D(30);
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(2);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 1 });
    });
    await sleep(900);
    await shot('urzeit-dorf');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'food' }));
    await sleep(700);
    await shot('blatt-nahrung-sorten');
    await clickText('Fleisch früher essen');
    await sleep(400);
    await shot('blatt-nahrung-reihenfolge');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'hunter' }));
    await sleep(700);
    await shot('blatt-jaeger-wald');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'forest' }));
    await sleep(700);
    await shot('blatt-wald');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'campfire' }));
    await sleep(700);
    await shot('blatt-lagerfeuer');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'resources', cat: 'tools' });
    });
    await sleep(900);
    await shot('kategorie-werkplatz');
    // Runde 3, Phase 2.6: „???“-Karte mit Voraussetzungen hinter einem Knopf, Werkplatz-Blatt mit Rezeptgruppen
    // Runde 3, Phase 2.7: „???“ im Baum antippen öffnet das Blatt mit Hinweis
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const t = (g.nodesOfCat.get('tools') ?? []).find((n: any) => !g.isVisible(n.id) && g.isTeased(n.id));
      if (t) s.select({ kind: 'node', id: t.id });
    });
    await sleep(400);
    await shot('karte-gesperrt');
    await clickText('Voraussetzungen');
    await sleep(400);
    await shot('karte-gesperrt-voraussetzungen');
    await page.evaluate(() => { const s = (window as any).__store; s.select({ kind: 'node', id: 'workbench' }); });
    await sleep(700);
    await page.evaluate(() => document.querySelector('.rgroup')?.scrollIntoView({ block: 'start' }));
    await sleep(400);
    await shot('blatt-werkplatz-rezeptgruppen');
  }
  if (scenario === 'banner') {
    await page.evaluate(() => (window as any).__store.showBanner('Bronzezeit', 'Neue Ringe öffnen sich', '#b0793a'));
    await page.evaluate(() => (window as any).__store.emit());
    await sleep(900);
    await shot('banner');
  }
  if (scenario === 'age') {
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      for (const id of ['forester', 'lumberjack', 'sawmill', 'platemill', 'woodstore', 'gatherer', 'hunter', 'stonecollector'])
        g.state.nodes[id] = { tier: 1, level: 3 };
      for (const [r, v] of Object.entries({ plates: 40, food: 140, stone: 80, logs: 30, planks: 40 })) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      s.emit();
    });
    await sleep(600);
    await shot('aufstieg-moeglich');
    await clickText('Dorf und Chronik');
    await sleep(400);
    await shot('dorf-aufstieg');
    await clickText('Handwerk');
    await sleep(200);
    await clickText('Aufsteigen');
    await sleep(800);
    await shot('bronzezeit-dorf');
    await clickText('Rohstoffe');
    await sleep(800);
    await shot('bronzezeit-rohstoffe');
    await clickText('Bronze');
    await sleep(800);
    await shot('bronze-kette');
  }
  // Runde 3, Phase 2.7: Baum-Ansicht – Dorf, Gilden und Kategorien in Epoche 3, 5 und 9, dazu Leistung
  if (scenario === 'baum') {
    const setup = async (age: number) => {
      await page.evaluate((age) => {
        const s = (window as any).__store;
        const g = s.game;
        g.state.age = age;
        g.state.flags.waveSeen = '1';
        // Runde 3, Phase 2.8: je Linie die höchste Stufe dieser Epoche auf Level 3 (frühere Stufen abgelöst)
        for (const n of g.content.nodes)
          if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= age) g.setStage(n.id, g.stagesOf.get(n.id).filter((x: any) => g.epochOf(x.id) <= age).length, 3);
        for (const u of g.content.combat.units) if (u.ring <= age) g.state.army.units[u.id] = { plain: 4, geared: 0 };
        g.recompute();
        g.checkDiscoveries(true);
        s.select(null);
        s.go({ level: 1 });
        s.emit();
      }, age);
      await sleep(900);
    };
    const go = async (route: object, name: string) => {
      await page.evaluate((r) => (window as any).__store.go(r), route as any);
      await sleep(900);
      await shot(name);
    };
    for (const [age, cat, realm] of [[3, 'wood', 'resources'], [5, 'm_infantry', 'military'], [9, 'wood', 'resources']] as const) {
      await setup(age);
      await shot(`e${age}-dorf`);
      await go({ level: 2, realm: 'guilds' }, `e${age}-gilden`);
      await go({ level: 2, realm }, `e${age}-reich-${realm}`);
      await go({ level: 3, realm, cat }, `e${age}-kategorie-${cat}`);
    }
    // Knoten antippen → Knoten-Blatt, Knopf „Übersicht“ unten → Kategorie-Blatt (Runde 3, Phase 6.3: die Mitte geht zurück)
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'u_spear' }));
    await sleep(500);
    await shot('blatt-einheit');
    await page.evaluate(() => (window as any).__store.select(null));
    await go({ level: 3, realm: 'defense', cat: 'def_kern' }, 'verteidigung-baum');
    await page.evaluate(() => (document.querySelector('.tree .treebtn') as HTMLButtonElement).click());
    await sleep(600);
    await shot('blatt-kategorie-mauern');
    // Leistung wie auf dem Handy (CPU ×4 gedrosselt): größter Baum (Gilden in Epoche 9) und Fußtruppen, 30 Neuzeichnungen
    await page.evaluate(() => (window as any).__store.select(null));
    await page.emulateCPUThrottling(4);
    for (const [route, name] of [[{ level: 2, realm: 'guilds' }, 'gilden-leistung'], [{ level: 3, realm: 'military', cat: 'm_infantry' }, 'fusstruppen-alle']] as const) {
    await go(route, name);
    const ms = await page.evaluate(async () => {
      const s = (window as any).__store;
      const n = document.querySelectorAll('.tree .item').length;
      const t0 = performance.now();
      for (let i = 0; i < 30; i++) {
        s.emit();
        await new Promise((r) => requestAnimationFrame(r));
      }
      return { n, per: (performance.now() - t0) / 30 };
    });
    console.log(`Leistung (CPU ×4) ${name}: ${ms.n} Elemente im Baum, ${ms.per.toFixed(1)} ms je Neuzeichnung (inkl. Bild)`);
    }
    await page.emulateCPUThrottling(1);
  }
  if (scenario === 'stufen') {
    // Runde 3, Phase 2.8: Stufen als eigene Knoten – Militär-Zweige (Einheitenlinien) und ein Lager auf Stufe II
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.age = 6;
      g.state.flags.waveSeen = '1';
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 5) g.setStage(n.id, g.stagesOf.get(n.id).filter((x: any) => g.epochOf(x.id) <= 5).length, 5);
      for (const u of g.content.combat.units) if (u.ring <= 6) g.state.army.units[u.id] = { plain: 4, geared: 0 };
      g.setStage('woodstore', 2, 2);
      delete g.state.nodes.woodstore_t3;
      g.recompute();
      g.checkDiscoveries(true);
      s.select(null);
      s.emit();
    });
    await sleep(600);
    for (const cat of ['m_infantry', 'm_ranged', 'm_cavalry', 'm_siege']) {
      await page.evaluate((c) => (window as any).__store.go({ level: 3, realm: 'military', cat: c }), cat);
      await sleep(900);
      await shot(`militaer-${cat}`);
    }
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'wood' }));
    await sleep(900);
    await shot('holz-baum');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'woodstore_t2' }));
    await sleep(600);
    await shot('holzlager-stufe2');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'u_club' }));
    await sleep(600);
    await shot('blatt-keulenkrieger');
  }
  if (scenario === 'lager') {
    // Runde 3, Phase 2.9: Dorf mit Lagerungs-Ast, Wirtschaft (Werkzeuge, Waffenkammer), Forschung Lagerung, Kaserne-II-Blatt
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.age = 3;
      g.state.flags.waveSeen = '1';
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 2 && !n.id.startsWith('lg_')) g.setStage(n.id, g.stagesOf.get(n.id).filter((x: any) => g.epochOf(x.id) <= 2).length, 3);
      for (const r of g.content.research) if (r.ring <= 2) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      g.setStage('b_barracks', 1, 5);
      delete g.state.nodes.b_barracks_t2;
      g.setStage('u_club', 1, 5);
      for (const r of ['logs', 'stone', 'planks', 'blocks', 'ropes', 'food', 'berries', 'fur']) g.setRes(r, g.cap(r) ?? 500);
      g.recompute();
      g.checkDiscoveries(true);
      s.select(null);
      s.go({ level: 1 });
      s.emit();
    });
    await sleep(900);
    await shot('dorf-mit-lagerung');
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'storage' }));
    await sleep(900);
    await shot('reich-lagerung');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'storage', cat: 'st_raw' }));
    await sleep(900);
    await shot('lagerung-rohstofflager');
    await page.evaluate(() => (window as any).__store.go({ level: 2, realm: 'economy' }));
    await sleep(900);
    await shot('reich-wirtschaft');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'economy', cat: 'tools' }));
    await sleep(900);
    await shot('wirtschaft-werkzeuge');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'knowledge', cat: 'r_storage' }));
    await sleep(900);
    await shot('forschung-lagerung');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'buildings', cat: 'b_military' }));
    await sleep(600);
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'b_barracks_t2' }));
    await sleep(600);
    await shot('blatt-kaserne-2');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'u_club' }));
    await sleep(600);
    await shot('blatt-keulenkrieger-weiter');
  }
  if (scenario === 'hilfe') {
    // Runde 3, Phase 3.5: ?-Fenster eines Knotens, „Woher?“ für Wissen und Ruhm, fehlende Kosten → Sprung zur Quelle
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.age = 2;
      g.state.flags.waveSeen = '1';
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 1 && ['food', 'wood', 'stone', 'reed', 'lore', 'tools'].includes(n.category)) g.setStage(n.id, 1, 3);
      for (const r of g.content.research) if (r.ring <= 1) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      g.setStage('sawmill', 1, 1);
      for (const r of g.content.resources) if (g.epochOf(g.makersOf(r.id)[0]?.id ?? 'x') <= 1) g.state.stats['made:' + r.id] = new (g.res('trees').constructor)(50);
      g.recompute();
      g.checkDiscoveries(true);
      const D = g.res('trees').constructor;
      for (const r of ['logs', 'stone', 'ropes', 'planks']) g.setRes(r, new D(5));
      g.state.res.fame = new D(42);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
      s.select({ kind: 'node', id: 'sawmill' });
      s.emit();
    });
    await sleep(800);
    await clickText('Hilfe');
    await sleep(400);
    await shot('knoten-hilfe');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'knowledge' }));
    await sleep(500);
    await shot('woher-wissen');
    await clickText('Hilfe');
    await sleep(400);
    await shot('woher-wissen-hilfe');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'fame' }));
    await sleep(500);
    await clickText('Hilfe');
    await sleep(400);
    await shot('woher-ruhm-hilfe');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'sawmill' }));
    await sleep(500);
    await clickText('fehlt – woher?');
    await sleep(400);
    await page.evaluate(() => document.querySelector('.missing')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('fehlende-kosten');
    const before = await page.evaluate(() => JSON.stringify((window as any).__store.sel));
    await page.evaluate(() => (document.querySelector('.missing button.missrow') as HTMLElement | null)?.click());
    await sleep(800);
    const after = await page.evaluate(() => {
      const s = (window as any).__store;
      return { sel: JSON.stringify(s.sel), visible: s.sel?.kind === 'node' ? s.game.isVisible(s.sel.id) : null };
    });
    console.log('Sprung von fehlenden Kosten:', before, '→', after.sel, after.visible ? '(sichtbar)' : '(NICHT sichtbar)');
    if (after.visible === false) errors.push('Sprung von fehlenden Kosten landet auf unsichtbarem Knoten');
    await shot('sprung-zur-quelle');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
      s.select({ kind: 'cat', id: 'wood' });
    });
    await sleep(600);
    await clickText('Hilfe');
    await sleep(400);
    await shot('kategorie-hilfe');
  }
  if (scenario === 'bauen') {
    // Runde 3, Phase 3.6: Bauschlange oben, Fortschrittsbalken im Baum, Knoten-Blatt im Bau, Rathaus mit Bauarbeitern
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.flags.waveSeen = '1';
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 1 && ['food', 'wood', 'stone', 'reed', 'lore', 'tools'].includes(n.category)) g.setStage(n.id, 1, 2);
      for (const r of g.content.research) if (r.ring <= 1) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      g.state.stats['made:logs'] = new (g.res('trees').constructor)(500);
      g.state.nodes.b_townhall = { tier: 1, level: 1 };
      g.recompute();
      g.checkDiscoveries(true);
      const D = g.res('trees').constructor;
      // zwei Bauarbeiter im Rathaus (einer schon erfahren)
      const rs = g.state.residents;
      for (let i = 0; i < 3; i++) rs.list.push({ id: rs.nextId++, name: ['Ida', 'Bodo', 'Hagen'][i], female: i === 0, at: null, xp: {}, career: [], origin: 'root' });
      rs.list[1].at = 'b_townhall';
      rs.list[1].xp.buildworker = 20;
      rs.list[2].at = 'b_townhall';
      g.recompute();
      for (const id of ['lumberjack', 'gatherer', 'hunter', 'stonecollector']) {
        for (const r of Object.keys(g.buyInfo(id).cost)) g.setRes(r, g.cap(r) ?? new D(1e6));
        g.buy(id);
      }
      g.simulate(25);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'food' });
      s.emit();
    });
    await sleep(900);
    await shot('baum-im-bau');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'gatherer' }));
    await sleep(600);
    await shot('knoten-im-bau');
    await clickText('Bauschlange öffnen');
    await sleep(600);
    await shot('bauschlange');
    await page.evaluate(() => document.querySelector('.builders')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('bauschlange-bauarbeiter');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'buildings', cat: 'b_village' });
      s.select({ kind: 'node', id: 'b_townhall' });
    });
    await sleep(800);
    await page.evaluate(() => document.querySelector('.builders')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('rathaus-bauarbeiter');
    // Schlange voll: Hinweis im Blatt
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      // ein sichtbares Gebäude, dessen Kauf an der vollen Schlange scheitert (Kosten bereitlegen)
      const D = g.res('trees').constructor;
      const n = g.content.nodes.find((x: any) => {
        if (!g.isVisible(x.id) || !g.hasBuildTime(x.id) || g.buildOrder(x.id)) return false;
        for (const r of Object.keys(g.buyInfo(x.id).cost)) g.setRes(r, g.cap(r) ?? new D(1e6));
        return g.buyInfo(x.id).block?.kind === 'queue';
      });
      const c = g.catById.get(n.category);
      s.go({ level: 3, realm: c.realm, cat: c.id });
      s.select({ kind: 'node', id: n.id });
    });
    await sleep(600);
    await page.evaluate(() => [...document.querySelectorAll('.hint')].find((e) => e.textContent!.includes('Bauschlange'))?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('knoten-schlange-voll');
    // Abbrechen im Knoten-Blatt
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'hunter' }));
    await sleep(500);
    await clickText('Abbrechen');
    await sleep(500);
    await shot('abgebrochen');
    const q = await page.evaluate(() => (window as any).__store.game.state.build.queue.map((o: any) => o.id).join(','));
    console.log('Schlange nach Abbruch:', q);
  }
  if (scenario === 'jungstein') {
    // Runde 3, Phase 4: Jungsteinzeit – Produktionslinien im Baum, Rezept-Ampel, levelbare Forschung, Aufstieg mit drei Bedingungen
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.flags.waveSeen = '1';
      g.state.age = 2;
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 1 && !n.maxLevel && ['food', 'wood', 'stone', 'reed', 'lore', 'tools'].includes(n.category)) g.setStage(n.id, 1, 3);
      for (const r of g.content.research) if (r.ring <= 1) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      g.state.research.level = { firemaking: 2, toolmaking: 1, storagepits: 3 };
      g.state.research.done.pottery = 0;
      g.state.flags['research:pottery'] = '1';
      // Jungsteinzeit: Feld, Brunnen, Steinofen, Gerberei, Pferch, Lehmgrube, Brennofen – die Köhlerei fehlt (Holzkohle rot)
      for (const id of ['field', 'well', 'oven', 'tannery', 'claypit', 'brickkiln', 'forester', 'sawmill', 'quarry']) g.state.nodes[id] = { tier: 1, level: 2 };
      g.state.stats['made:coal'] = new D(6);
      g.state.stats['made:clay'] = new D(40);
      g.state.stats['made:grain'] = new D(80);
      g.state.stats['made:food'] = new D(500);
      g.state.stats['made:fur'] = new D(60);
      g.state.stats['made:knowledge'] = new D(80);
      g.state.waves.best = 34;
      g.setRes('grain', new D(30));
      g.setRes('fur', new D(30));
      g.setRes('knowledge', new D(400));
      const rs = g.state.residents;
      for (let i = 0; i < 8; i++) rs.list.push({ id: rs.nextId++, name: ['Ida', 'Bodo', 'Hagen', 'Alma', 'Emil', 'Rosa', 'Kuno', 'Thea'][i], female: i % 2 === 0, at: null, xp: {}, career: i < 4 ? [{ job: ['woodcutter', 'gatherer', 'hunter', 'gatherer'][i], t: 0 }] : [], origin: 'root' });
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(90);
      g.queueResearch('knots');
      g.queueResearch('firemaking');
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'food' });
      s.emit();
    });
    await sleep(1200);
    await shot('nahrung-linien');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'stone' }));
    await sleep(1000);
    await shot('stein-linien');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'brickkiln' }));
    await sleep(700);
    await shot('ampel-brennofen');
    const lights = await page.evaluate(() => [...document.querySelectorAll('.lightchip')].map((e) => e.className + ':' + e.textContent).join(' | '));
    console.log('Ampel:', lights);
    await clickText('Zum ersten fehlenden');
    await sleep(800);
    await shot('ampel-sprung');
    console.log('Sprung zu:', await page.evaluate(() => { const s = (window as any).__store; return JSON.stringify(s.sel) + ' ' + JSON.stringify(s.route); }));
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'knowledge', cat: 'r_stone' });
    });
    await sleep(900);
    await shot('forschung-level');
    await page.evaluate(() => document.querySelector('.rcard.hired')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('forschung-level-karte');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.agereq')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('aufstieg-drei-bedingungen');
    await page.evaluate(() => (window as any).__store.select({ kind: 'settings' }));
    await sleep(600);
    await shot('einstellungen-linien');
    // Linien aus: Baum ohne Linien
    await clickText('Ausblenden');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'resources', cat: 'food' });
    });
    await sleep(900);
    await shot('nahrung-ohne-linien');
    console.log('Linien aus:', await page.evaluate(() => document.querySelectorAll('.tree .flow').length));
    await page.evaluate(() => (window as any).__store.setSettings({ lines: true }));
    // PERF=1: Leistung der Linien messen – CPU 4× gedrosselt (grob ein Mittelklasse-Handy), Bildrate über 5 s
    // und Zeit für das Berechnen der Linien (g.flows), je mit und ohne Linien
    if (process.env.PERF) {
      const cdp = await page.createCDPSession();
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      // als Text, damit tsx keine Hilfsfunktionen (__name) in den Browser-Code schreibt
      const measure = () =>
        page.evaluate(`new Promise((done) => {
          const s = window.__store;
          const t0 = performance.now();
          for (let i = 0; i < 20; i++) s.game.flows('food');
          const flowMs = (performance.now() - t0) / 20;
          const frames = [];
          let last = performance.now();
          const end = last + 5000;
          function f(now) {
            frames.push(now - last);
            last = now;
            if (now < end) return requestAnimationFrame(f);
            frames.sort((a, b) => a - b);
            const avg = frames.reduce((a, b) => a + b, 0) / frames.length;
            done((1000 / avg).toFixed(0) + ' fps, 95 % der Bilder ≤ ' + frames[Math.floor(frames.length * 0.95)].toFixed(0) + ' ms, Linien berechnen ' + flowMs.toFixed(2) + ' ms');
          }
          requestAnimationFrame(f);
        })`);
      for (const lines of [true, false]) {
        await page.evaluate((l) => {
          const s = (window as any).__store;
          s.setSettings({ lines: l });
          s.go({ level: 3, realm: 'resources', cat: 'food' });
          s.emit();
        }, lines);
        await sleep(800);
        console.log(`Leistung (CPU ×4) ${lines ? 'mit' : 'ohne'} Linien:`, await measure());
      }
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await page.evaluate(() => (window as any).__store.setSettings({ lines: true }));
    }
  }
  if (scenario === 'bronze') {
    // Runde 3, Phase 5: Bronzezeit – Verderb, Ochsen verteilen, Energie im Knoten-Blatt, Bronzekette, Aufstieg E4, Bogenschützen
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.flags.waveSeen = '1';
      g.state.age = 3;
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 2 && !n.maxLevel && ['food', 'wood', 'stone', 'reed', 'lore', 'tools', 'herding'].includes(n.category)) g.setStage(n.id, 1, 3);
      for (const r of g.content.research) if (r.ring <= 3) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      for (const id of ['field', 'well', 'quarry', 'claypit', 'flaxfield', 'linenweaver', 'saltworks', 'pickling', 'oxpasture', 'coppermine', 'tinmine', 'smelter', 'granary', 'u_sling', 'b_barracks', 'b_range', 'b_stable']) g.state.nodes[id] = { tier: 1, level: 2 };
      g.state.stats['made:copper'] = new D(200);
      g.state.stats['made:salt'] = new D(30);
      g.state.stats['made:flax'] = new D(40);
      g.state.stats['made:preserved'] = new D(64);
      g.state.waves.best = 96;
      for (const [r, v] of [['meat', 60], ['berries', 40], ['fish', 50], ['grain', 120], ['oxen', 3], ['salt', 12], ['saltmeat', 20], ['linen', 6], ['bronze', 14], ['copper', 30], ['tin', 10], ['flax', 20], ['knowledge', 300]] as const) g.setRes(r, new D(v));
      g.recompute();
      g.checkDiscoveries(true);
      g.simulate(120);
      g.setRes('grain', new D(150));
      g.setEnergy('field', 'ox');
      g.setEnergy('quarry', 'ox');
      g.simulate(2);
      g.recompute();
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'economy', cat: 'energy' });
      s.emit();
    });
    await sleep(1200);
    await shot('energie-baum-leiste');
    await clickText('Verteilen');
    await sleep(800);
    await shot('energie-verteilen');
    await page.evaluate(() => document.querySelector('.en-list')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('energie-verteilen-liste');
    const toggles = await page.evaluate(() => [...document.querySelectorAll('.en-toggle')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; }).join(' '));
    console.log('Schalter (Breite×Höhe):', toggles);
    // Daumen: Ochse vom Steinbruch abziehen, dann Automatik
    await clickText('Ochse für Steinbruch abziehen');
    await sleep(500);
    await shot('energie-abgezogen');
    await clickText('Automatisch verteilen');
    await sleep(500);
    await shot('energie-automatik');
    console.log('Ochsen:', await page.evaluate(() => JSON.stringify((window as any).__store.game.state.energy)));
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'resources', cat: 'food' });
      s.select({ kind: 'node', id: s.game.stageNow('field').id });
    });
    await sleep(900);
    await page.evaluate(() => document.querySelector('.en-node')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('feld-energie-blatt');
    console.log('Energie im Blatt:', await page.evaluate(() => document.querySelector('.en-node')?.textContent));
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'food' }));
    await sleep(800);
    await shot('nahrung-verderb');
    await page.evaluate(() => document.querySelector('.eatorder')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('nahrung-sorten-verderb');
    await page.evaluate(() => (window as any).__store.select({ kind: 'res', id: 'meat' }));
    await sleep(700);
    await shot('fleisch-verderb');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'resources', cat: 'bronze' });
    });
    await sleep(1000);
    await shot('bronze-kette');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: (window as any).__store.game.stageNow('smelter').id }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.pick')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('schmelze-brennstoff');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'military', cat: 'm_ranged' });
    });
    await sleep(1000);
    await shot('schuetzen-bogen-am-schleuderer');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'military', cat: 'm_cavalry' }));
    await sleep(1000);
    await shot('reiterei-spaeher');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.agereq')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('aufstieg-e4');
    console.log('Aufstieg:', await page.evaluate(() => document.querySelector('.agereq')?.parentElement?.textContent?.slice(0, 600)));
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 1 });
    });
    await sleep(900);
    await shot('leiste-gruppen');
  }
  if (scenario === 'festung') {
    // Runde 3, Phase 8: Festung – Reihen-Tabs, Turmplatz mit Typ und Spezialisierung, Schaden nach der Welle, Reparatur
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.flags.waveSeen = '1';
      g.state.age = 4;
      for (const id of ['tw_sling', 'tw_bow', 'tw_stone', 'tw_ballista', 'tw_gate']) g.state.nodes[id] = { tier: 1, level: 1 };
      g.state.nodes.d_wall = { tier: 1, level: 3 };
      for (let i = 1; i <= 8; i++) g.state.nodes['tp_kern_' + i] = { tier: 1, level: i <= 3 ? 4 : 2 };
      g.state.nodes.d_wall2 = { tier: 1, level: 1 };
      g.state.nodes.tp_stadt_1 = { tier: 1, level: 1 };
      for (const id of ['gatherer', 'lumberjack', 'stonecollector', 'hunter']) g.state.nodes[id] = { tier: 1, level: 3 };
      for (const [r, v] of [['logs', 400], ['stone', 400], ['ropes', 60], ['bones', 60], ['arrows', 40], ['planks', 100], ['blocks', 60], ['bronze', 30], ['iron', 20], ['fibers', 40], ['bark', 40], ['fur', 40], ['bread', 4]] as const) g.setRes(r, new D(v));
      g.state.waves.next = 121;
      g.state.waves.best = 120;
      g.setSlotType('tp_kern_2', 'stone');
      g.recompute();
      const sp = g.slotType('tp_kern_1').specs[0];
      for (const [r, v] of Object.entries(sp.cost)) g.setRes(r, new D((v as number) * 2));
      if (!g.buySpec('tp_kern_1', sp.id)) throw new Error('Spezialisierung nicht gekauft: ' + JSON.stringify(g.specInfo('tp_kern_1', sp.id)));
      g.state.fort.dmg = { d_wall: 0.35, tp_kern_3: 0.5, gatherer: 0.25 };
      g.state.waves.last = { wave: 120, won: false, loot: {}, lost: {}, fame: 0, boss: false, fallen: {}, saved: 0, wounded: [], killed: 30, total: 40, damaged: [{ id: 'd_wall', dmg: 0.35, was: 0 }, { id: 'tp_kern_3', dmg: 0.5, was: 0 }, { id: 'gatherer', dmg: 0.25, was: 0 }], ammoShort: { arrows: 6 } };
      g.recompute();
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'defense', cat: 'def_kern' });
      s.emit();
    });
    await sleep(1200);
    await shot('festung-kern-tabs');
    console.log('Tabs (Breite×Höhe):', await page.evaluate(() => [...document.querySelectorAll('.forttab')].map((e) => { const r = e.getBoundingClientRect(); return `${e.textContent} ${Math.round(r.width)}×${Math.round(r.height)}`; }).join(' | ')));
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'tp_kern_1' }));
    await sleep(800);
    await shot('turmplatz-blatt');
    await page.evaluate(() => document.querySelector('.slotblock')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('turmplatz-typ');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'tp_kern_4' }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.slotblock')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('turmplatz-spezialisierung-gesperrt');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'tp_kern_3' }));
    await sleep(800);
    await shot('turm-beschaedigt');
    await clickText('Reparieren');
    await sleep(500);
    await shot('turm-reparatur-laeuft');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'gatherer' }));
    await sleep(800);
    await shot('gebaeude-beschaedigt');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'defense', cat: 'def_stadt' });
    });
    await sleep(1000);
    await shot('festung-stadt');
    await page.evaluate(() => (window as any).__store.select({ kind: 'build' }));
    await sleep(600);
    await shot('bauschlange-reparatur');
    await page.evaluate(() => (window as any).__store.save());
    await page.goto('http://localhost:5199/karte.html');
    await sleep(3000);
    if (!(await page.evaluate(() => !!document.querySelector('.map-waves.open')))) await clickText('Wellen');
    await sleep(800);
    await shot('karte-wellen-tafel-schaeden');
    await clickText('Details');
    await sleep(500);
    await page.evaluate(() => [...document.querySelectorAll('.wp-loot')].pop()?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('karte-schadensbericht');
  }
  if (scenario === 'eisenzeit') {
    // Runde 3, Phase 6: Eisenzeit – Rennofen blockiert (Schlacke voll), Ablassen, Wasserräder, Fuhrwesen, Aufstieg E5
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.flags.waveSeen = '1';
      g.state.age = 4;
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 3 && !n.maxLevel && ['food', 'wood', 'stone', 'reed', 'lore', 'tools', 'herding', 'bronze'].includes(n.category)) g.setStage(n.id, 1, 3);
      for (const r of g.content.research) if (r.ring <= 4) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      // Wegebau erst nach dem Simulieren – sonst nimmt er die Schlacke ab und der Rennofen steht nicht
      for (const id of ['ironmine', 'bloomery', 'forge', 'mill', 'bakery', 'potashworks', 'porters', 'cartwright', 'waterwheel1', 'b_barracks', 'u_spear', 'u_sword']) g.setStage(id, 1, 2);
      for (const [r, v] of [['ironOre', 200], ['coal', 200], ['grain', 200], ['pigIron', 20], ['nails', 60], ['cart', 2], ['road', 30], ['knowledge', 300]] as const) g.setRes(r, new D(v));
      g.state.stats['made:ironOre'] = new D(200);
      g.state.stats['made:pigIron'] = new D(200);
      g.state.waves.best = 120;
      g.state.army.units.sword = { plain: 4, geared: 2 };
      const rs = g.state.residents;
      while (rs.list.length < 10) rs.list.push({ id: rs.nextId++, name: ['Agnes', 'Bodo', 'Clara', 'Dietrich', 'Edda', 'Hagen', 'Ida', 'Kuno', 'Lene', 'Mats'][rs.list.length], female: rs.list.length % 2 === 0, at: null, xp: {} });
      for (const r of rs.list.slice(6, 9)) { r.at = 'porters'; r.fixed = true; }
      g.recompute();
      g.setRes('slag', g.cap('slag'));
      g.checkDiscoveries(true);
      g.simulate(600);
      g.setStage('roadworks', 1, 1);
      g.state.nodes.roadworks.load = 0;
      g.setEnergy('mill', 'water');
      g.recompute();
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'iron' });
      s.emit();
    });
    await sleep(1200);
    await shot('eisen-kette-schlacke');
    console.log('Rennofen:', await page.evaluate(() => JSON.stringify({ limit: (window as any).__store.game.machines.bloomery?.limit, res: (window as any).__store.game.machines.bloomery?.limitRes })));
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'bloomery' }));
    await sleep(800);
    await shot('rennofen-blatt');
    await page.evaluate(() => document.querySelector('[aria-label="Nebenprodukte"]')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('rennofen-ablassen');
    const seg = await page.evaluate(() => [...document.querySelectorAll('[aria-label="Nebenprodukte"] button')].map((e) => { const r = e.getBoundingClientRect(); return `${Math.round(r.width)}×${Math.round(r.height)}`; }).join(' '));
    console.log('Ablass-Knöpfe (Breite×Höhe):', seg);
    await clickText('Ablassen');
    await sleep(500);
    await shot('rennofen-abgelassen');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'forge' }));
    await sleep(800);
    await shot('grobschmiede-blatt');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'economy', cat: 'transport' });
    });
    await sleep(1000);
    await shot('fuhrwesen');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'economy', cat: 'waterpower' }));
    await sleep(1000);
    await shot('wasserkraft');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'resources', cat: 'food' });
      s.select({ kind: 'node', id: s.game.stageNow('mill').id });
    });
    await sleep(900);
    await shot('muehle-blatt');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.agereq')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('aufstieg-e5');
    console.log('Aufstieg:', await page.evaluate(() => document.querySelector('.agereq')?.parentElement?.textContent?.slice(0, 600)));
  }
  if (scenario === 'mittelalter') {
    // Runde 3, Phase 10: Mittelalter und Renaissance – Gestüt, Zimmerei (Teamjob), Windkraft, Druckerei, Forschung mit
    // Büchern, Aufstieg E6/E7
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      g.state.flags.waveSeen = '1';
      g.state.age = 6;
      for (const r of g.content.research) if (r.ring <= 5) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
      for (const id of ['field', 'well', 'mill', 'oatfield', 'stud', 'joiner', 'b_windmill', 'hammerworks', 'steelworks', 'waterwheel1', 'fullingmill', 'papermill', 'inkworks', 'printer', 'glueworks', 'dyegarden', 'b_barracks', 'b_stable', 'u_knight']) g.setStage(id, 1, 2);
      for (const [r, v] of [['oats', 60], ['chaff', 40], ['water', 60], ['logs', 60], ['nails', 100], ['paper', 30], ['ink', 10], ['leather', 20], ['glue', 20], ['books', 3], ['knowledge', 5e4], ['iron', 60], ['coal', 60]] as const) g.setRes(r, new D(v));
      const rs = g.state.residents;
      while (rs.list.length < 12) rs.list.push({ id: rs.nextId++, name: ['Agnes', 'Bodo', 'Clara', 'Dietrich', 'Edda', 'Hagen', 'Ida', 'Kuno', 'Lene', 'Mats', 'Nele', 'Otto'][rs.list.length], female: rs.list.length % 2 === 0, at: null, xp: {} });
      rs.auto = false;
      for (const r of rs.list.slice(0, 3)) { r.at = 'joiner'; r.fixed = true; }
      for (const r of rs.list.slice(3, 5)) { r.at = 'printer'; r.fixed = true; }
      g.state.army.units.knight = { plain: 2, geared: 1 };
      g.state.time = 400;
      g.recompute();
      g.setEnergy('mill', 'wind');
      g.setEnergy('steelworks', 'hammer');
      g.checkDiscoveries(true);
      g.simulate(120);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'horses' });
      s.emit();
    });
    await sleep(1200);
    await shot('gestuet-kette');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'stud' }));
    await sleep(800);
    await shot('gestuet-blatt');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'resources', cat: 'joinery' });
      s.select({ kind: 'node', id: 'joiner' });
    });
    await sleep(900);
    await shot('zimmerei-teamjob');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.select(null);
      s.go({ level: 3, realm: 'economy', cat: 'windpower' });
    });
    await sleep(1000);
    await shot('windkraft');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'economy', cat: 'hammerpower' }));
    await sleep(1000);
    await shot('hammerwerk');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'resources', cat: 'printing' }));
    await sleep(1000);
    await shot('buecher-pulver');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'knowledge', cat: 'r_science' }));
    await sleep(1000);
    await shot('forschung-buecher');
    await page.evaluate(() => (window as any).__store.select({ kind: 'village' }));
    await sleep(800);
    await page.evaluate(() => document.querySelector('.agereq')?.scrollIntoView({ block: 'start' }));
    await sleep(300);
    await shot('aufstieg-e7');
    console.log('Aufstieg:', await page.evaluate(() => document.querySelector('.agereq')?.parentElement?.textContent?.slice(0, 600)));
  }
  if (scenario === 'befoerdern') {
    // Runde 3, Phase 6.3: Einhandbedienung (Mitte zurück, Übersicht/Bewohner unten), Truppen befördern, Miliz-Ränge
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      const D = g.res('trees').constructor;
      s.setSettings({ centerTip: false });
      g.state.flags.waveSeen = '1';
      g.state.age = 4;
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 3 && !n.maxLevel && ['food', 'wood', 'stone', 'reed', 'lore', 'tools'].includes(n.category)) g.setStage(n.id, 1, 3);
      for (const id of ['b_barracks', 'u_club', 'u_spear', 'u_sword', 'm_militia', 'b_hospital']) g.setStage(id, 1, 3);
      g.state.army.units.club = { plain: 4, geared: 2 };
      g.state.army.units.spear = { plain: 3, geared: 1 };
      for (const [r, v] of [['food', 3000], ['bread', 100], ['cloth', 60], ['swords', 10], ['armor', 10], ['bonespear', 20], ['fur', 30], ['arrowheads', 40]] as const) g.setRes(r, new D(v));
      const rs = g.state.residents;
      while (rs.list.length < 8) rs.list.push({ id: rs.nextId++, name: ['Agnes', 'Bodo', 'Clara', 'Dietrich', 'Edda', 'Hagen', 'Ida', 'Kuno'][rs.list.length], female: rs.list.length % 2 === 0, at: null, xp: {} });
      rs.auto = false;
      rs.list.slice(4, 8).forEach((r: any, i: number) => { r.at = 'm_militia'; r.fixed = true; r.battles = [9, 4, 1, 16][i]; r.mrank = [1, 0, 0, 2][i]; });
      g.recompute();
      g.checkDiscoveries(true);
      g.drainEvents();
      s.toasts = [];
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
      s.emit();
    });
    await sleep(1200);
    await shot('kategorie-tipp');
    const btn = await page.evaluate(() => { const b = document.querySelector('.tree .treebtn')!.getBoundingClientRect(); return `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}×${Math.round(b.height)}`; });
    console.log('Übersicht-Knopf (x,y Breite×Höhe):', btn);
    await page.evaluate(() => (document.querySelector('.tree .treebtn') as HTMLButtonElement).click());
    await sleep(700);
    await shot('kategorie-uebersicht');
    await page.evaluate(() => (window as any).__store.select(null));
    await sleep(300);
    await page.evaluate(() => {
      const el = document.querySelector('.tree .center') as SVGGElement;
      const r = el.getBoundingClientRect();
      el.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2 }));
    });
    await sleep(900);
    console.log('Nach Mitte:', await page.evaluate(() => JSON.stringify((window as any).__store.route)));
    await shot('mitte-zurueck-reich');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'guilds', cat: 'g_tree' }));
    await sleep(1000);
    await shot('berufsbaum-bewohner-knopf');
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'u_club' }));
    await sleep(900);
    await page.evaluate(() => document.querySelector('.promo-units')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('einheit-befoerdern');
    await page.evaluate(() => { const b = [...document.querySelectorAll('.promo-units button')] as HTMLButtonElement[]; b.find((x) => x.getAttribute('aria-label')?.includes('befördern') && !x.disabled)?.click(); });
    await sleep(600);
    await page.evaluate(() => document.querySelector('.trainq')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('einheit-befoerdert-schlange');
    console.log('Schlange:', await page.evaluate(() => JSON.stringify((window as any).__store.game.state.army.queue)));
    await page.evaluate(() => (window as any).__store.select({ kind: 'node', id: 'm_militia' }));
    await sleep(900);
    await page.evaluate(() => [...document.querySelectorAll('b')].find((e) => e.textContent === 'Ränge')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('miliz-raenge');
    await page.evaluate(() => (window as any).__store.select({ kind: 'resident', id: (window as any).__store.game.state.residents.list[4].id }));
    await sleep(800);
    await shot('bewohner-miliz-rang');
  }
  if (scenario === 'berufe') {
    // Runde 3, Phase 3: Gilden mit Berufsbaum, Bewohner-Menü mit Filtern, Bewohnerkarte mit Beförderung, Arbeiter im Blatt
    await page.evaluate(() => {
      const s = (window as any).__store;
      const g = s.game;
      g.state.age = 2;
      for (const n of g.content.nodes)
        if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= 2 && ['food', 'wood', 'stone', 'reed', 'lore', 'tools'].includes(n.category)) g.setStage(n.id, 1, 3);
      g.setStage('house', 1, 3);
      g.recompute();
      const D = g.res('trees').constructor;
      g.setRes('food', new D(5000));
      g.state.residents.auto = true;
      // sechs Bewohner mit verschiedenen Ständen
      while (g.state.residents.list.length < 8) {
        const rs = g.state.residents;
        rs.list.push({ id: rs.nextId++, name: ['Frida', 'Dietrich', 'Adelheid', 'Gottfried', 'Karl', 'Grete', 'Minna', 'Ulrich'][rs.list.length], female: rs.list.length % 2 === 0, at: null, xp: {}, career: [], origin: 'root' });
      }
      const L = g.balance.residents.levelMin;
      const [a, b2, c, d, e] = g.state.residents.list;
      a.xp = { woodcutter: L[3] + 5, gatherer: L[0] + 2 }; a.career = [{ job: 'woodcutter', t: 0 }];
      b2.xp = { woodcutter: L[3] + 1, forester: L[1] + 3 }; b2.career = [{ job: 'woodcutter', t: 0 }, { job: 'forester', from: 'woodcutter', t: 100 }];
      c.xp = { gatherer: L[2] + 4, hunter: L[0] + 1 };
      d.xp = { hunter: L[3] + 20 }; d.career = [{ job: 'hunter', t: 0 }];
      e.xp = { gatherer: L[1] + 1 };
      for (const r of g.state.residents.list) r.at = null;
      g.recompute();
      g.checkDiscoveries(true);
      g.drainEvents();
      s.toasts = [];
      (window as any).__ids = [a.id, b2.id];
      s.go({ level: 2, realm: 'guilds' });
      s.emit();
    });
    await sleep(900);
    await shot('reich-gilden');
    await page.evaluate(() => (window as any).__store.go({ level: 3, realm: 'guilds', cat: 'g_tree' }));
    await sleep(900);
    await shot('berufsbaum');
    await page.evaluate(() => (window as any).__store.select({ kind: 'prof', id: 'forester' }));
    await sleep(600);
    await shot('blatt-foerster');
    await page.evaluate(() => (window as any).__store.select({ kind: 'residents' }));
    await sleep(600);
    await shot('bewohner-menue');
    await clickText('Beförderung möglich');
    await sleep(400);
    await shot('bewohner-filter-befoerderung');
    await page.evaluate(() => (window as any).__store.select({ kind: 'resident', id: (window as any).__ids[0] }));
    await sleep(600);
    await shot('bewohnerkarte-befoerdern');
    await page.evaluate(() => document.querySelector('.sheet')?.scrollTo(0, 9999));
    await sleep(300);
    await shot('bewohnerkarte-berufe');
    await page.evaluate(() => (window as any).__store.select({ kind: 'resident', id: (window as any).__ids[1] }));
    await sleep(600);
    await shot('bewohnerkarte-laufbahn');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'guilds', cat: 'g_house' });
    });
    await sleep(900);
    await shot('wohnhaus');
    await page.evaluate(() => {
      const s = (window as any).__store;
      s.go({ level: 3, realm: 'resources', cat: 'wood' });
      s.select({ kind: 'node', id: 'forester' });
    });
    await sleep(700);
    await page.evaluate(() => document.querySelector('.workers')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('blatt-foerster-arbeiter');
  }
  if (scenario === 'karte') {
    // Runde 3, Phase 1.5 & 6.5: realistische Grundlage, Tag/Dämmerung/Nacht, LOD/Nachladen, Sparmodus, Tipp → Knoten
    await page.evaluateOnNewDocument(() => { performance.setResourceTimingBufferSize(1000); });
    const waitMap = async () => {
      await page.waitForFunction(() => Boolean((window as any).__map?.waitReady), { timeout: 60000 });
      await page.evaluate(() => (window as any).__map.waitReady());
      await sleep(300);
    };
    const stats = async () => page.evaluate(() => {
      const r = (window as any).__map.renderer.info.render;
      const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
      let grundB = 0, kiHiB = 0, kiLodB = 0, otherB = 0;
      let kiHiN = 0, kiLodN = 0;
      for (const e of entries) {
        const bytes = e.encodedBodySize || e.transferSize || e.decodedBodySize || 0;
        if (e.name.includes('/models/grund/')) grundB += bytes;
        else if (e.name.includes('/models/ki/lod/')) { kiLodB += bytes; kiLodN++; }
        else if (e.name.includes('/models/ki/') && e.name.endsWith('.glb')) { kiHiB += bytes; kiHiN++; }
        else if (!e.name.includes('/node_modules/')) otherB += bytes;
      }
      return {
        calls: r.calls,
        triangles: r.triangles,
        grundMB: (grundB / 1048576).toFixed(2),
        kiMB: ((kiHiB + kiLodB) / 1048576).toFixed(2),
        kiHiN,
        kiLodN,
        totalMB: ((grundB + kiHiB + kiLodB + otherB) / 1048576).toFixed(2),
      };
    });
    const views = async (name: string, logMetrics = true) => {
      const ringStats: Array<{ ring: string; calls: number; triangles: number }> = [];
      for (const ring of ['kern', 'stadt', 'ring']) {
        await page.evaluate((r) => (window as any).__map.goTo(r, true), ring);
        await page.evaluate(() => (window as any).__map.waitReady());
        await sleep(300);
        await shot(`${name}-${ring}`);
        const s = await page.evaluate(() => {
          const r = (window as any).__map.renderer.info.render;
          return { calls: r.calls, triangles: r.triangles };
        });
        ringStats.push({ ring, ...s });
      }
      if (logMetrics) {
        const st = await stats();
        const perRing = ringStats.map((x) => `${x.ring}=${x.calls} Aufrufe/${Math.round(x.triangles / 1000)}k Tris`).join(', ');
        console.log(`${name}: ${perRing} | geladen: ${st.totalMB} MB (Grund ${st.grundMB} MB, KI ${st.kiMB} MB [${st.kiHiN} LOD0 + ${st.kiLodN} LOD1])`);
      }
    };
    const openMap = async (query: string) => {
      await page.goto(`http://localhost:5199/karte.html?${query}`);
      await waitMap();
    };
    /** Spielstand setzen: Knoten mit [Stufe, Level], Epoche, Bäume-Anteil; Wellen-Tafel eingeklappt für freie Sicht. */
    const setState = async (nodes: Record<string, [number, number]>, age: number, forest = 1) => {
      await page.goto('http://localhost:5199/');
      await sleep(500);
      await page.evaluate((nodes, age, forest) => {
        localStorage.setItem('zeitalter-der-baeume/map-waves-open', '0');
        const s = (window as any).__store;
        if (s.screen !== 'game') s.continueGame();
        const g = s.game;
        g.state.age = age;
        for (const [id, [tier, level]] of Object.entries(nodes)) g.state.nodes[id] = { tier, level };
        g.recompute();
        const D = g.res('trees').constructor;
        g.state.res.trees = new D((g.cap('trees')?.toNumber() ?? 40) * forest);
        s.save();
      }, nodes, age, forest);
    };

    // 1. Früher Stand: Urzeit, einige Gebäude, Palisade L2 mit Holzturm, Wald halb gefällt
    await setState({
      campfire: [1, 2], house: [1, 1], lumberjack: [1, 3], forester: [1, 1], gatherer: [1, 2], hunter: [1, 1],
      stonecollector: [1, 1], reedcutter: [1, 1], woodstore: [1, 1], d_wall: [1, 2], tw_wood: [1, 1], tp_kern_1: [1, 2], b_townhall: [1, 1],
    }, 1, 0.45);
    await openMap('zeit=12&spar=0');
    // Dämmerungszeit dynamisch aus sunTimes (src/ui/daylight.ts), damit es in jeder Jahreszeit goldene Stunde trifft
    const duskHour = await page.evaluate(() => Number(((window as any).__map.daylight.set - 0.16).toFixed(2)));
    await views('karte-frueh-tag');

    // Bestehende Prüfungen: echtes Antippen Lagerfeuer, Fokus Holzfäller, Sprung zum Knoten, „← Karte“
    await page.evaluate(() => (window as any).__map.goTo('kern', true));
    await sleep(400);
    const pos = await page.evaluate(() => (window as any).__map.screenOf('k_fire'));
    if (!pos) throw new Error('Lagerfeuer nicht auf der Karte');
    await page.mouse.click(pos.x, pos.y);
    await sleep(400);
    if (!(await page.$('.map-info:not([hidden])'))) throw new Error('Antippen zeigt keine Infos');
    await shot('karte-frueh-tipp-lagerfeuer');
    await page.evaluate(() => (window as any).__map.focusSlot('r_lumber'));
    await sleep(1000);
    await shot('karte-frueh-tipp-holzfaeller');
    await page.click('.map-go');
    await sleep(1200);
    await shot('karte-sprung-knoten');
    await clickText('← Karte');
    await waitMap();
    await shot('karte-zurueck');

    await openMap(`zeit=${duskHour}&spar=0`);
    await views('karte-frueh-daemmerung', false);
    await openMap('zeit=23&spar=0');
    await views('karte-frueh-nacht', false);

    // 2. Mittlerer Stand: Eisenzeit (Epoche 4), gepflasterte Straßen, Steinmauer III, Türme
    const buildByAge = async (maxAge: number, wallTier: number, wallLvl: number) =>
      page.evaluate((maxAge, wallTier, wallLvl) => {
        const { content } = (window as any).__map;
        const cats = new Map(content.categories.map((c: any) => [c.id, c]));
        const out: Record<string, [number, number]> = {};
        for (const n of content.nodes) {
          const c: any = cats.get(n.category);
          const ep = Math.max(n.ring ?? 0, c.ring);
          if (!['resources', 'buildings', 'faith', 'guilds', 'defense', 'storage'].includes(c.realm) || ep > maxAge) continue;
          out[n.id] = [Math.max(1, maxAge - ep), 2 + ((n.id.length * 7) % 4)];
        }
        out.d_wall = [wallTier, wallLvl];
        return out;
      }, maxAge, wallTier, wallLvl);

    const mid = await buildByAge(4, 3, 5);
    await setState(mid, 4, 0.72);
    await openMap('zeit=12&spar=0');
    await views('karte-mittel-tag');
    await openMap(`zeit=${duskHour}&spar=0`);
    await views('karte-mittel-daemmerung', false);
    await openMap('zeit=23&spar=0');
    await views('karte-mittel-nacht', false);

    // 3. Später Stand: Mittelalter (Epoche 5), Steinmauer IV mit Zinnen und Glocke
    const late = await buildByAge(5, 4, 6);
    await setState(late, 5, 0.85);
    await openMap('zeit=12&spar=0');
    await views('karte-spaet-tag');
    await page.evaluate(() => (window as any).__map.focusSlot('t_kern_1'));
    await sleep(900);
    await shot('karte-spaet-turm');
    await openMap(`zeit=${duskHour}&spar=0`);
    await views('karte-spaet-daemmerung', false);
    await openMap('zeit=23&spar=0');
    await views('karte-spaet-nacht', false);

    // 4. Schwerster Fall: Epoche 10, alles gebaut (Normal + Sparmodus)
    const all = await page.evaluate(() => {
      const { content } = (window as any).__map;
      const out: Record<string, [number, number]> = {};
      for (const n of content.nodes) out[n.id] = [3, 5];
      out.d_wall = [9, 8];
      return out;
    });
    await setState(all, 10, 1);
    await openMap('zeit=12&spar=0');
    await views('karte-alles-tag');
    // Identischen Spielstand neu schreiben, damit Offline-Fortschritt zwischen Normal und Sparmodus die Lager nicht füllt
    await setState(all, 10, 1);
    await openMap('zeit=12&spar=1');
    await views('karte-alles-spar');
  }
  if (scenario === 'karte-bau') {
    // Runde 3, Phase 6.6 Probe: 4 Code-Gebäude (?bau=1) im Nahvergleich mit KI-Modellen und in der Gesamtkarte
    await page.evaluateOnNewDocument(() => { performance.setResourceTimingBufferSize(1000); });
    const mode = process.env.LIGHT ? 'hell' : 'dunkel';
    const rawShot = async (file: string) => {
      await page.screenshot({ path: `${out}/${file}` });
    };
    const waitMap = async () => {
      await page.waitForFunction(() => Boolean((window as any).__map?.waitReady), { timeout: 60000 });
      await page.evaluate(() => (window as any).__map.waitReady());
      await sleep(350);
    };
    const setProbeState = async () => {
      await page.goto('http://localhost:5199/');
      await sleep(500);
      await page.evaluate(() => {
        localStorage.setItem('zeitalter-der-baeume/map-waves-open', '0');
        const s = (window as any).__store;
        if (s.screen !== 'game') s.continueGame();
        const g = s.game;
        g.state.age = 9;
        // Realistische Stadt bis Epoche 9 mit allen Probe-Gebäuden inkl. Kathedrale (w_cathedral) & Dom (w_dome)
        for (const n of g.content.nodes) {
          if (['lumberjack', 'forge', 'w_cathedral', 'w_dome', 'campfire', 'house', 'b_townhall', 'forester', 'sawmill', 'woodstore',
            'gatherer', 'hunter', 'field', 'granary', 'stonecollector', 'quarry', 'mason', 'ironmine', 'bloomery',
            'smelter', 'library', 'temple', 'b_barracks', 'd_wall', 'd_wall2', 'd_wall3', 'tw_wood', 'tp_kern_1',
            'tp_kern_2', 'powerplant', 'refinery', 'siliconworks', 'chipfab', 'fusion'].includes(n.id)) {
            g.state.nodes[n.id] = { tier: 1, level: 3 };
          }
        }
        g.state.nodes.d_wall = { tier: 4, level: 5 };
        g.state.nodes.d_wall2 = { tier: 5, level: 4 };
        g.recompute();
        const D = g.res('trees').constructor;
        g.state.res.trees = new D((g.cap('trees')?.toNumber() ?? 40) * 0.72);
        s.save();
      });
    };
    const aimAtSlot = async (slotId: string, distFactor: number, targetYFrac: number, azDeg = 32, elevDeg = 35) => {
      await page.evaluate((slotId, distFactor, targetYFrac, azDeg, elevDeg) => {
        const m = (window as any).__map;
        const def = m.mapSlots.find((s: any) => s.id === slotId);
        if (!def) throw new Error('Slot nicht gefunden: ' + slotId);
        const p = m.polar(def.angle, def.radius);
        const gy = m.groundY(p.x, p.z);
        const rLen = Math.hypot(p.x, p.z);
        // Vorderseite schaut zur Stadtmitte (-p/r); beim Zentrum k_hall (r=0) zur Hauptstraße im Süden (+Z)
        const fx = rLen > 0.01 ? -p.x / rLen : 0;
        const fz = rLen > 0.01 ? -p.z / rLen : 1;
        // Betrachter-Links beim Blick auf die Vorderseite = (fz, -fx)
        const lx = fz;
        const lz = -fx;
        const az = (azDeg * Math.PI) / 180;
        const el = (elevDeg * Math.PI) / 180;
        const dx = fx * Math.cos(az) + lx * Math.sin(az);
        const dz = fz * Math.cos(az) + lz * Math.sin(az);
        const dist = def.size * distFactor;
        const horiz = dist * Math.cos(el);
        const vert = dist * Math.sin(el);
        const ty = gy + def.size * targetYFrac;
        m.setCamera([p.x + dx * horiz, ty + vert, p.z + dz * horiz], [p.x, ty, p.z]);
      }, slotId, distFactor, targetYFrac, azDeg, elevDeg);
      await page.evaluate(() => (window as any).__map.waitReady());
      await sleep(300);
    };

    const probes = [
      { id: 'holzfaeller', slot: 'r_lumber', dist: 5.9, ty: 0.15, az: -26, el: 36 },
      { id: 'schmiede', slot: 's_forge', dist: 7.2, ty: 0.44, az: -36, el: 32 },
      { id: 'dom', slot: 'r_dome', dist: 8.3, ty: 0.50, az: 32, el: 34 },
      { id: 'rechenzentrum', slot: 'r_datacenter', dist: 7.1, ty: 0.36, az: -34, el: 33 },
    ] as const;

    // ── Lauf-spezifischer Fotodurchlauf (`LAUF=<n>`) für Phase 6.6 Rest ──
    const laufEnv = process.env.LAUF ? Number(process.env.LAUF) : 0;
    if (laufEnv > 0) {
      type LaufSlotSpec = {
        slot: string;
        name: string;
        node: string;
        dist: number;
        ty: number;
        az: number;
        el: number;
        cropTop?: number;
      };
      const LAUF_SPECS: Record<number, { age: number; extraNodes?: string[]; slots: LaufSlotSpec[] }> = {
        1: {
          age: 1,
          extraNodes: ['lumberjack', 'gatherer', 'hunter', 'stonecollector', 'woodstore', 'granary', 'd_wall'],
          slots: [
            { slot: 'k_fire', name: 'Lagerfeuer', node: 'campfire', dist: 5.1, ty: 0.24, az: -42, el: 36, cropTop: 0.29 },
            { slot: 'k_house1', name: 'Wohnhaus', node: 'house', dist: 5.8, ty: 0.24, az: 26, el: 35, cropTop: 0.29 },
            { slot: 'k_townhall', name: 'Rathaus', node: 'b_townhall', dist: 6.0, ty: 0.24, az: 34, el: 35, cropTop: 0.28 },
            { slot: 'k_barracks', name: 'Kaserne', node: 'b_barracks', dist: 6.1, ty: 0.20, az: 32, el: 36, cropTop: 0.28 },
            { slot: 'k_range', name: 'Schießhaus', node: 'b_range', dist: 5.9, ty: 0.20, az: 16, el: 36, cropTop: 0.28 },
            { slot: 'k_camp', name: 'Lager der Krieger', node: 'b_camp', dist: 6.0, ty: 0.22, az: 8, el: 36, cropTop: 0.28 },
          ],
        },
        2: {
          age: 1,
          extraNodes: ['campfire', 'house', 'b_townhall', 'b_barracks', 'b_range', 'b_camp', 'lumberjack', 'd_wall'],
          slots: [
            { slot: 's_toolstore', name: 'Werkzeuglager', node: 'toolstore', dist: 5.8, ty: 0.22, az: 30, el: 35, cropTop: 0.28 },
            { slot: 's_woodstore', name: 'Holzlager', node: 'woodstore', dist: 5.8, ty: 0.22, az: 28, el: 35, cropTop: 0.28 },
            { slot: 's_granary', name: 'Vorratsgrube', node: 'granary', dist: 5.8, ty: 0.22, az: 26, el: 36, cropTop: 0.28 },
            { slot: 's_stonestore', name: 'Steinlager', node: 'stonestore', dist: 5.8, ty: 0.20, az: 28, el: 36, cropTop: 0.28 },
            { slot: 's_reedstore', name: 'Schilflager', node: 'reedstore', dist: 5.8, ty: 0.22, az: 28, el: 35, cropTop: 0.28 },
            { slot: 's_armorystore', name: 'Waffenkammer', node: 'armory_store', dist: 5.8, ty: 0.24, az: 28, el: 35, cropTop: 0.28 },
            { slot: 's_workbench', name: 'Werkplatz', node: 'workbench', dist: 5.6, ty: 0.20, az: 26, el: 36, cropTop: 0.28 },
            { slot: 'r_hunt', name: 'Jagdgrund', node: 'hunter', dist: 5.8, ty: 0.20, az: 24, el: 36, cropTop: 0.28 },
            { slot: 'r_bushes', name: 'Sammelplatz', node: 'gatherer', dist: 5.8, ty: 0.18, az: 24, el: 36, cropTop: 0.28 },
            { slot: 'r_stones', name: 'Steinsammler', node: 'stonecollector', dist: 5.8, ty: 0.20, az: 24, el: 36, cropTop: 0.28 },
            { slot: 'r_reeds', name: 'Schilfsammler', node: 'reedcutter', dist: 5.8, ty: 0.18, az: 24, el: 36, cropTop: 0.28 },
          ],
        },
      };
      const spec = LAUF_SPECS[laufEnv];
      if (!spec) throw new Error(`Unbekannter LAUF=${laufEnv}`);
      const laufDir = `${out}/lauf-${laufEnv}`;
      mkdirSync(laufDir, { recursive: true });
      const onlySlot = process.env.ONLY_SLOT || '';
      const onlySet = onlySlot ? new Set(onlySlot.split(',').map((s) => s.trim()).filter(Boolean)) : null;
      const activeSlots = onlySet ? spec.slots.filter((s) => onlySet.has(s.slot)) : spec.slots;

      const setLaufState = async () => {
        await page.goto('http://localhost:5199/');
        await sleep(450);
        await page.evaluate((cfg) => {
          localStorage.setItem('zeitalter-der-baeume/map-waves-open', '0');
          const s = (window as any).__store;
          if (s.screen !== 'game') s.continueGame();
          const g = s.game;
          g.state.age = cfg.age;
          const wanted = new Set<string>([...cfg.nodes, ...(cfg.extraNodes ?? [])]);
          for (const n of g.content.nodes) {
            if (wanted.has(n.id)) {
              g.state.nodes[n.id] = { tier: 1, level: 3 };
            } else {
              delete g.state.nodes[n.id];
            }
          }
          if (g.state.nodes.d_wall) g.state.nodes.d_wall = { tier: Math.min(cfg.age, 4), level: 2 };
          g.recompute();
          const D = g.res('trees').constructor;
          // Lager halb gefüllt, Wald 72 %
          for (const r of g.content.resources) {
            const cap = g.cap(r.id)?.toNumber() ?? 0;
            if (cap > 0) g.state.res[r.id] = new D(cap * (r.id === 'trees' ? 0.72 : 0.52));
          }
          s.save();
        }, { age: spec.age, nodes: spec.slots.map((x) => x.node), extraNodes: spec.extraNodes ?? [] });
      };

      const laufShot = async (file: string) => {
        await page.screenshot({ path: `${laufDir}/${file}` });
      };

      await setLaufState();

      // 1. Neue Code-Gebäude (?bau=1): Tag & Nacht (bei ONLY_SLOT optional nur Tag für schnelle Runden)
      const tods = process.env.ONLY_DAY ? ([['tag', 12]] as const) : ([['tag', 12], ['nacht', 23]] as const);
      for (const [tod, zeit] of tods) {
        await page.goto(`http://localhost:5199/karte.html?bau=1&zeit=${zeit}&spar=0`);
        await waitMap();

        if (tod === 'tag' && mode === 'dunkel') {
          const measures = await page.evaluate((list, age) => {
            const m = (window as any).__map;
            return list.map((p: any) => {
              const def = m.mapSlots.find((s: any) => s.id === p.slot);
              return { slot: p.slot, name: p.name, size: def?.size, ...(m.measureBauSlot(p.slot, def.size, 3, def.free ?? 0, 1, age) ?? { missing: true }) };
            });
          }, activeSlots, spec.age);
          console.log(`LAUF_${laufEnv}_GEBAEUDE:`, JSON.stringify(measures));
        }

        if (!onlySlot) {
          for (const ring of ['kern', 'stadt', 'ring'] as const) {
            await page.evaluate((r) => (window as any).__map.goTo(r, true), ring);
            await page.evaluate(() => (window as any).__map.waitReady());
            await sleep(280);
            await laufShot(`karte-${ring}-${tod}-${mode}.png`);
            if (tod === 'tag' && mode === 'dunkel') {
              const st = await page.evaluate(() => {
                const r = (window as any).__map.renderer.info.render;
                return { calls: r.calls, triangles: r.triangles };
              });
              console.log(`LAUF_${laufEnv}_KARTE_${ring}:`, JSON.stringify(st));
            }
          }
        }

        for (const p of activeSlots) {
          await aimAtSlot(p.slot, p.dist, p.ty, p.az, p.el);
          await laufShot(`bau-${p.slot}-${tod}-${mode}.png`);
        }
      }

      // 2. KI-Vergleich (?ki=1, Tag, dunkel) + Sammel-Vergleichsbild `lauf-<n>.png`
      if (mode === 'dunkel' && !process.env.SKIP_KI) {
        await setLaufState();
        await page.goto('http://localhost:5199/karte.html?ki=1&zeit=12&spar=0');
        await waitMap();

        if (!onlySlot) {
          for (const ring of ['kern', 'stadt', 'ring'] as const) {
            await page.evaluate((r) => (window as any).__map.goTo(r, true), ring);
            await page.evaluate(() => (window as any).__map.waitReady());
            await sleep(240);
            const st = await page.evaluate(() => {
              const r = (window as any).__map.renderer.info.render;
              return { calls: r.calls, triangles: r.triangles };
            });
            console.log(`KI_LAUF_${laufEnv}_KARTE_${ring}:`, JSON.stringify(st));
          }
        }

        for (const p of activeSlots) {
          await aimAtSlot(p.slot, p.dist, p.ty, p.az, p.el);
          await laufShot(`ki-${p.slot}-tag.png`);
        }

        // Sammel-Vergleichsbild `.tmp/probe-bau/lauf-<n>/lauf-<n>.png`
        if (!onlySlot) {
          const W = 540;
          const H = 540;
          const ROW_HDR = 44;
          const SUB_HDR = 34;
          const GAP = 8;
          const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const fullW = W * 3 + GAP * 2;
          const rowH = ROW_HDR + SUB_HDR + H;
          const totalH = spec.slots.length * rowH + (spec.slots.length - 1) * GAP;
          const titleSvg = (txt: string) => Buffer.from(
            `<svg width="${fullW}" height="${ROW_HDR}" xmlns="http://www.w3.org/2000/svg">` +
            `<rect width="100%" height="100%" fill="#13161b"/>` +
            `<text x="50%" y="30" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="22" font-weight="700" fill="#f3d68a">${escXml(txt)}</text></svg>`,
          );
          const colSvg = (txt: string) => Buffer.from(
            `<svg width="${W}" height="${SUB_HDR}" xmlns="http://www.w3.org/2000/svg">` +
            `<rect width="100%" height="100%" fill="#1e232b"/>` +
            `<text x="50%" y="23" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="16" font-weight="600" fill="#e5eaf0">${escXml(txt)}</text></svg>`,
          );
          const cropShot = async (file: string, topFrac: number) => {
            const meta = await sharp(file).metadata();
            const mw = meta.width ?? 720;
            const mh = meta.height ?? 1560;
            const s = Math.min(mw, mh);
            const top = Math.max(0, Math.min(mh - s, Math.round(mh * topFrac)));
            return sharp(file).extract({ left: Math.floor((mw - s) / 2), top, width: s, height: s }).resize(W, H).toBuffer();
          };
          const ops: Array<{ input: Buffer; left: number; top: number }> = [];
          for (let i = 0; i < spec.slots.length; i++) {
            const p = spec.slots[i];
            const y0 = i * (rowH + GAP);
            const vorlagePath = `${out}/vorlage-${p.slot}.png`;
            const kiPath = `${laufDir}/ki-${p.slot}-tag.png`;
            const bauPath = `${laufDir}/bau-${p.slot}-tag-dunkel.png`;
            const topFrac = p.cropTop ?? 0.28;
            const col1 = await sharp(vorlagePath).resize(W, H, { fit: 'cover' }).toBuffer();
            const col2 = await cropShot(kiPath, topFrac);
            const col3 = await cropShot(bauPath, topFrac);
            ops.push(
              { input: titleSvg(`${p.name} (${p.slot})`), left: 0, top: y0 },
              { input: colSvg('Vorlage (Nano Banana)'), left: 0, top: y0 + ROW_HDR },
              { input: colSvg('KI-Modell (?ki=1)'), left: W + GAP, top: y0 + ROW_HDR },
              { input: colSvg('Neues Ergebnis (?bau=1)'), left: (W + GAP) * 2, top: y0 + ROW_HDR },
              { input: col1, left: 0, top: y0 + ROW_HDR + SUB_HDR },
              { input: col2, left: W + GAP, top: y0 + ROW_HDR + SUB_HDR },
              { input: col3, left: (W + GAP) * 2, top: y0 + ROW_HDR + SUB_HDR },
            );
          }
          await sharp({
            create: { width: fullW, height: totalH, channels: 3, background: '#111418' },
          })
            .composite(ops)
            .png()
            .toFile(`${laufDir}/lauf-${laufEnv}.png`);
        }
      }

      // Lauf-Durchlauf abgeschlossen – Haupt-Probe nicht zusätzlich ausführen
      console.log(`LAUF_${laufEnv}_FERTIG`);
    } else {

    const onlyKathedrale = Boolean(process.env.ONLY_KATHEDRALE);
    const kathCamNah = { dist: 8.05, ty: 0.60, az: 43, el: 32 } as const;
    const kathCamOben = { dist: 7.45, ty: 0.30, az: 41, el: 60 } as const;
    const renderKathedraleE5 = async () => {
      await page.evaluate(() => {
        const m = (window as any).__map;
        const game = new m.Game(m.content);
        game.state.age = 5;
        for (const id of ['lumberjack', 'forge', 'w_cathedral', 'campfire', 'house', 'b_townhall', 'forester', 'sawmill',
          'woodstore', 'gatherer', 'hunter', 'field', 'granary', 'stonecollector', 'quarry', 'mason', 'ironmine',
          'bloomery', 'smelter', 'library', 'temple', 'b_barracks', 'd_wall', 'd_wall2', 'tw_wood', 'tp_kern_1', 'tp_kern_2']) {
          if (game.nodeById.has(id)) game.state.nodes[id] = { tier: 1, level: 3 };
        }
        game.state.nodes.d_wall = { tier: 4, level: 5 };
        game.state.nodes.d_wall2 = { tier: 5, level: 4 };
        game.recompute();
        m.render(m.layoutFromGame(game));
      });
      await page.evaluate(() => (window as any).__map.waitReady());
    };

    await setProbeState();

    // 1. Probe (?bau=1): Tag & Nacht – Nahaufnahmen + Gesamtkarte (Kern/Stadt/Ring)
    for (const [tod, zeit] of [['tag', 12], ['nacht', 23]] as const) {
      await page.goto(`http://localhost:5199/karte.html?bau=1&zeit=${zeit}&spar=0`);
      await waitMap();

      if (tod === 'tag' && mode === 'dunkel') {
        const perBuilding = await page.evaluate((list) => {
          const m = (window as any).__map;
          return list.map((p: any) => {
            const def = m.mapSlots.find((s: any) => s.id === p.slot);
            return { id: p.id, slot: p.slot, ...m.measureBauSlot(p.slot, def.size, 3, def.free ?? 0) };
          });
        }, probes);
        console.log('BAU_GEBAEUDE:', JSON.stringify(perBuilding));
        const kathedraleMeasure = await page.evaluate(() => {
          const m = (window as any).__map;
          const def = m.mapSlots.find((s: any) => s.id === 'r_cathedral');
          return { id: 'kathedrale', slot: 'r_cathedral', age: 5, ...m.measureBauSlot('r_cathedral', def.size, 3, def.free ?? 0, 1, 5) };
        });
        console.log('BAU_KATHEDRALE:', JSON.stringify(kathedraleMeasure));
        const perHallTier = await page.evaluate(() => {
          const m = (window as any).__map;
          const def = m.mapSlots.find((s: any) => s.id === 'k_hall');
          return [1, 2, 3, 4, 5, 6].map((tier) => ({
            tier,
            ...m.measureBauSlot('k_hall', def.size, 1, def.free ?? 0, tier),
          }));
        });
        console.log('BAU_HALLE:', JSON.stringify(perHallTier));
      }

      if (!onlyKathedrale) {
        for (const ring of ['kern', 'stadt', 'ring'] as const) {
          await page.evaluate((r) => (window as any).__map.goTo(r, true), ring);
          await page.evaluate(() => (window as any).__map.waitReady());
          await sleep(300);
          await rawShot(`karte-${ring}-${tod}-${mode}.png`);
          if (tod === 'tag' && mode === 'dunkel') {
            const st = await page.evaluate(() => {
              const r = (window as any).__map.renderer.info.render;
              return { calls: r.calls, triangles: r.triangles };
            });
            console.log(`BAU_KARTE_${ring}:`, JSON.stringify(st));
          }
        }

        // HUD ausblenden für saubere Gebäude-Nahaufnahmen? Nein, echte Kartenansicht zeigen (nur Info-Blatt zu)
        for (const p of probes) {
          await aimAtSlot(p.slot, p.dist, p.ty, p.az, p.el);
          await rawShot(`bau-${p.id}-${tod}-${mode}.png`);
        }

        // Hauptgebäude k_hall: Nahaufnahmen aller 6 Epochenstufen (Epoche per g.state.age = 1..6)
        for (let tier = 1; tier <= 6; tier++) {
          await page.evaluate((age) => {
            const m = (window as any).__map;
            const raw = localStorage.getItem('zeitalter-der-baeume/save');
            const game = new m.Game(m.content);
            if (raw) {
              const parsed = JSON.parse(raw);
              for (const [k, v] of Object.entries(parsed.nodes ?? {})) game.state.nodes[k] = v as any;
            }
            game.state.age = age;
            game.recompute();
            m.render(m.layoutFromGame(game));
          }, tier);
          await page.evaluate(() => (window as any).__map.waitReady());
          await aimAtSlot('k_hall', 7.7, 0.42, 34, 34);
          await rawShot(`bau-halle-${tier}-${tod}-${mode}.png`);
        }
      }

      // Kathedrale r_cathedral (reiner Epoche-5-Spielstand, w_cathedral gebaut): Nahaufnahme (3/4-Vorlagenwinkel) & Draufsicht
      await renderKathedraleE5();
      await aimAtSlot('r_cathedral', kathCamNah.dist, kathCamNah.ty, kathCamNah.az, kathCamNah.el);
      await rawShot(`bau-kathedrale-nah-${tod}-${mode}.png`);
      await aimAtSlot('r_cathedral', kathCamOben.dist, kathCamOben.ty, kathCamOben.az, kathCamOben.el);
      await rawShot(`bau-kathedrale-oben-${tod}-${mode}.png`);

      if (tod === 'tag' && mode === 'dunkel') {
        const resStats = await page.evaluate(() => {
          const entries = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
          let bauB = 0, bauN = 0, grundB = 0, kiB = 0;
          for (const e of entries) {
            const b = e.encodedBodySize || e.transferSize || e.decodedBodySize || 0;
            if (e.name.includes('/models/bau/')) { bauB += b; bauN++; }
            else if (e.name.includes('/models/grund/')) grundB += b;
            else if (e.name.includes('/models/ki/')) kiB += b;
          }
          return { bauMB: +(bauB / 1048576).toFixed(2), bauN, grundMB: +(grundB / 1048576).toFixed(2), kiMB: +(kiB / 1048576).toFixed(2) };
        });
        console.log('BAU_LADEGROESSE:', JSON.stringify(resStats));
      }
    }

    // 2. KI-Vergleich (?ki=1, ohne ?bau=1, Tag, dunkel) aus exakt denselben Kamerapositionen
    if (mode === 'dunkel') {
      await setProbeState();
      await page.goto('http://localhost:5199/karte.html?ki=1&zeit=12&spar=0');
      await waitMap();

      if (!onlyKathedrale) {
        // Rechenzentrum (geplant in Phase 12) im Layout als gebaut einblenden, damit auch ki-rechenzentrum-tag.png erscheint
        await page.evaluate(() => {
          const m = (window as any).__map;
          // Layout aus aktuellem Stand bauen und r_datacenter auf gebaut setzen
          const raw = localStorage.getItem('zeitalter-der-baeume/save');
          const game = new m.Game(m.content);
          if (raw) {
            const parsed = JSON.parse(raw);
            game.state.age = parsed.age ?? 9;
            for (const [k, v] of Object.entries(parsed.nodes ?? {})) game.state.nodes[k] = v as any;
            game.recompute();
          }
          const lay = m.layoutFromGame(game);
          for (const s of lay.slots) {
            if (s.def.id === 'r_datacenter') { s.status = 'built'; s.tier = 1; s.level = 3; }
          }
          m.render(lay);
        });
        await waitMap();

        for (const p of probes) {
          await aimAtSlot(p.slot, p.dist, p.ty, p.az, p.el);
          await rawShot(`ki-${p.id}-tag.png`);
        }

        // Hauptgebäude k_hall im KI-Modus (?ki=1) für alle 6 Epochenstufen aus derselben Kamera
        for (let tier = 1; tier <= 6; tier++) {
          await page.evaluate((age) => {
            const m = (window as any).__map;
            const raw = localStorage.getItem('zeitalter-der-baeume/save');
            const game = new m.Game(m.content);
            if (raw) {
              const parsed = JSON.parse(raw);
              for (const [k, v] of Object.entries(parsed.nodes ?? {})) game.state.nodes[k] = v as any;
            }
            game.state.age = age;
            game.recompute();
            m.render(m.layoutFromGame(game));
          }, tier);
          await page.evaluate(() => (window as any).__map.waitReady());
          await aimAtSlot('k_hall', 7.7, 0.42, 34, 34);
          await rawShot(`ki-halle-${tier}-tag.png`);
        }
      }

      // Kathedrale im KI-Modus (?ki=1, gleicher Epoche-5-Spielstand & exakt gleiche Kamera wie bau-kathedrale-nah)
      await renderKathedraleE5();
      await aimAtSlot('r_cathedral', kathCamNah.dist, kathCamNah.ty, kathCamNah.az, kathCamNah.el);
      await rawShot('ki-kathedrale-tag.png');

      if (!onlyKathedrale) {
        // Vergleich Gesamtkarte ohne ?bau=1 (Epoche 9 wie oben)
        await setProbeState();
        await page.goto('http://localhost:5199/karte.html?ki=1&zeit=12&spar=0');
        await waitMap();
        for (const ring of ['kern', 'stadt', 'ring'] as const) {
          await page.evaluate((r) => (window as any).__map.goTo(r, true), ring);
          await page.evaluate(() => (window as any).__map.waitReady());
          await sleep(250);
          const st = await page.evaluate(() => {
            const r = (window as any).__map.renderer.info.render;
            return { calls: r.calls, triangles: r.triangles };
          });
          console.log(`KI_KARTE_${ring}:`, JSON.stringify(st));
        }
      }

      // 3-Spalten-Vergleichsbilder: Vorlage | KI-Modell (?ki=1) | Neues Ergebnis (?bau=1)
      const hallNames = ['Urzeit', 'Jungsteinzeit', 'Bronzezeit', 'Eisenzeit (Antike)', 'Mittelalter (Pfalz)', 'Renaissance (Palazzo)'];
      const W = 540;
      const H = 540;
      const HEADER = 44;
      const GAP = 8;
      const escXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const headerSvg = (txt: string) => Buffer.from(
        `<svg width="${W}" height="${HEADER}" xmlns="http://www.w3.org/2000/svg">` +
        `<rect width="100%" height="100%" fill="#181b20"/>` +
        `<text x="50%" y="29" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="18" font-weight="600" fill="#eef1f5">${escXml(txt)}</text></svg>`,
      );
      const missingVorlageSvg = (tier: number) => Buffer.from(
        `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">` +
        `<rect width="100%" height="100%" fill="#232830"/>` +
        `<rect x="24" y="24" width="${W - 48}" height="${H - 48}" rx="12" fill="none" stroke="#5a6475" stroke-width="2" stroke-dasharray="10 8"/>` +
        `<text x="50%" y="${H * 0.45}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="28" font-weight="700" fill="#f0c36d">Vorlage fehlt (Limit)</text>` +
        `<text x="50%" y="${H * 0.54}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="17" fill="#c7d0dc">Nano Banana Kontingent erreicht (HTTP 429)</text>` +
        `<text x="50%" y="${H * 0.61}" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="15" fill="#909cab">Stufe ${tier}: ${escXml(hallNames[tier - 1])}</text></svg>`,
      );
      const cropShot = async (file: string, topFrac: number) => {
        const meta = await sharp(file).metadata();
        const mw = meta.width ?? 720;
        const mh = meta.height ?? 1560;
        const s = Math.min(mw, mh);
        const top = Math.max(0, Math.min(mh - s, Math.round(mh * topFrac)));
        return sharp(file).extract({ left: Math.floor((mw - s) / 2), top, width: s, height: s }).resize(W, H).toBuffer();
      };
      if (!onlyKathedrale) {
        for (let tier = 1; tier <= 6; tier++) {
          const vorlagePath = `${out}/vorlage-halle-${tier}.png`;
          const kiPath = `${out}/ki-halle-${tier}-tag.png`;
          const bauPath = `${out}/bau-halle-${tier}-tag-dunkel.png`;
          const topFrac = tier === 6 ? 0.21 : tier === 5 ? 0.24 : 0.29;
          const col1 = existsSync(vorlagePath)
            ? await sharp(vorlagePath).resize(W, H, { fit: 'cover' }).toBuffer()
            : await sharp(missingVorlageSvg(tier)).png().toBuffer();
          const col2 = await cropShot(kiPath, topFrac);
          const col3 = await cropShot(bauPath, topFrac);
          await sharp({
            create: { width: W * 3 + GAP * 2, height: H + HEADER, channels: 3, background: '#181b20' },
          })
            .composite([
              { input: headerSvg(`Vorlage – Stufe ${tier}: ${hallNames[tier - 1]}`), left: 0, top: 0 },
              { input: headerSvg(`KI-Modell (?ki=1, Stufe ${tier})`), left: W + GAP, top: 0 },
              { input: headerSvg(`Neues Ergebnis (?bau=1, Stufe ${tier})`), left: (W + GAP) * 2, top: 0 },
              { input: col1, left: 0, top: HEADER },
              { input: col2, left: W + GAP, top: HEADER },
              { input: col3, left: (W + GAP) * 2, top: HEADER },
            ])
            .png()
            .toFile(`${out}/vergleich-halle-${tier}.png`);
        }
      }

      // 3-Spalten-Vergleichsbild Kathedrale: Vorlage | KI-Modell (?ki=1) | Neues Ergebnis (?bau=1)
      const kathVorlage = `${out}/vorlage-kathedrale.png`;
      const kathKi = `${out}/ki-kathedrale-tag.png`;
      const kathBau = `${out}/bau-kathedrale-nah-tag-dunkel.png`;
      if (existsSync(kathVorlage) && existsSync(kathKi) && existsSync(kathBau)) {
        const col1 = await sharp(kathVorlage).resize(W, H, { fit: 'cover' }).toBuffer();
        const col2 = await cropShot(kathKi, 0.252);
        const col3 = await cropShot(kathBau, 0.252);
        await sharp({
          create: { width: W * 3 + GAP * 2, height: H + HEADER, channels: 3, background: '#181b20' },
        })
          .composite([
            { input: headerSvg('Vorlage – Kathedrale (E5)'), left: 0, top: 0 },
            { input: headerSvg('KI-Modell (?ki=1)'), left: W + GAP, top: 0 },
            { input: headerSvg('Neues Ergebnis (?bau=1)'), left: (W + GAP) * 2, top: 0 },
            { input: col1, left: 0, top: HEADER },
            { input: col2, left: W + GAP, top: HEADER },
            { input: col3, left: (W + GAP) * 2, top: HEADER },
          ])
          .png()
          .toFile(`${out}/vergleich-kathedrale.png`);
      }
    }
    }
  }
} catch (e) {
  errors.push(String(e));
  await shot('fehler');
}

console.log(errors.length ? 'FEHLER:\n' + errors.join('\n') : 'Keine Fehler in der Konsole.');
await browser.close();
await server.close();
process.exit(errors.length ? 1 : 0);
