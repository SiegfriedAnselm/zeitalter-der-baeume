import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import {
  assign,
  autoAssign,
  buyResident,
  residentBlock,
  residentCap,
  residentCost,
  jobLevel,
  skillOf,
  slotsOf,
  woundResidents,
  workInfo,
} from '../src/engine/residents';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
import { applyOffline, offlineEfficiency } from '../src/engine/save';

const b = content.balance.residents;
/**
 * Leistung eines leeren Platzes (Runde 3, Phase 2): 15 %, die Start-Tätigkeiten 50 %. Runde 3, Phase 3: je Glied statt je
 * Beruf (der Förster ist jetzt ein eigener Beruf, leer aber weiter 50 % wie vorher).
 */
const empty = (node: string) => b.unstaffedNodes?.[node] ?? b.unstaffed;

function withFood(g: Game, food = 1e6) {
  g.state.nodes.granary = { tier: 1, level: 5 };
  g.recompute();
  g.setRes('food', D(Math.min(food, g.cap('food')!.toNumber())));
}

describe('Phase 4: Bewohner kaufen', () => {
  // Runde 3, Phase 2.6: Statt ×costGrowth steigen die Kosten auf die Lager-Marken der Epochen zu (Spieltest 0.8.0)
  it('neues Spiel: ein Gratis-Bewohner, jeder weitere teurer, Nahrung – mit Stoff auch Stoff', () => {
    const g = new Game(content);
    expect(g.state.residents.list.length).toBe(1);
    expect(residentCost(g).food.toNumber()).toBe(Math.ceil(b.cost.food));
    withFood(g);
    expect(buyResident(g)).not.toBeNull();
    expect(residentCost(g).food.toNumber()).toBeGreaterThan(b.cost.food);
    expect(residentCost(g).cloth).toBeUndefined();
    g.state.stats['made:cloth'] = D(1);
    const cl = b.extraCost.find((x) => x.cost.cloth)!;
    expect(residentCost(g).cloth.toNumber()).toBeGreaterThan(cl.cost.cloth);
    // Grundpreis: Bewohner 2 = 10 Nahrung
    expect(b.cost.food).toBe(10);
  });

  // Runde 3, Phase 3: Wohnhaus ohne Obergrenze, Platz je Level steigend (+5, +6, +7 …) statt immer +5
  it('Platzgrenze: Grundwert, Wohnhaus +5, +6, +7 …', () => {
    const g = new Game(content);
    withFood(g);
    expect(residentCap(g)).toBe(b.baseCap);
    while (g.state.residents.list.length < b.baseCap) expect(buyResident(g)).not.toBeNull();
    expect(residentBlock(g)).toEqual({ kind: 'cap' });
    expect(buyResident(g)).toBeNull();
    g.state.nodes.house = { tier: 1, level: 3 };
    g.recompute();
    expect(residentCap(g)).toBe(b.baseCap + 5 + 6 + 7);
    expect(buyResident(g)).not.toBeNull();
  });

  it('Namen und Geschlecht kommen aus dem gespeicherten Zufallsgenerator (reproduzierbar)', () => {
    const run = () => {
      const g = new Game(content);
      withFood(g);
      for (let i = 0; i < 6; i++) buyResident(g);
      return g.state.residents.list.map((r) => `${r.name}/${r.female ? 'w' : 'm'}`);
    };
    const a = run();
    expect(run()).toEqual(a);
    expect(new Set(a).size).toBe(a.length); // keine doppelten Namen
    for (const r of new Game(content).state.residents.list)
      expect([...content.names.female, ...content.names.male]).toContain(r.name);
    // Der Zustand liegt im Spielstand: nach Laden geht die Folge gleich weiter
    const g = new Game(content);
    withFood(g);
    buyResident(g);
    const copy = new Game(content, deserialize(serialize(g.state), content));
    expect(buyResident(copy)!.name).toBe(buyResident(g)!.name);
  });
});

