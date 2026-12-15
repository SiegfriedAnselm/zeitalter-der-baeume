import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { weaves } from '../src/data/weave';
import { applyLosses, armyCap, armyUsed, cancelOrder, militiaStats, setRefill, soldierCost, tickArmy, train, trainBlock, trainSec, troop } from '../src/engine/army';
import { armyTotals, defenders, startBattle, unitStats } from '../src/engine/combat';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { assign, isWounded, newResident, skillOf } from '../src/engine/residents';
import { runBot } from '../src/engine/bot';
import { deserialize, OldSaveError, SAVE_VERSION, serialize } from '../src/engine/state';

/**
 * Umbau Phase 5 – Militär: Ausbildung mit Zeit und Warteschlange, Kosten (Nahrung, später Stoff, Ausrüstung),
 * Verluste, Miliz aus Bewohnern, Krankenhaus, Gebäude-Plätze, Verflechtung und Spielstand v11 → v12.
 */
const b = content.balance;
const unit = (id: string) => content.combat.units.find((u) => u.id === id)!;

/** Bronzezeit mit Kaserne L1 und Keulenkrieger-Drill L1, reichlich Nahrung. */
function bronze(): Game {
  const g = new Game(content);
  g.state.age = 2;
  g.state.nodes.b_barracks = { tier: 1, level: 1 };
  g.state.nodes.u_club = { tier: 1, level: 1 };
  g.setStage('granary', 3, 5);
  g.setStage('armorystore', 3, 5);
  g.setStage('toolstore', 3, 5);
  g.setStage('reedstore', 3, 5);
  g.recompute();
  g.setRes('food', D(1000));
  g.state.res.armor = D(10);
  // Runde 3, Phase 2: Urzeit-Truppen kosten Fell/Fasern, ausgerüstet Knochenspeer bzw. Pfeilspitzen
  g.state.res.fur = D(100);
  g.state.res.fibers = D(100);
  g.state.res.bonespear = D(10);
  g.state.res.arrowheads = D(50);
  g.recompute();
  return g;
}

describe('Phase 5 – Daten', () => {
  it('Kaserne, Schießhaus (früher Schießstand) und Stall bilden aus; jede Einheit hat Ausbildung und Drill-Knoten', () => {
    const byId = new Map(content.nodes.map((n) => [n.id, n]));
    expect(byId.get('b_range')!.name).toBe('Schießhaus');
    for (const id of ['b_barracks', 'b_range', 'b_stable'])
      expect(byId.get(id)!.effects.some((e) => e.type === 'stat' && e.key === 'army.cap.' + id), id).toBe(true);
    for (const u of content.combat.units) {
      expect(u.train, u.id).toBeDefined();
      expect(u.train!.cost.food, u.id).toBeGreaterThan(0);
      expect(byId.get(u.node!), u.id).toBeDefined();
    }
  });

  // Runde 3, Phase 2: Urzeit- und Jungsteinzeit-Truppen kosten Urzeit-Güter (Fell, Fasern, Knochenspeer) statt Leder/Stoff
  it('Kosten: Nahrung (+ Urzeit-Güter bis Epoche 2), ab der Bronzezeit dazu Stoff; Ausrüstung aus Waffenkammer und Werkplatz', () => {
    for (const u of content.combat.units.filter((x) => x.ring <= 5)) {
      // Runde 3, Phase 10: ab dem Mittelalter auch Tuch oder gefärbtes Tuch statt Stoff
      if (u.ring >= 3) expect((u.train!.cost.cloth ?? 0) + (u.train!.cost.fulledcloth ?? 0) + (u.train!.cost.dyedcloth ?? 0), u.id).toBeGreaterThan(0);
      else {
        expect(u.train!.cost.cloth, u.id).toBeUndefined();
        expect(u.train!.cost.leather, u.id).toBeUndefined();
      }
      expect(Object.keys(u.train!.gear).every((r) => ['armor', 'swords', 'bows', 'arrows', 'arrowheads', 'bonespear', 'fur', 'pikes', 'chainmail', 'crossbow'].includes(r)), u.id).toBe(true);
    }
    const urzeit = new Set(['food', 'fur', 'fibers', 'bones', 'bonespear', 'arrowheads', 'logs', 'stone', 'ropes']);
    for (const id of ['club', 'sling', 'spear']) {
      const t = content.combat.units.find((x) => x.id === id)!.train!;
      expect([...Object.keys(t.cost), ...Object.keys(t.gear)].every((r) => urzeit.has(r)), id).toBe(true);
    }
  });

  it('neue und umgebaute Knoten stehen in der Verflechtung (Leiter, Hürden, Querverbindung)', () => {
    for (const id of ['m_militia', 'u_club', 'u_sling', 'u_spear', 'u_archer', 'u_scout']) {
      const n = content.nodes.find((x) => x.id === id)!;
      expect(weaves[id], id).toBeDefined();
      expect(n.cost.levels?.[0]?.length ?? 0, id).toBeGreaterThan(1); // Runde 3: Leiter steckt in cost.levels
      expect(n.gates?.level?.[5], id).toBeDefined();
      expect(n.gates?.tier?.[2], id).toBeDefined();
    }
    expect(weaves.m_militia.push).toBeDefined();
  });
});

