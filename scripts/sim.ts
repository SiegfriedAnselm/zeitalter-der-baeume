// Bot-Spieler: kauft gierig und berichtet, wann was passiert.
// Aufruf: npm run sim [-- --hours 12 --step 1 --prestige 4]
import { content } from '../src/data';
import { runBot } from '../src/engine/bot';
import { fmtTime } from '../src/engine/num';

const args = process.argv.slice(2);
const arg = (name: string, def: number) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? Number(args[i + 1]) : def;
};
const hours = arg('hours', 12);
const report = runBot(content, { seconds: hours * 3600, step: arg('step', 1), timelineEvery: arg('every', 300), prestigeAtAge: arg('prestige', 0) || undefined });

console.log(`\nSimulation: ${hours} h Spielzeit\n`);
console.log('Meilensteine:');
for (const m of report.milestones) console.log(`  ${fmtTime(m.t).padStart(10)}  ${m.text}`);
console.log('\nZeitalter erreicht:');
for (const a of report.ages) console.log(`  ${fmtTime(a.t).padStart(10)}  Zeitalter ${a.age}: ${a.name}`);
console.log(`\nEnde: Zeitalter ${report.final.age}, ${report.final.levels} Level gesamt, ${report.final.buys} Käufe, beste Welle ${report.final.bestWave}`);
if (report.stalls.length) {
  console.log('\nLängste Wartezeiten ohne Kauf:');
  for (const s of report.stalls) console.log(`  ${fmtTime(s.from).padStart(10)}  ${fmtTime(s.length).padStart(10)} gewartet – nächster Kauf: ${s.next}`);
}
if (args.includes('--timeline')) {
  console.log('\nZeitleiste:');
  for (const e of report.timeline) console.log(`  ${fmtTime(e.t).padStart(10)}  Z${e.age} L${String(e.levels).padStart(3)}  ${e.res}`);
}
// Ziele Phase 1 (UMBAU-PLAN.md): Start der Holz-Kette und Zeitalter 2
const t = (v: number | undefined) => (v === undefined ? 'nie' : fmtTime(v));
const firstBuy = (id: string, tier: number, level: number) => report.buyLog.find((b) => b.id === id && b.tier === tier && b.level >= level)?.t;
const age2 = report.ages.find((a) => a.age === 2)?.t;
const early = report.allStalls.filter((s) => s.from < Math.min(age2 ?? 1800, 1800));
const longest = early.reduce((m, s) => Math.max(m, s.length), 0);
const check = (ok: boolean) => (ok ? '✓' : '✗');
const planks = report.firstMade.planks;
const forester5 = firstBuy('forester', 1, 5);
const plates = report.firstMade.plates;
console.log('\nZiele Phase 1:');
console.log(`  ${check(planks !== undefined && planks >= 180 && planks <= 300)} erste Bretter nach ${t(planks)} (Ziel 3–5 min)`);
console.log(`  ${check(forester5 !== undefined && forester5 >= 25 * 60 && forester5 <= 60 * 60)} Förster I auf Level 5 nach ${t(forester5)} (Ziel 25–60 min, Level 4–5 brauchen Nahrung und Steine)`);
console.log(`  ${check(plates !== undefined && plates >= 660 && plates <= 1200)} erste Platten nach ${t(plates)} (Ziel etwa 15 min)`);
console.log(`  ${check(longest <= 180)} längster Stillstand in den ersten 30 min: ${fmtTime(longest)} (Ziel höchstens 2–3 min)`);
console.log(`  ${check(age2 === undefined || age2 >= 1200)} Zeitalter 2 nach ${t(age2)} (nicht vor 20 min; Zielzeit etwa 20 h ab Phase 8)`);

// Ziele Phase 2: Tiere und Bronzezeit
console.log('\nPhase 2 – Weide:');
for (const r of ['wool', 'cloth', 'feathers', 'leather']) {
  const name = content.resources.find((x) => x.id === r)!.name;
  const at = report.firstMade[r];
  const rel = at !== undefined && age2 !== undefined ? ` (${fmtTime(at - age2)} nach Zeitalter 2)` : '';
  console.log(`  ${check(at !== undefined)} erste ${name} nach ${t(at)}${rel}`);
}

// Phase 3: Gegenstände
console.log('\nPhase 3 – Schilf und Gegenstände:');
for (const r of ['reed', 'ropes', 'arrowheads', 'arrows', 'bows', 'armor', 'swords']) {
  const name = content.resources.find((x) => x.id === r)!.name;
  const at = report.firstMade[r];
  console.log(`  ${check(at !== undefined)} erste ${name} nach ${t(at)}`);
}
const sawL2 = report.buyLog.find((b) => b.id === 'sawmill' && b.tier === 1 && b.level === 2)?.t;
console.log(`  ${check(sawL2 !== undefined && report.firstMade.ropes !== undefined && report.firstMade.ropes <= sawL2)} Seile vor Sägewerk Level 2 (${t(sawL2)})`);

// Phase 4: Gilden
console.log('\nPhase 4 – Gilden:');
const pct = (v: number) => `${Math.round(v * 100)} %`;
console.log(`  Leerlauf durch fehlende Bewohner: ${pct(report.slotTime.total ? report.slotTime.empty / report.slotTime.total : 0)} aller Arbeitsplatz-Zeit`);
for (const r of report.residents.filter((_, i, a) => i % 3 === 0 || i === a.length - 1))
  console.log(`  ${t(r.t).padStart(12)}  ${String(r.count).padStart(3)} Bewohner, ${String(r.working).padStart(3)} arbeiten, leer ${pct(r.emptyShare).padStart(5)}, Fähigkeit Ø ×${r.avgSkill.toFixed(2)}`);

const bronze = report.ageRes[2];
if (bronze) {
  const name = (r: string) => content.resources.find((x) => x.id === r)?.name ?? r;
  const share = (v: number) => Math.round((v / bronze.time) * 100);
  // dauerhaft am Limit: mindestens 75 % der Zeit voll; dauerhaft fehlend: mindestens 50 % der Zeit fast leer UND blockiert Käufe
  const capped = Object.entries(bronze.cap).filter(([, v]) => share(v) >= 75).sort((a, b) => b[1] - a[1]);
  const lacking = Object.entries(bronze.empty)
    .map(([r, v]) => [r, Math.min(v, bronze.missing[r] ?? 0)] as const)
    .filter(([, v]) => share(v) >= 50)
    .sort((a, b) => b[1] - a[1]);
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ');
  console.log(`  Bronzezeit (${fmtTime(bronze.time)}):`);
  console.log(`  ${check(capped.length === 0)} dauerhaft am Lagerlimit (≥ 75 % der Zeit): ${capped.map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ') || 'nichts'}`);
  console.log(`  ${check(lacking.length === 0)} dauerhaft fehlend (≥ 50 % fast leer und Käufe blockiert): ${lacking.map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ') || 'nichts'}`);
  console.log(`    zur Info – Zeit am Limit: ${top(bronze.cap)}`);
  console.log(`    zur Info – Zeit fast leer: ${top(bronze.empty)}`);
}

console.log('\nBestände am Ende:');
for (const [r, v] of report.final.resources) console.log(`  ${r.padEnd(16)} ${v}`);