describe('Phase 4: Arbeitsplätze und Rechnung', () => {
  it('ohne Bewohner nur die Grundleistung, mit Anfänger ×1, Stufe II hat zwei Plätze', () => {
    const g = new Game(content);
    g.state.residents.auto = false;
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.recompute();
    expect(slotsOf(g, 'forester')).toBe(1);
    expect(workInfo(g, 'forester').factor).toBeCloseTo(empty('forester'));
    // Runde 3, Phase 4: Der Förster gießt Setzlinge – 5 Gänge/min zu je 2 Bäumen (vorher 10 Bäume/min als Abbau)
    expect(g.machines.forester.max.toNumber() * 60).toBeCloseTo(5 * empty('forester'));
    const r = g.state.residents.list[0];
    expect(assign(g, r.id, 'forester')).toBe(true);
    g.recompute();
    expect(workInfo(g, 'forester').factor).toBeCloseTo(1);
    expect(g.machines.forester.max.toNumber() * 60).toBeCloseTo(5);
    // Runde 3, Phase 2.8: Stufe II ist ein eigener Knoten, der Bewohner wandert mit
    g.setStage('forester', 2, 1);
    g.recompute();
    expect(slotsOf(g, 'forester_t2')).toBe(2);
    expect(slotsOf(g, 'forester')).toBe(0);
    expect(workInfo(g, 'forester_t2').factor).toBeCloseTo((1 + empty('forester')) / 2);
  });

  // Runde 3, Phase 2 (Plan 2.7): leere Gebäude 15 % statt 65 %, die Startberufe Jäger, Sammler und Holzfäller 50 %
  it('leere Plätze: 15 % (z. B. Lagerfeuer, Werkplatz), Startberufe Jäger, Sammler, Holzfäller 50 %', () => {
    expect(b.unstaffed).toBe(0.15);
    // Runde 3, Phase 3: je Glied – dieselben Glieder wie früher über die Berufe Jäger, Sammler und Holzfäller
    // Runde 3, Phase 4: dazu Brunnen und Lehmgrube (Wasser und Lehm dürfen ohne Bewohner nicht versiegen)
    expect(b.unstaffedNodes).toEqual({ hunter: 0.5, gatherer: 0.5, lumberjack: 0.5, forester: 0.5, stonecollector: 0.5, reedcutter: 0.5, well: 0.5, claypit: 0.5 });
    const g = new Game(content);
    g.state.residents.auto = false;
    for (const id of ['campfire', 'workbench', 'hunter', 'gatherer', 'lumberjack']) g.state.nodes[id] = { tier: 1, level: 1 };
    g.recompute();
    expect(workInfo(g, 'campfire').factor).toBeCloseTo(0.15);
    expect(workInfo(g, 'workbench').factor).toBeCloseTo(0.15);
    for (const id of ['hunter', 'gatherer', 'lumberjack']) expect(workInfo(g, id).factor, id).toBeCloseTo(0.5);
    // Die Leistung folgt: Sammler leer 3 statt 6 Beeren je Minute
    expect(g.machines.gatherer.max.toNumber() * 60).toBeCloseTo(3);
  });

  // Runde 3, Phase 3: Der Förster ist ein eigener Beruf (Beförderung aus dem Holzfäller); Leistung nach Bewohner-Level
  it('Grundrate × Beruf × Bewohner (Beispiel aus B.5: Gilde Level 3 = ×1,45)', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.guild_forester = { tier: 1, level: 3 };
    const r = g.state.residents.list[0];
    r.at = 'forester';
    r.career = [{ job: 'woodcutter', t: 0 }, { job: 'forester', from: 'woodcutter', t: 0 }];
    r.xp.forester = b.levelMin[3]; // 0.9.11: Erfahrung für Level 5 aus der Tabelle (vorher fest 120 = zwei Stunden)
    g.recompute();
    const w = workInfo(g, 'forester');
    expect(w.jobMult).toBeCloseTo(1.45);
    expect(w.avgSkill).toBeCloseTo(skillOf(g, r, 'forester'));
    expect(w.avgSkill).toBeCloseTo(b.levelMult[4]);
    expect(g.machines.forester.max.toNumber() * 60).toBeCloseTo(5 * 1.45 * w.avgSkill);
  });

  it('nur so viele Bewohner wie Plätze; vom Spieler Eingeteilte versetzt die Automatik nicht', () => {
    const g = new Game(content);
    withFood(g);
    g.state.residents.auto = false;
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.recompute();
    const a = g.state.residents.list[0];
    const bb = buyResident(g)!;
    expect(assign(g, a.id, 'forester')).toBe(true);
    expect(assign(g, bb.id, 'forester')).toBe(false); // nur ein Platz
    expect(a.fixed).toBe(true);
    g.state.residents.auto = true;
    g.net.trees = 1; // Wald wächst (Überschuss)
    autoAssign(g);
    expect(a.at).toBe('forester');
    expect(bb.at).toBe('lumberjack'); // der freie Bewohner kommt auf den leeren Platz
  });

  // Runde 3, Phase 2: Start mit dem Holzfäller (gratis) statt dem Förster
  it('Automatik: Bewohner wandert vom Lieferanten mit Überschuss zum neuen Verarbeiter (Startverteilung)', () => {
    const g = new Game(content);
    expect(g.buy('lumberjack')).toBe(true);
    expect(g.state.residents.list[0].at).toBe('lumberjack');
    g.simulate(60);
    expect(g.buy('gatherer')).toBe(true);
    g.finishBuilds(); // Runde 3, Phase 3.6: Bauzeit
    // Der Gratis-Bewohner bleibt beim Holzfäller, der Sammler arbeitet leer mit 50 %
    expect(g.state.residents.list[0].at).toBe('lumberjack');
    expect(workInfo(g, 'gatherer').factor).toBeCloseTo(empty('gatherer'));
    // Ein zweiter Bewohner geht auf den leeren Platz
    withFood(g);
    buyResident(g);
    autoAssign(g);
    expect(g.state.residents.list.some((r) => r.at === 'gatherer')).toBe(true);
  });
});

