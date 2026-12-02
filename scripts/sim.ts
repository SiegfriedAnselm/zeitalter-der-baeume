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
console.log('\nBestände am Ende:');
for (const [r, v] of report.final.resources) console.log(`  ${r.padEnd(16)} ${v}`);