describe('Phase 5 – Ausbildung', () => {
  it('erst mit Drill Level 1, bezahlt beim Bestellen, fertig nach der Ausbildungszeit', () => {
    const g = bronze();
    g.state.nodes.u_club = { tier: 1, level: 0 };
    g.recompute();
    expect(trainBlock(g, 'club', false)?.kind).toBe('locked');
    g.state.nodes.u_club = { tier: 1, level: 1 };
    g.recompute();
    expect(train(g, 'club', false, 2)).toBe(true);
    expect(g.res('food').toNumber()).toBe(1000 - 2 * unit('club').train!.cost.food);
    expect(troop(g, 'club').plain).toBe(0);
    const sec = trainSec(g, unit('club'), false);
    g.simulate(sec + 0.5);
    expect(troop(g, 'club').plain).toBe(1); // einer nach dem anderen
    g.simulate(sec);
    expect(troop(g, 'club').plain).toBe(2);
    expect(g.state.army.queue.length).toBe(0);
  });

  it('Warteschlange: je Gebäude einer gleichzeitig, Abbrechen erstattet', () => {
    const g = bronze();
    g.state.nodes.b_range = { tier: 1, level: 1 };
    g.state.nodes.u_sling = { tier: 1, level: 1 };
    g.recompute();
    train(g, 'club', false, 2);
    train(g, 'club', true, 1);
    train(g, 'sling', false, 1);
    expect(g.state.army.queue.length).toBe(3);
    // Kaserne und Schießhaus arbeiten parallel
    g.simulate(Math.max(trainSec(g, unit('club'), false), trainSec(g, unit('sling'), false)) + 0.5);
    expect(troop(g, 'club').plain).toBe(1);
    expect(troop(g, 'sling').plain).toBe(1);
    const food = g.res('food').toNumber();
    const spear = g.res('bonespear').toNumber();
    const idx = g.state.army.queue.findIndex((o) => o.geared);
    expect(cancelOrder(g, idx)).toBe(true);
    expect(g.res('food').toNumber()).toBe(food + unit('club').train!.cost.food);
    expect(g.res('bonespear').toNumber()).toBe(spear + 1);
  });

  it('Plätze: das Gebäude begrenzt Soldaten + Bestellte, höhere Level bringen mehr Platz und Tempo', () => {
    const g = bronze();
    const cap = armyCap(g, 'b_barracks');
    expect(cap).toBe(4);
    expect(train(g, 'club', false, cap)).toBe(true);
    expect(armyUsed(g, 'b_barracks')).toBe(cap);
    expect(trainBlock(g, 'club', false)?.kind).toBe('cap');
    const slow = trainSec(g, unit('club'), false);
    g.state.nodes.b_barracks = { tier: 1, level: 3 };
    g.recompute();
    expect(armyCap(g, 'b_barracks')).toBe(12);
    expect(trainSec(g, unit('club'), false)).toBeLessThan(slow);
  });

  it('ausgerüstet: kostet Ausrüstung, dauert länger, ist stärker', () => {
    const g = bronze();
    const plain = soldierCost(g, unit('club'), false);
    const geared = soldierCost(g, unit('club'), true);
    expect(geared.bonespear?.toNumber()).toBe(1); // Runde 3, Phase 2: Keulenkrieger mit Knochenspeer
    expect(plain.bonespear).toBeUndefined();
    expect(trainSec(g, unit('club'), true)).toBeCloseTo(trainSec(g, unit('club'), false) * b.army.gearTime);
    g.state.army.units.club = { plain: 4, geared: 0 };
    const a = unitStats(g, unit('club'));
    g.state.army.units.club = { plain: 0, geared: 4 };
    const z = unitStats(g, unit('club'));
    expect(z.atk / a.atk).toBeCloseTo(b.army.gearAtk);
    expect(z.hp / a.hp).toBeCloseTo(b.army.gearHp);
    expect(z.size).toBe(4);
  });

  it('Drill-Level verbessern Angriff, Verteidigung und Leben', () => {
    const g = bronze();
    g.state.army.units.club = { plain: 2, geared: 0 };
    const a = unitStats(g, unit('club'));
    g.state.nodes.u_club = { tier: 1, level: 3 };
    g.recompute();
    const z = unitStats(g, unit('club'));
    for (const k of ['atk', 'def', 'hp'] as const) expect(z[k]).toBeGreaterThan(a[k]);
  });

  it('kein Unterhalt: Soldaten verbrauchen nichts', () => {
    const g = bronze();
    g.state.army.units.club = { plain: 4, geared: 0 };
    const food = g.res('food').toNumber();
    g.simulate(600);
    expect(g.res('food').toNumber()).toBeGreaterThanOrEqual(food);
  });
});