// Runde 3, Phase 3: Bewohner-Level 1–5 je Tätigkeit statt stetiger Kurve (abgelöste Regel „abnehmende Lernkurve“)
describe('Phase 4: Lernen durch Tun', () => {
  it('gelernt wird nur die ausgeübte Tätigkeit, Level nach Arbeitsminuten, Leistung nach Level', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    const r = g.state.residents.list[0];
    r.at = 'lumberjack';
    g.recompute();
    g.simulate(b.levelMin[1] * 60 + 30, 5);
    expect(r.xp.woodcutter).toBeCloseTo(b.levelMin[1] + 0.5, 0);
    expect(Object.keys(r.xp)).toEqual(['woodcutter']);
    expect(jobLevel(g, r, 'woodcutter')).toBe(3);
    expect(skillOf(g, r, 'woodcutter')).toBeCloseTo(b.levelMult[2]);
    expect(skillOf(g, r, 'forester')).toBe(1); // als Förster noch Anfänger
  });

  it('Lehrlinge-Talent beschleunigt das Lernen; pausierte Glieder lehren nichts', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.talent_woodcutter_learn = { tier: 1, level: 2 };
    const r = g.state.residents.list[0];
    r.at = 'lumberjack';
    g.recompute();
    g.simulate(600);
    expect(r.xp.woodcutter).toBeCloseTo(10 * 1.5, 1);
    g.setLoad('lumberjack', 0);
    g.simulate(600);
    expect(r.xp.woodcutter).toBeCloseTo(15, 1);
  });

  // Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Offline laufen alle Zeitgeber voll – auch das Lernen (früher mit der Offline-Leistung)
  it('offline wird mit voller Geschwindigkeit weitergelernt, nur die Produktion ist gebremst', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    const r = g.state.residents.list[0];
    r.at = 'lumberjack';
    g.recompute();
    const eff = offlineEfficiency(g);
    expect(eff).toBeLessThan(1);
    applyOffline(g, g.state.savedAt + 600 * 1000);
    expect(r.xp.woodcutter).toBeCloseTo(10, 0);
  });
});

describe('Phase 4: Verwundung und Krankenhaus', () => {
  it('verwundete Bewohner fallen aus und heilen; das Krankenhaus verkürzt die Zeit', () => {
    const g = new Game(content);
    g.state.residents.auto = false;
    g.state.nodes.forester = { tier: 1, level: 1 };
    const r = g.state.residents.list[0];
    r.at = 'forester';
    g.recompute();
    woundResidents(g, 1);
    g.recompute();
    expect(workInfo(g, 'forester').factor).toBeCloseTo(empty('forester'));
    expect(r.woundedUntil).toBeCloseTo(g.state.time + b.woundSec);
    g.simulate(b.woundSec + 2);
    expect(r.woundedUntil).toBeUndefined();
    expect(workInfo(g, 'forester').factor).toBeGreaterThan(0.99);
    g.state.nodes.b_hospital = { tier: 1, level: 2 };
    g.recompute();
    woundResidents(g, 1);
    expect(r.woundedUntil! - g.state.time).toBeCloseTo(b.woundSec / (1 + 0.6));
  });

  it('eine verlorene Welle verwundet Bewohner', () => {
    const g = new Game(content);
    withFood(g);
    for (let i = 0; i < 3; i++) buyResident(g);
    g.state.flags.waveSeen = '1';
    g.state.waves.next = 30; // viel zu stark
    expect(g.startWave()).toBe(true);
    for (let i = 0; i < 600 && g.state.waves.battle; i++) g.simulate(1);
    expect(g.state.waves.last?.won).toBe(false);
    expect(g.state.residents.list.some((r) => r.woundedUntil !== undefined)).toBe(true);
  });
});

