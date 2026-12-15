// Bot-Spieler: kauft gierig und berichtet, wann was passiert.
// Aufruf: npm run sim [-- --hours 12 --step 1 --prestige 4]
import { content } from '../src/data';
import { noveltyGap, runBot } from '../src/engine/bot';
import { Game } from '../src/engine/game';
import { D, fmt, fmtTime } from '../src/engine/num';
import { deserialize, serialize } from '../src/engine/state';
import { residentMarks } from '../src/engine/residents';
const resName = (r: string) => content.resources.find((x) => x.id === r)?.name ?? r;

const args = process.argv.slice(2);
const arg = (name: string, def: number) => {
  const i = args.indexOf('--' + name);
  return i >= 0 ? Number(args[i + 1]) : def;
};
const hours = arg('hours', 12);
let phase10Last: Game | undefined;
const report = runBot(content, { seconds: hours * 3600, step: arg('step', 1), timelineEvery: arg('every', 300), prestigeAtAge: arg('prestige', 0) || undefined });

console.log(`\nSimulation: ${hours} h Spielzeit\n`);
console.log('Meilensteine:');
for (const m of report.milestones) console.log(`  ${fmtTime(m.t).padStart(10)}  ${m.text}`);
console.log('\nEpochen erreicht:');
for (const a of report.ages) console.log(`  ${fmtTime(a.t).padStart(10)}  Epoche ${a.age}: ${a.name}`);
console.log(`\nEnde: Epoche ${report.final.age}, ${report.final.levels} Level gesamt, ${report.final.buys} Käufe, beste Welle ${report.final.bestWave}`);
if (report.stalls.length) {
  console.log('\nLängste Wartezeiten ohne Kauf:');
  for (const s of report.stalls) console.log(`  ${fmtTime(s.from).padStart(10)}  ${fmtTime(s.length).padStart(10)} gewartet – nächster Kauf: ${s.next}`);
}
if (args.includes('--timeline')) {
  console.log('\nZeitleiste:');
  for (const e of report.timeline) console.log(`  ${fmtTime(e.t).padStart(10)}  Z${e.age} L${String(e.levels).padStart(3)}  ${e.res}`);
}
// Start der Holz-Kette. Keine Zielzeiten mehr (UMBAU-PLAN.md Abschnitt 2): Zeiten nur zur Info, geprüft wird der Stillstand.
const t = (v: number | undefined) => (v === undefined ? 'nie' : fmtTime(v));
const firstBuy = (id: string, tier: number, level: number) => report.buyLog.find((b) => b.id === id && b.tier === tier && b.level >= level)?.t;
const age2 = report.ages.find((a) => a.age === 2)?.t;
const early = report.allStalls.filter((s) => s.from < Math.min(age2 ?? 1800, 1800));
const longest = early.reduce((m, s) => Math.max(m, s.length), 0);
const check = (ok: boolean) => (ok ? '✓' : '✗');
const planks = report.firstMade.planks;
const forester5 = firstBuy('forester', 1, 5);
const plates = report.firstMade.plates;
console.log('\nStart (Zeiten nur zur Info):');
console.log(`     erste Bretter nach ${t(planks)}`);
console.log(`     Förster I auf Level 5 nach ${t(forester5)}`);
console.log(`     erste Platten nach ${t(plates)}`);
console.log(`  ${check(longest <= 180)} längster Stillstand in den ersten 30 min: ${fmtTime(longest)} (Ziel höchstens 2–3 min)`);
console.log(`     Zeitalter 2 nach ${t(age2)}`);