describe('Phase 5 – Verluste, Miliz, Krankenhaus', () => {
  it('Soldaten können sterben; Ausgerüstete seltener; das Krankenhaus rettet einen Teil', () => {
    const g = bronze();
    g.state.army.units.club = { plain: 10, geared: 10 };
    const l = applyLosses(g, 1, true);
    const t = troop(g, 'club');
    expect(l.dead.club).toBeGreaterThan(0);
    expect(10 - t.plain).toBeGreaterThan(10 - t.geared);
    const h = bronze();
    h.state.nodes.b_hospital = { tier: 1, level: 5 };
    h.recompute();
    h.state.army.units.club = { plain: 10, geared: 10 };
    const lh = applyLosses(h, 1, true);
    expect(lh.saved).toBeGreaterThan(0);
    expect(lh.dead.club).toBeLessThan(l.dead.club);
  });

  it('Nachschub bestellt Gefallene nach, sobald bezahlbar', () => {
    const g = bronze();
    g.state.army.units.club = { plain: 4, geared: 0 };
    setRefill(g, 'club', 'plain');
    applyLosses(g, 1, true);
    const lost = 4 - troop(g, 'club').plain;
    expect(lost).toBeGreaterThan(0);
    expect(g.state.army.due.club).toBe(lost);
    g.simulate(b.army.refillEvery + 1);
    expect(g.state.army.queue.reduce((n, o) => n + o.n, 0) + (troop(g, 'club').plain - (4 - lost))).toBe(lost);
  });

  it('Miliz: Bewohner kämpfen mit, sammeln Kampferfahrung, werden verwundet statt getötet', () => {
    const g = bronze();
    g.state.nodes.m_militia = { tier: 1, level: 2 };
    g.recompute();
    const rs = g.state.residents;
    for (let i = 0; i < 4; i++) rs.list.push(newResident(rs, content));
    for (const r of rs.list.slice(0, 4)) expect(assign(g, r.id, 'm_militia')).toBe(true);
    g.recompute();
    const m = militiaStats(g);
    expect(m.count).toBe(4);
    expect(defenders(g).some((d) => d.id === 'militia')).toBe(true);
    expect(armyTotals(g).size).toBe(4);
    const r0 = rs.list[0];
    // Runde 3, Phase 3: Kampferfahrung füllt das Miliz-Level (1–5); kurz vor Level 2 hebt eine Welle es an
    r0.xp.militia = content.balance.residents.levelMin[0] - 1;
    const before = skillOf(g, r0, 'militia');
    const n = rs.list.length;
    applyLosses(g, 1, true);
    expect(rs.list.length).toBe(n); // niemand stirbt
    expect(rs.list.slice(0, 4).filter((r) => isWounded(g, r)).length).toBe(4);
    expect(rs.list[1].xp.militia).toBe(content.balance.army.militiaXpPerWave);
    expect(skillOf(g, r0, 'militia')).toBeGreaterThan(before);
    expect(militiaStats(g).count).toBe(0); // Verwundete kämpfen nicht
  });

  it('Krankenhaus heilt verwundete Milizionäre schneller', () => {
    const heal = (hospital: number) => {
      const g = bronze();
      g.state.nodes.m_militia = { tier: 1, level: 1 };
      if (hospital) g.state.nodes.b_hospital = { tier: 1, level: hospital };
      g.recompute();
      const r = g.state.residents.list[0];
      assign(g, r.id, 'm_militia');
      applyLosses(g, 1, true);
      return r.woundedUntil! - g.state.time;
    };
    expect(heal(5)).toBeLessThan(heal(0));
  });

  it('die Miliz lernt kaum beim Üben, vor allem im Kampf', () => {
    const g = bronze();
    g.state.nodes.m_militia = { tier: 1, level: 1 };
    g.recompute();
    const r = g.state.residents.list[0];
    assign(g, r.id, 'm_militia');
    g.simulate(60 * 10);
    expect(r.xp.militia).toBeCloseTo(10 * 0.2, 1);
  });

  it('Kampf: Truppen nehmen Schaden, danach fallen Soldaten', () => {
    const g = bronze();
    g.state.flags.waveSeen = '1';
    g.state.army.units.club = { plain: 4, geared: 0 };
    g.recompute();
    g.startWave();
    g.state.waves.battle = startBattle(g, 15);
    while (g.state.waves.battle) g.tick(0.5);
    expect(g.stat('army.dead').toNumber()).toBeGreaterThan(0);
    expect(troop(g, 'club').plain).toBeLessThan(4);
  });

  it('Probelauf der Welle berücksichtigt neue Soldaten (kein veralteter Zwischenspeicher)', () => {
    const g = bronze();
    g.state.flags.waveSeen = '1';
    const a = g.predictWave(8);
    g.state.army.units.club = { plain: 4, geared: 0 };
    const z = g.predictWave(8);
    expect(z.t === a.t && z.wallLeft === a.wallLeft).toBe(false);
  });
});