describe('Phase 4: Berufe in den Daten', () => {
  it('jedes Kettenglied hat einen Beruf, Berufe wie in B.5 (E1–E3, Miliz ab Epoche 4)', () => {
    const ids = new Set(content.professions.map((p) => p.id));
    // Runde 3, Phase 2: Landschaft (Wald: kostet nichts, niemand arbeitet darin) braucht keinen Beruf
    const landscape = (n: (typeof content.nodes)[number]) => n.cost.tiers.every((t) => !Object.keys(t).length);
    const missing = content.nodes.filter((n) => n.effects.some((e) => e.type === 'produce' || e.type === 'convert') && !n.job && !landscape(n)).map((n) => n.id);
    expect(missing).toEqual([]);
    for (const n of content.nodes) if (n.job) expect(ids.has(n.job), n.id).toBe(true);
    // Runde 3, Phase 3: Berufsbaum (SPIELDESIGN 9.5) – 3 Start-, 9 Jungsteinzeit- und 12 Bronzezeit-Berufe
    const names = (ring: number) => content.professions.filter((p) => p.epoch !== undefined && p.epoch <= ring).length;
    expect(names(1)).toBe(3);
    expect(names(3)).toBe(24);
    // Phase 5: Die Miliz (Bürgerwehr) kommt mit der Kaserne; Runde 3: die Kaserne steht schon spät in der Urzeit (AS B.3)
    expect(content.professions.find((p) => p.id === 'militia')!.ring).toBe(1);
    // Jede Gilde hat einen Gilden-Knoten und zwei Talente
    // Runde 3, Phase 2.8: je Linie (Stufe I) gezählt
    for (const c of content.categories.filter((x) => x.job)) expect(content.nodes.filter((n) => n.category === c.id && (n.stage ?? 1) === 1).length).toBe(3);
  });

  it('Nebel: Gilden erscheinen mit dem Holzfäller, eine Berufs-Gilde mit ihrem ersten Glied', () => {
    const g = new Game(content);
    g.buy('gatherer'); // Runde 3, Phase 2: Start mit dem Sammler
    expect(g.isVisible('guilds')).toBe(false);
    expect(g.isVisible('gj_woodcutter')).toBe(false);
    g.setRes('food', D(20));
    g.buy('lumberjack');
    expect(g.isVisible('guilds')).toBe(true);
    expect(g.isVisible('gj_woodcutter')).toBe(true);
    expect(g.isVisible('gj_forester')).toBe(false);
    expect(g.isVisible('house')).toBe(false); // erst nach dem ersten gekauften Bewohner
    withFood(g);
    buyResident(g);
    g.recompute();
    expect(g.isVisible('house')).toBe(true);
  });
});

describe('Spielstand v8 → v9 (Phase 4)', () => {
  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: alte Stände bekommen Bewohner auf ihren laufenden Gliedern – die Produktion bricht nicht ein', () => {
    const g = new Game(content);
    for (const [id, tier, level] of [['forester', 2, 3], ['lumberjack', 1, 4], ['sawmill', 1, 2], ['gatherer', 1, 1], ['woodstore', 1, 3]] as const)
      g.state.nodes[id] = { tier, level };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 8;
    delete raw.residents;
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(raw), content);
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(raw));
    }
  });

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: ein leerer v8-Stand bekommt den Gratis-Bewohner', () => {
    const raw = JSON.parse(serialize(new Game(content).state));
    raw.version = 8;
    delete raw.residents;
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(raw), content);
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(raw));
    }
  });

  it('Pause gibt Bewohner frei (außer selbst eingeteilte), Weiterlaufen holt welche zurück', () => {
    const g = new Game(content);
    g.state.age = 2; // Runde 3, Phase 2: Der Förster ist Jungsteinzeit
    g.state.res.trees = D(100); // der Wald (voll 400) ist gelichtet – sonst gäbe es Bäume im Überschuss
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.recompute();
    const [a] = g.state.residents.list;
    a.at = 'forester';
    autoAssign(g);
    expect(a.at).toBe('forester');
    // Pause: der Bewohner zieht auf den freien Platz beim Holzfäller
    g.setLoad('forester', 0);
    expect(a.at).toBe('lumberjack');
    expect(workInfo(g, 'lumberjack').working).toContain(a);
    // Weiterlaufen: der Platz im Förster wird wieder besetzt (vom Lieferanten-Überschuss oder frei)
    g.setLoad('lumberjack', 0);
    g.setLoad('forester', 1);
    expect(a.at).toBe('forester');
    // Selbst eingeteilt: bleibt auch bei Pause
    expect(assign(g, a.id, null)).toBe(true);
    expect(assign(g, a.id, 'forester')).toBe(true);
    expect(a.fixed).toBe(true);
    g.setLoad('forester', 0);
    expect(a.at).toBe('forester');
    // Ohne Automatik bewegt Pause niemanden
    g.setLoad('forester', 1);
    a.fixed = false;
    g.state.residents.auto = false;
    g.setLoad('forester', 0);
    expect(a.at).toBe('forester');
  });
});