// Runde 3, Phase 1: 10 Epochen, „jede Minute etwas Neues“ und Stillstand (UMBAU-PLAN 3)
console.log('\nRunde 3 – Phase 1 (Gerüst):');
for (const a of content.ages) {
  const at = report.ages.find((x) => x.age === a.n)?.t;
  if (a.n > 1) console.log(`     Epoche ${String(a.n).padStart(2)} ${a.name.padEnd(36)} ${a.locked ? 'gesperrt (kommt später)' : t(at)}`);
}
const nov = noveltyGap(report, Math.min(3600, hours * 3600));
console.log(`  ${check(nov.length <= 60)} längste Strecke ohne Neuigkeit in der ersten Stunde: ${fmtTime(nov.length)} ab ${fmtTime(nov.from)} (Ziel: jede Minute etwas Neues)`);
{
  const old = noveltyGap(report, Math.min(3600, hours * 3600), false);
  console.log(`     ohne Bewohner-Ereignisse (Hauptberuf, Beförderung) gezählt: ${fmtTime(old.length)} ab ${fmtTime(old.from)}`);
}
// Runde 3, Phase 3: Berufe und Berufslinien
{
  const g = report.game!;
  const list = g.state.residents.list;
  const mains = report.milestones.filter((m) => m.text.startsWith('Hauptberuf:'));
  const promos = report.milestones.filter((m) => m.text.startsWith('befördert:'));
  console.log('\nPhase 3 – Berufe:');
  console.log(`     erster Hauptberuf nach ${t(mains[0]?.t)}, 4 Hauptberufe nach ${t(mains[3]?.t)} (Meilenstein E1 → E2 ab Phase 4)`);
  console.log(`     erste Beförderung nach ${t(promos[0]?.t)} (${promos[0]?.text.slice(11) ?? '–'}), insgesamt ${promos.length}`);
  const byJob = new Map<string, number>();
  for (const r of list) {
    const m = r.career?.[r.career.length - 1]?.job;
    const k = m ? content.professions.find((p) => p.id === m)!.name : 'ohne Hauptberuf';
    byJob.set(k, (byJob.get(k) ?? 0) + 1);
  }
  console.log(`     Ende: ${list.length} Bewohner – ${[...byJob].map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const lv = report.residentLevels.length;
  console.log(`     Bewohner-Level-Aufstiege: ${lv}`);
}
// Runde 3, Phase 3.6: Bauzeiten und Bauarbeiter – längste Bauzeit je Epoche (Epoche des Knotens)
{
  const g = report.game!;
  console.log('\nPhase 3.6 – Bauen:');
  const done = report.builds.filter((b) => b.end !== undefined);
  console.log(`     Bauaufträge: ${report.builds.length}, fertig ${done.length}, am Ende im Bau ${g.state.build.queue.length}`);
  for (let e = 1; e <= 10; e++) {
    const list = done.filter((b) => b.epoch === e);
    if (!list.length) continue;
    const nominal = list.reduce((m, b) => (b.total > m.total ? b : m));
    const real = list.reduce((m, b) => (b.end! - b.start > m.end! - m.start ? b : m));
    const sum = list.reduce((x, b) => x + (b.end! - b.start), 0);
    console.log(
      `     Epoche ${String(e).padStart(2)}: ${String(list.length).padStart(3)} Bauten · längste Bauzeit ${fmtTime(nominal.total)} (${g.nodeName(nominal.id)} L${nominal.level}) · längster Auftrag bis fertig ${fmtTime(real.end! - real.start)} (${g.nodeName(real.id)} L${real.level}, mit Warten) · Ø ${fmtTime(sum / list.length)}`,
    );
  }
  const crew = report.builders;
  const firstBuilder = crew.find((x) => x.n > 0)?.t;
  console.log(`     erster Bauarbeiter nach ${t(firstBuilder)}; Bauarbeiter je Stunde: ${crew.filter((_x, i) => i % 6 === 5).map((x) => x.n).join(' · ') || '–'}`);
}
const idle30 = report.idle.filter((s) => s.from < 1800).reduce((m, s) => Math.max(m, s.length), 0);
const idleLater = report.idle.filter((s) => s.from >= 1800).reduce((m, s) => Math.max(m, s.length), 0);
console.log(`  ${check(idle30 <= 180)} längster Stillstand (nichts bezahlbar) in den ersten 30 min: ${fmtTime(idle30)} (Ziel höchstens 2–3 min)`);
console.log(`  ${check(idleLater <= 300)} längster Stillstand danach: ${fmtTime(idleLater)} (Ziel höchstens 5 min)`);

// Ziele Phase 2: Tiere und Bronzezeit
// Runde 3, Phase 4: Aufstieg – welche der drei Bedingungen war zuletzt erfüllt; Versorgung mit Holz und Schilf
console.log('\nPhase 4 – Aufstieg und Versorgung:');
for (const [n, c] of Object.entries(report.ageConds)) {
  const parts = [['Wellenziel', c.wave], ['Tribut', c.tribute], ['Meilenstein', c.milestone]] as const;
  const last = [...parts].filter((x) => x[1] !== undefined).sort((a, b) => b[1]! - a[1]!)[0];
  console.log(`     Epoche ${n}: ${parts.map(([k, v]) => `${k} ${t(v)}`).join(', ')}${last && parts.every((x) => x[1] !== undefined) ? ` – zuletzt: ${last[0]}` : ''}`);
}
for (const [res, per] of Object.entries(report.supply)) {
  for (const [a, e] of Object.entries(per)) {
    if (Number(a) > 4 || !e.total) continue; // Runde 3, Phase 6: auch Epoche 4
    const pct = (x: number) => `${Math.round((x / e.total) * 100)} %`;
    console.log(`     ${resName(res).padEnd(8)} Epoche ${a}: leer ${pct(e.empty)}, voll ${pct(e.full)} der Zeit, Bestand ${Math.round(e.start)} → ${Math.round(e.end)}`);
  }
}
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
// Runde 3, Phase 2.6: Aufstiegs-Bewohner kosten 80–90 % der Lager – wie lange dauert das Volllaufen?
{
  const marks = residentMarks(new Game(content));
  console.log('  Aufstiegs-Bewohner (Lager fast volllaufen lassen):');
  for (const [e, m] of marks) {
    const buy = report.residentBuys.find((x) => x.n === m);
    if (!buy) {
      console.log(`    E${e}: Bewohner ${m} – nicht erreicht`);
      continue;
    }
    const prev = report.residentBuys.find((x) => x.n === m - 1);
    const cost = Object.entries(buy.cost).map(([r, v]) => `${fmt(D(v))} ${resName(r)}`).join(', ');
    console.log(`    E${e}: Bewohner ${m} nach ${t(buy.t)}, ${prev ? `${t(buy.t - prev.t)} nach dem vorigen` : 'erster'} – ${cost}`);
  }
}

// Phase 4b: Verflechtung (VERFLECHTUNG.md 8)
console.log('\nPhase 4b – Verflechtung:');
const age3 = report.ages.find((a) => a.age === 3)?.t;
console.log(`     Epoche 2 nach ${t(age2)}`);
console.log(`     Epoche 3 nach ${t(age3)}${age2 !== undefined && age3 !== undefined ? ` (${fmtTime(age3 - age2)} nach Epoche 2)` : ''}`);
const until = age3 ?? hours * 3600;
const idle = report.idle.filter((s) => s.from < until);
const worstIdle = idle.reduce((m, s) => (s.length > m.length ? s : m), { from: 0, length: 0 });
console.log(`  ${check(worstIdle.length <= 300)} längster Stillstand (nichts bezahlbar) bis Epoche 3: ${fmtTime(worstIdle.length)} ab ${fmtTime(worstIdle.from)} (Ziel höchstens 5 min)`);
console.log(`     davon über 5 min: ${idle.filter((s) => s.length > 300).length}`);
const worst = report.allStalls.filter((s) => s.from < until).reduce((m, s) => (s.length > m.length ? s : m), { from: 0, length: 0, next: '–' });
const over5 = report.allStalls.filter((s) => s.from < until && s.length > 300);
console.log(`     zur Info – längste Wartezeit des Bots ohne Kauf (er spart gezielt): ${fmtTime(worst.length)} ab ${fmtTime(worst.from)} (${worst.next}), über 5 min: ${over5.length}`);
const { condLabel } = await import('./simlabels');
const gates = Object.entries(report.gateBlock).sort((a, b) => b[1] - a[1]).slice(0, 10);
console.log('  Hürden, die am längsten blockiert haben:');
for (const [k, v] of gates) console.log(`    ${fmtTime(v).padStart(12)}  ${condLabel(JSON.parse(k))}`);
console.log('  Kaufoptionen über die Zeit (sinnvoll, d. h. nur Rohstoffe fehlen / sichtbar und nicht ausgereizt):');
const opts = report.options.filter((_, i, a) => i % 12 === 0 || i === a.length - 1);
console.log('    ' + opts.map((o) => `${fmtTime(o.t)}: ${o.affordable}/${o.open}`).join(' · '));
const after1h = report.options.filter((o) => o.t >= 3600);
const few = after1h.filter((o) => o.affordable < 4).length;
console.log(`  ${check(few === 0)} Zeitpunkte ab 1 h mit weniger als 4 sinnvollen Kaufoptionen: ${few} von ${after1h.length}`);

// ageRes[n] = Zeit IN Epoche n. Bis Phase 4 stand hier „Bronzezeit“ für ageRes[2] – das war die Jungsteinzeit.
for (const [ageN, bronze] of [[2, report.ageRes[2]], [3, report.ageRes[3]]] as const) {
  if (!bronze) continue;
  const name = (r: string) => content.resources.find((x) => x.id === r)?.name ?? r;
  const share = (v: number) => Math.round((v / bronze.time) * 100);
  // dauerhaft am Limit: mindestens 75 % der Zeit voll; dauerhaft fehlend: mindestens 50 % der Zeit fast leer UND blockiert Käufe
  const capped = Object.entries(bronze.cap).filter(([, v]) => share(v) >= 75).sort((a, b) => b[1] - a[1]);
  const lacking = Object.entries(bronze.empty)
    .map(([r, v]) => [r, Math.min(v, bronze.missing[r] ?? 0)] as const)
    .filter(([, v]) => share(v) >= 50)
    .sort((a, b) => b[1] - a[1]);
  const top = (o: Record<string, number>) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ');
  console.log(`  ${content.ages.find((x) => x.n === ageN)?.name} (${fmtTime(bronze.time)}):`);
  console.log(`  ${check(capped.length === 0)} dauerhaft am Lagerlimit (≥ 75 % der Zeit): ${capped.map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ') || 'nichts'}`);
  console.log(`  ${check(lacking.length === 0)} dauerhaft fehlend (≥ 50 % fast leer und Käufe blockiert): ${lacking.map(([r, v]) => `${name(r)} ${share(v)} %`).join(', ') || 'nichts'}`);
  console.log(`    zur Info – Zeit am Limit: ${top(bronze.cap)}`);
  console.log(`    zur Info – Zeit fast leer: ${top(bronze.empty)}`);
}

// Runde 3, Phase 5: Bronzezeit – Verderb, Energie, Konservieren, Aufstieg E3→E4
{
  const g = report.game!;
  console.log('\nRunde 3, Phase 5 – Verderb und Energie:');
  const spoiled = Object.keys(g.state.stats).filter((k) => k.startsWith('spoiled:')).map((k) => [k.slice(8), g.stat(k).toNumber()] as const).sort((a, b) => b[1] - a[1]);
  console.log(`     verdorben: ${spoiled.map(([r, v]) => `${resName(r)} ${Math.round(v)}`).join(', ') || 'nichts'} → ${resName('spoiled')} gesammelt ${Math.round(g.stat('made:spoiled').toNumber())}`);
  console.log(`     konserviert (haltbare Nahrung hergestellt): ${Math.round(g.stat('made:preserved').toNumber())}, Pökelfleisch ${Math.round(g.stat('made:saltmeat').toNumber())}`);
  for (const k of g.energyKinds()) {
    console.log(`     Energie ${k.name}: ${g.energySupply(k.id)} ${k.units}, ${g.energizedCount(k.id)} Gebäude mit Energie (${g.energyUsers(k.id).map((n) => g.baseName(n)).join(', ') || '–'}), Versorgung ${Math.round(g.energyRatio(k.id) * 100)} %`);
  }
  const e4 = report.ageConds[4];
  const first = (r: string) => report.firstMade[r];
  for (const r of ['bronze', 'salt', 'saltmeat', 'oxen', 'flax', 'linen', 'bronzespear', 'spoiled'])
    console.log(`  ${check(first(r) !== undefined)} erste ${resName(r)} nach ${t(first(r))}`);
  const age4 = report.ages.find((a) => a.age === 4)?.t;
  console.log(`  ${check(!!e4 && e4.wave !== undefined && e4.tribute !== undefined && e4.milestone !== undefined)} Epoche 4: Wellenziel ${t(e4?.wave)}, Tribut ${t(e4?.tribute)}, Meilenstein ${t(e4?.milestone)}, erreicht ${t(age4)}`);
  if (!args.includes('--one')) {
    const h = Math.min(hours, 12);
    const off = runBot(content, { seconds: h * 3600, energy: 'off' });
    const a = (r: typeof report, n: number) => r.ages.find((x) => x.age === n)?.t;
    console.log(`  Zwei Bots (${h} h): mit Ochsen verteilen gegen ohne – Level ${[...report.timeline].reverse().find((x) => x.t <= h * 3600)?.levels ?? '–'} gegen ${off.final.levels}, Epoche 3 ${t(a(report, 3))} gegen ${t(a(off, 3))}, Meilenstein E4 ${t(report.ageConds[4]?.milestone)} gegen ${t(off.ageConds[4]?.milestone)}`);
  }
}

// Runde 3, Phase 6: Eisenzeit – Nebenprodukte, Wasserkraft, Logistik. Der 12-h-Lauf erreicht Epoche 4 meist nicht;
// deshalb startet hier ein eigener Lauf vom Endstand des Haupt-Bots, auf Epoche 4 gesetzt (Wellenziel als erfüllt),
// und zwei Bots vergleichen: „Wasser verteilen + ablassen“ gegen „ohne Energie-Automatik, nie ablassen“.
{
  const h6 = Math.min(arg('e4hours', 6), 24);
  const startE4 = () => {
    const st = deserialize(serialize(report.game!.state), content);
    if (st.age < 4) st.age = 4;
    return new Game(content, st);
  };
  const a = runBot(content, { seconds: h6 * 3600, game: startE4() });
  const g = a.game!;
  console.log(`\nRunde 3, Phase 6 – Eisenzeit (eigener Lauf ${h6} h ab Epoche 4):`);
  const made = (r: string) => Math.round(g.stat('made:' + r).toNumber());
  console.log(`     hergestellt: ${['pigIron', 'iron', 'nails', 'lead', 'leadpipe', 'flour', 'bread', 'smokedmeat', 'potash', 'cart', 'road', 'swords'].map((r) => `${resName(r)} ${made(r)}`).join(', ')}`);
  console.log(`     abgelassen: ${['slag', 'chaff', 'ash'].map((r) => `${resName(r)} ${Math.round(g.stat('dumped:' + r).toNumber())}`).join(', ')}`);
  const l = g.logi;
  console.log(`     Logistik: ${l.carriers} Träger, ${l.carts} Karren, Straßen +${Math.round(l.roads * 100)} %, ${l.demand} Gebäude brauchen Träger → Lieferung ${Math.round(l.factor * 100)} %`);
  console.log(`     Wasserkraft: ${g.energySupply('water')} Antriebe, ${g.energyUsers('water').map((n) => g.baseName(n)).join(', ') || '–'}`);
  for (const r of ['logs', 'reed']) {
    const e = a.supply[r]?.[4];
    if (e?.total) console.log(`     ${resName(r).padEnd(8)} Epoche 4: leer ${Math.round((e.empty / e.total) * 100)} %, voll ${Math.round((e.full / e.total) * 100)} % der Zeit`);
  }
  const e5 = a.ageConds[5];
  // nur Stillstand nach dem Start in Epoche 4 (der Lauf führt die Zeit des Haupt-Bots fort)
  const t0 = report.game!.state.time;
  const idleOf = (r: typeof report) => r.idle.filter((x) => x.from >= t0).reduce((m, x) => Math.max(m, x.length), 0);
  console.log(`  ${check(made('iron') > 0 && made('bread') > 0)} Eisenbarren und Brot kommen an`);
  console.log(`  ${check(idleOf(a) <= 300)} längster Stillstand in Epoche 4: ${fmtTime(idleOf(a))}`);
  console.log(`     Epoche 5: Tribut ${t(e5?.tribute)}, Meilenstein ${t(e5?.milestone)}, erreicht ${t(a.ages.find((x) => x.age === 5)?.t)}; Truppen: ${Object.entries(g.state.army.units).map(([u, x]) => `${u} ${x.plain + x.geared}`).join(', ')}`);
  if (!args.includes('--one')) {
    const b = runBot(content, { seconds: h6 * 3600, game: startE4(), energy: 'off', dump: 'off', fortSpec: 1 });
    const gb = b.game!;
    console.log(`  Zwei Bots (${h6} h ab Epoche 4): „Wasser verteilen + ablassen“ gegen „keine Energie-Automatik, nie ablassen“`);
    console.log(`     verteilen: Level ${a.final.levels}, Eisenbarren ${made('iron')}, Brot ${made('bread')}, längster Stillstand ${fmtTime(idleOf(a))}`);
    console.log(`     ohne:      Level ${b.final.levels}, Eisenbarren ${Math.round(gb.stat('made:iron').toNumber())}, Brot ${Math.round(gb.stat('made:bread').toNumber())}, längster Stillstand ${fmtTime(idleOf(b))}`);
    console.log(`  ${check(idleOf(b) <= 300 && gb.stat('made:iron').gt(0))} beide Wege spielbar`);
  }
  // Runde 3, Phase 6.3: Bewohner gegen Arbeitsplätze je Epoche (Haupt-Lauf für Epoche 1–3, eigener Lauf für Epoche 4)
  console.log('\nRunde 3, Phase 6.3 – Bewohner zu Arbeitsplätzen je Epoche (Schnitt über die Epoche · Endstand):');
  const rows: typeof report.slotsByAge = { ...report.slotsByAge, ...Object.fromEntries(Object.entries(a.slotsByAge).filter(([k]) => Number(k) >= 4)) };
  for (const [age, x] of Object.entries(rows)) {
    const avg = (v: number) => Math.round(v / x.samples);
    console.log(`     Epoche ${age}: ${avg(x.residents)} Bewohner / ${avg(x.slots)} Plätze (besetzt ${avg(x.filled)}, ${Math.round((x.filled / Math.max(1, x.slots)) * 100)} %) · Ende ${x.last.residents} / ${x.last.slots}`);
  }
  // Truppen befördern und Miliz-Ränge (Bot nutzt beides)
  console.log(`     Beförderungen Truppen: ${Math.round(g.stat('army.promoted').toNumber())} (Epoche 4), entlassen ${Math.round(g.stat('army.dismissed').toNumber())}`);
  // Runde 3, Phase 8: Festung – Turmplätze, Typen, Spezialisierungen, Munition, Schäden und Reparaturen
  console.log('\nRunde 3, Phase 8 – Festung (Haupt-Lauf · Lauf ab Epoche 4):');
  for (const [name, gg] of [['Haupt-Lauf', report.game!], ['ab Epoche 4', g]] as const) {
    const slots = gg.slotNodes().filter((n) => gg.isBuilt(n.id));
    const types: Record<string, number> = {};
    for (const n of slots) {
      const k = (gg.slotType(n.id)?.name ?? '?') + (gg.slotSpec(n.id) ? ` (${gg.slotSpec(n.id)!.name})` : '');
      types[k] = (types[k] ?? 0) + 1;
    }
    const ammo = Object.entries(gg.state.stats).filter(([k]) => k.startsWith('ammo:')).map(([k, v]) => `${resName(k.slice(5))} ${Math.round(v.toNumber())}`);
    const n = (k: string) => Math.round(gg.stat(k).toNumber());
    console.log(`     ${name}: ${slots.length} Turmplätze gebaut (${Object.entries(types).map(([k, v]) => `${v}× ${k}`).join(', ') || '–'})`);
    console.log(`        Munition verbraucht: ${ammo.join(', ') || '–'} · Schäden ${n('fort.damaged')}, Reparaturen ${n('fort.repairs')}, Spezialisierungen ${n('fort.specs')}, jetzt beschädigt ${gg.damaged().length}`);
    console.log(`        Mauern: ${gg.fortWalls().map((w) => `${gg.nodeName(w.node)} ${Math.round(w.hp)}/${Math.round(w.max)}`).join(', ')}`);
  }

  // Runde 3, Phase 10: Mittelalter und Renaissance – eigene Läufe ab Epoche 5 (vom Endstand des Eisenzeit-Laufs) und ab
  // Epoche 6 (vom Endstand des Epoche-5-Laufs); zwei Bots: mit und ohne Energie-Automatik (Wind, Hammer, Pumpe) – beide
  // lassen Schlacke ab, sonst misst der Vergleich nur die volle Halde
  const h10 = Math.min(arg('e5hours', 6), 24);
  for (const age of [5, 6]) {
    const base = age === 5 ? g : phase10Last!;
    const startAt = () => {
      const st = deserialize(serialize(base.state), content);
      if (st.age < age) st.age = age;
      return new Game(content, st);
    };
    const t1 = base.state.time;
    const r1 = runBot(content, { seconds: h10 * 3600, game: startAt() });
    const g1 = r1.game!;
    phase10Last = g1;
    const made = (gg: Game, r: string) => Math.round(gg.stat('made:' + r).toNumber());
    const idle = (r: typeof report) => r.idle.filter((x) => x.from >= t1).reduce((m, x) => Math.max(m, x.length), 0);
    const goods = age === 5
      ? ['oats', 'horse', 'manure', 'fulledcloth', 'dyedcloth', 'glue', 'beams', 'lime', 'mortar', 'sand', 'bell', 'steel', 'steeltool', 'chainmail', 'pikes', 'longbow', 'crossbow', 'pitch']
      : ['hardcoal', 'castiron', 'glass', 'lens', 'paper', 'ink', 'books', 'saltpeter', 'sulfur', 'gunpowder', 'musket', 'musketballs', 'cannons', 'cannonballs', 'halberd', 'cuirass'];
    console.log(`\nRunde 3, Phase 10 – Epoche ${age} (eigener Lauf ${h10} h ab Epoche ${age}):`);
    console.log(`     hergestellt: ${goods.map((r) => `${resName(r)} ${made(g1, r)}`).join(', ')}`);
    console.log(`     abgelassen: ${['slag', 'manure', 'ash', 'chaff'].map((r) => `${resName(r)} ${Math.round(g1.stat('dumped:' + r).toNumber())}`).join(', ')}`);
    console.log(`     Energie: ${['water', 'wind', 'hammer', 'pump'].map((k) => `${k} ${g1.energyUsers(k).length}/${g1.energySupply(k)}`).join(', ')} · Teamjobs voll besetzt ${g1.teamsAtWork()}`);
    console.log(`     Forschung mit Büchern: ${Math.round(g1.stat('research.books').toNumber())} Level, Bücher ausgegeben ${Math.round(g1.stat('spent:books').toNumber())}`);
    const next = r1.ageConds[age + 1];
    console.log(`     Epoche ${age + 1}: Tribut ${t(next?.tribute)}, Meilenstein ${t(next?.milestone)}, erreicht ${t(r1.ages.find((x) => x.age === age + 1)?.t)}; Truppen: ${Object.entries(g1.state.army.units).map(([u, x]) => `${u} ${x.plain + x.geared}`).join(', ')}`);
    console.log(`  ${check(idle(r1) <= 300)} längster Stillstand in Epoche ${age}: ${fmtTime(idle(r1))}`);
    if (!args.includes('--one')) {
      const r2 = runBot(content, { seconds: h10 * 3600, game: startAt(), energy: 'off' });
      const g2 = r2.game!;
      const key = age === 5 ? 'steel' : 'paper';
      console.log(`  Zwei Bots: „Energie verteilen“ Level ${r1.final.levels}, ${resName(key)} ${made(g1, key)}, Stillstand ${fmtTime(idle(r1))} · „ohne Energie-Automatik“ Level ${r2.final.levels}, ${resName(key)} ${made(g2, key)}, Stillstand ${fmtTime(idle(r2))}`);
      console.log(`  ${check(idle(r2) <= 300 && made(g2, key) > 0)} beide Wege spielbar`);
    }
  }
}

// Stillstand über die ganze Simulation (UMBAU-PLAN 3: nach den ersten 30 min höchstens 5 min)
{
  const all = report.idle.filter((x) => x.from >= 1800);
  const worstAll = all.reduce((m, x) => (x.length > m.length ? x : m), { from: 0, length: 0 });
  console.log(`\n${check(worstAll.length <= 300)} längster Stillstand nach 30 min (ganze Simulation): ${fmtTime(worstAll.length)} ab ${fmtTime(worstAll.from)} (Ziel höchstens 5 min), über 5 min: ${all.filter((x) => x.length > 300).length}`);
}

// Phase 4c: Werkzeuge als einzelne Güter
{
  const { toolPhaseReport } = await import('./simlabels');
  console.log('\nPhase 4c – Werkzeuge:');
  for (const line of toolPhaseReport(report)) console.log('  ' + line);
  if (!args.includes('--one')) {
    const cheapHours = Math.min(hours, 12);
    const cheap = runBot(content, { seconds: cheapHours * 3600, tools: 'cheap' });
    const a = (r: typeof report, n: number) => r.ages.find((x) => x.age === n)?.t;
    const idleOf = (r: typeof report) => r.idle.filter((x) => x.from >= 1800).reduce((m, x) => Math.max(m, x.length), 0);
    console.log(`  Zwei Bots (${cheapHours} h): „bestes Werkzeug“ (Automatik) gegen „immer das billige Werkzeug“`);
    console.log(`     Automatik: Epoche 2 ${t(a(report, 2))}, Epoche 3 ${t(a(report, 3))}, Level nach ${cheapHours} h: ${[...report.timeline].reverse().find((x) => x.t <= cheapHours * 3600)?.levels ?? '–'}`);
    console.log(`     billig:    Epoche 2 ${t(a(cheap, 2))}, Epoche 3 ${t(a(cheap, 3))}, Level nach ${cheapHours} h: ${cheap.final.levels}`);
    console.log(`  ${check(a(cheap, 2) !== undefined && idleOf(cheap) <= 300)} beide Wege spielbar (billig: längster Stillstand ${fmtTime(idleOf(cheap))})`);
    for (const line of toolPhaseReport(cheap)) console.log('     billig – ' + line);
  }
}

// Phase 5: Militär – zwei Strategien (wenige ausgerüstete Berufssoldaten gegen Miliz + viele billige Soldaten)
{
  const { militiaStats, troop } = await import('../src/engine/army');
  const a = (r: typeof report, n: number) => r.ages.find((x) => x.age === n)?.t;
  const idleOf = (r: typeof report) => r.idle.filter((x) => x.from >= 1800).reduce((m, x) => Math.max(m, x.length), 0);
  const armyLine = (r: typeof report) => {
    const g = r.game!;
    const troops = content.combat.units
      .map((u) => [u.name, troop(g, u.id)] as const)
      .filter(([, x]) => x.plain + x.geared > 0)
      .map(([n, x]) => `${n} ${x.plain + x.geared}${x.geared ? ` (${x.geared} ausgerüstet)` : ''}`)
      .join(', ');
    const m = militiaStats(g);
    return `Truppen: ${troops || 'keine'} · Miliz ${m.count} (Erfahrung ×${m.skill.toFixed(2)}) · ausgebildet ${g.stat('trained').toNumber()}, gefallen ${g.stat('army.dead').toNumber()}`;
  };
  console.log('\nPhase 5 – Militär:');
  console.log(`  Standard-Bot („Berufssoldaten“): ${armyLine(report)}, beste Welle ${report.final.bestWave}`);
  if (!args.includes('--one')) {
    const h = Math.min(hours, 12);
    const pro = runBot(content, { seconds: h * 3600, army: 'pro' });
    const mil = runBot(content, { seconds: h * 3600, army: 'militia' });
    console.log(`  Zwei Bots (${h} h): „wenige, gut ausgerüstete Berufssoldaten“ gegen „Miliz + viele billige Soldaten“`);
    for (const [label, r] of [['Berufssoldaten', pro], ['Miliz + billig ', mil]] as const) {
      console.log(`     ${label}: Epoche 2 ${t(a(r, 2))}, Epoche 3 ${t(a(r, 3))}, Level ${r.final.levels}, beste Welle ${r.final.bestWave}, längster Stillstand ${fmtTime(idleOf(r))}`);
      console.log(`        ${armyLine(r)}`);
      // Runde 3, Phase 6.3: Miliz-Ränge und Truppen-Beförderungen
      const gr = r.game!;
      const ranks = gr.state.residents.list.filter((x) => (x.mrank ?? 0) > 0).length;
      console.log(`        Miliz-Ränge vergeben ${Math.round(gr.stat('militia.ranks').toNumber())} (${ranks} Bewohner mit Rang, meiste Wellen ${Math.max(0, ...gr.state.residents.list.map((x) => x.battles ?? 0))}), Truppen befördert ${Math.round(gr.stat('army.promoted').toNumber())}`);
    }
    const ok = (r: typeof report) => a(r, 2) !== undefined && idleOf(r) <= 300 && r.final.bestWave >= 10;
    console.log(`  ${check(ok(pro) && ok(mil))} beide Wege spielbar (Epoche 2 erreicht, Stillstand höchstens 5 min, mindestens Welle 10)`);
  }
}

// Runde 3, Phase 2: zwei echte Wahlen der Urzeit, je mit zwei unterschiedlich gewichteten Bots
if (!args.includes('--one')) {
  const a = (r: typeof report, n: number) => r.ages.find((x) => x.age === n)?.t;
  const idle30 = (r: typeof report) => r.idle.filter((x) => x.from < 1800).reduce((m, x) => Math.max(m, x.length), 0);
  const made = (r: typeof report, at: number, ids: string[]) => {
    const tl = [...r.timeline].reverse().find((x) => x.t <= at);
    const g = r.game!;
    void tl;
    return ids
      .map((id) => (g.nodeById.has(id) ? `${g.nodeName(id)} L${g.totalLevelsOf(id)}` : `${content.resources.find((x) => x.id === id)?.name ?? id} ${Math.round(g.stat('made:' + id).toNumber())}`))
      .join(', ');
  };
  const h = 1;
  const pairs: Array<[string, [string, Record<string, number>], [string, Record<string, number>], string[]]> = [
    [
      'Nahrung: Jagd oder Sammeln',
      ['Jäger-Dorf ', { hunter: 0.5, campfire: 0.7, b_barracks: 0.7, gatherer: 1.5, granary: 1.5 }],
      ['Sammler-Dorf', { gatherer: 0.5, reedcutter: 0.7, granary: 0.7, hunter: 1.5, b_barracks: 1.5 }],
      ['hunter', 'gatherer', 'meat', 'berries', 'fur', 'roastmeat'],
    ],
    [
      'Feuerstein: Werkzeug oder Waffen',
      ['Werkzeug    ', { workbench: 0.5, toolstore: 0.6, lumberjack: 0.7, d_wall: 1.5, b_range: 2, u_sling: 2, trap_pits: 1.5 }],
      ['Waffen      ', { d_wall: 0.5, b_range: 0.4, u_sling: 0.4, trap_pits: 0.5, g_weapon_m: 0.6, toolstore: 1.5 }],
      ['workbench', 'd_wall', 'b_range', 'stoneaxe', 'arrowheads'],
    ],
  ];
  console.log(`\nRunde 3, Phase 2 – zwei echte Wahlen (je zwei Bots, ${h} h):`);
  for (const [title, [l1, p1], [l2, p2], show] of pairs) {
    console.log(`  ${title}`);
    const rs = [runBot(content, { seconds: h * 3600, prefer: p1 }), runBot(content, { seconds: h * 3600, prefer: p2 })];
    rs.forEach((r, i) =>
      console.log(`     ${[l1, l2][i]}: Epoche 2 ${t(a(r, 2))}, Level ${r.final.levels}, beste Welle ${r.final.bestWave}, Stillstand (30 min) ${fmtTime(idle30(r))} · ${made(r, h * 3600, show)}`),
    );
    const ok = rs.every((r) => idle30(r) <= 180);
    console.log(`  ${check(ok)} beide spielbar (Stillstand in den ersten 30 min höchstens 3 min)`);
  }
}

console.log('\nBestände am Ende:');
for (const [r, v] of report.final.resources) console.log(`  ${r.padEnd(16)} ${v}`);