describe('Phase 5 – Spielstand und Bots', () => {
  it('Soldaten, Warteschlange und Nachschub bleiben im Spielstand', () => {
    const g = bronze();
    train(g, 'club', true, 1);
    g.state.army.units.club = { plain: 3, geared: 1 };
    setRefill(g, 'club', 'geared');
    const s = deserialize(serialize(g.state), content);
    expect(s.army.units.club).toEqual({ plain: 3, geared: 1 });
    expect(s.army.queue.length).toBe(1);
    expect(s.army.refill.club).toBe('geared');
    tickArmy(new Game(content, s), 1);
  });

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: v11 → v12: alte Trupps werden zu ausgebildeten, ausgerüsteten Soldaten – nichts wird schwächer', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(13);
    const g = new Game(content);
    g.state.age = 3;
    g.state.nodes.b_barracks = { tier: 1, level: 3 };
    g.state.nodes.b_range = { tier: 1, level: 2 };
    g.setStage('u_club', 2, 3);
    g.state.nodes.u_archer = { tier: 1, level: 5 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 11;
    delete raw.army;
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(raw), content);
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(raw));
    }
  });

  it('beide Militär-Wege sind spielbar (Bots, 4 h): Berufssoldaten und Miliz', () => {
    const pro = runBot(content, { seconds: 4 * 3600, army: 'pro' });
    const mil = runBot(content, { seconds: 4 * 3600, army: 'militia' });
    for (const r of [pro, mil]) {
      expect(r.ages.find((a) => a.age === 2)).toBeDefined();
      expect(r.idle.filter((x) => x.from >= 1800).every((x) => x.length <= 300)).toBe(true);
      expect(r.game!.stat('trained').toNumber()).toBeGreaterThan(0);
    }
    expect(militiaStats(mil.game!).count + mil.game!.state.residents.list.filter((r) => r.at === 'm_militia').length).toBeGreaterThan(0);
    expect(pro.game!.state.residents.list.filter((r) => r.at === 'm_militia').length).toBe(0);
  }, 120_000);
});
