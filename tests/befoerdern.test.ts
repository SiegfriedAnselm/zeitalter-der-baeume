// Runde 3, Phase 6.3: Beförderungen und Berufe (Spieltest 0.10.0) – Einheiten befördern, Miliz-Ränge, Berufe mit
// Tätigkeit und Erfahrung je Beruf, langsameres Lernen mit Spielstand-Umrechnung.
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import {
  applyLosses,
  armyUsed,
  cancelOrder,
  militiaStats,
  promoteBlock,
  promoteCost,
  promoteSec,
  promoteUnits,
  successor,
  tickArmy,
  troop,
  unitDef,
} from '../src/engine/army';
import { canRankUp, gainXp, jobLevel, learnRate, learnStop, promotable, rankUp } from '../src/engine/residents';
import { SAVE_VERSION, deserialize, parseRaw, runMigrations, serialize } from '../src/engine/state';
import { runBot } from '../src/engine/bot';

const b = content.balance.residents;
const ironAge = (nodes: Record<string, [number, number]> = {}) => {
  const g = new Game(content);
  g.state.age = 4;
  for (const [id, [tier, level]] of Object.entries(nodes)) g.setStage(id, tier, level);
  g.recompute();
  return g;
};

describe('Berufe: jeder Beruf hat eine Tätigkeit und sammelt Erfahrung', () => {
  const open = Math.max(...content.ages.filter((a) => !a.locked).map((a) => a.n));
  const tree = content.professions.filter((p) => p.epoch !== undefined && p.epoch <= Math.min(open, 4));

  it('jeder Beruf bis Epoche 4 hat eine Tätigkeit in seiner Epoche (sonst sperrt er alle Nachfolger)', () => {
    const missing = tree.filter((p) => !content.nodes.some((n) => n.job === p.id && (n.ring ?? 1) <= p.epoch!)).map((p) => p.id);
    expect(missing).toEqual([]);
  });

  it('jeder Beruf ist über Berufe mit Tätigkeit erreichbar (Kette aus Startberufen)', () => {
    const has = (id: string) => content.nodes.some((n) => n.job === id);
    const reach = new Set(tree.filter((p) => p.root).map((p) => p.id));
    for (let i = 0; i < 10; i++) for (const p of tree) if (has(p.id) && p.from?.some((f) => reach.has(f))) reach.add(p.id);
    expect(tree.filter((p) => !reach.has(p.id)).map((p) => p.id)).toEqual([]);
  });

  it('Stufen wechseln den Beruf nach der Epoche (Töpferei ab der Bronzezeit beim Töpfer)', () => {
    const job = (id: string) => content.nodes.find((n) => n.id === id)?.job;
    expect(job('potworks')).toBe('charcoaler');
    expect(job('potworks_t2')).toBe('potter');
    expect(job('campfire')).toBe('gatherer');
    expect(job('campfire_t2')).toBe('storyteller');
    expect([job('b_hospital'), job('b_hospital_t2'), job('b_hospital_t3')]).toEqual(['healer', 'herbalist', 'barber']);
    expect(job('waterwheel1')).toBe('millwright');
  });

  it('an jeder Tätigkeit sammelt ein Bewohner Erfahrung (Test je Beruf; Bauarbeiter nur beim Bauen)', () => {
    const silent: string[] = [];
    for (const p of content.professions) {
      const n = content.nodes.find((x) => x.job === p.id);
      if (!n || p.id === 'buildworker') continue;
      const g = new Game(content);
      g.state.age = Math.max(4, n.ring ?? 1);
      g.state.nodes[n.id] = { tier: n.stage ?? 1, level: 1 };
      g.recompute();
      const r = g.state.residents.list[0];
      r.career = [{ job: p.id, t: 0 }];
      r.at = n.id;
      expect(learnStop(g, r)).toBe(null);
      g.simulate(120);
      if (!((r.xp[p.id] ?? 0) > 0)) silent.push(`${p.id}@${n.id}`);
    }
    expect(silent).toEqual([]);
  });

  it('Hilfskraft an der Grenze: learnStop sagt warum (statt „lernt gerade“)', () => {
    const g = ironAge({ potworks: [2, 1] });
    const r = g.state.residents.list[0];
    r.at = 'potworks_t2';
    expect(learnStop(g, r)).toBe(null);
    gainXp(g, r, 'potter', 10_000);
    expect(jobLevel(g, r, 'potter')).toBe(1);
    expect(learnStop(g, r)).toBe('cap');
  });
});

describe('Lernen langsamer (Level 5 eher am Ende der Epoche)', () => {
  it('Level 5 braucht 10 h Arbeit, der Hauptberuf bleibt bei 2,5 h; Lehrlinge helfen nur bis zum Hauptberuf', () => {
    expect(b.levelMin).toEqual([30, 75, 150, 600]);
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.talent_woodcutter_learn = { tier: 1, level: 2 };
    g.recompute();
    const r = g.state.residents.list[0];
    expect(learnRate(g, r, 'woodcutter')).toBeCloseTo(1.5, 6);
    gainXp(g, r, 'woodcutter', b.levelMin[2]); // Level 4 = Hauptberuf
    expect(learnRate(g, r, 'woodcutter')).toBeCloseTo(1, 6);
  });

  it('Spielstand v27 → v28: Erfahrung stückweise umgerechnet – gleiches Level, gleicher Fortschritt', () => {
    const g = new Game(content);
    const s = JSON.parse(serialize(g.state));
    s.version = 27;
    s.residents.list[0].xp = { gatherer: 300, hunter: 150, woodcutter: 100, militia: 400, farmer: 225 };
    const m = runMigrations(parseRaw(JSON.stringify(s)), content);
    expect(m.version).toBe(SAVE_VERSION);
    const xp = m.residents.list[0].xp;
    expect(xp.gatherer).toBeCloseTo(600, 5); // Level 5 bleibt Level 5
    expect(xp.hunter).toBeCloseTo(150, 5); // Level 4 bleibt Level 4 (Stufen bis 4 unverändert)
    expect(xp.woodcutter).toBeCloseTo(100, 5);
    expect(xp.militia).toBeCloseTo(700, 5); // über Level 5 1:1
    expect(xp.farmer).toBeCloseTo(150 + 0.5 * 450, 5); // halb auf dem Weg zu Level 5 bleibt halb
  });
});

describe('Einheiten befördern statt entlassen', () => {
  it('Nachfolger je Linie: Keulenkrieger → Speerträger → Schwertkämpfer, Schleuderer → Bogenschützen', () => {
    const g = new Game(content);
    expect(successor(g, 'club')?.id).toBe('spear');
    expect(successor(g, 'spear')?.id).toBe('sword');
    expect(successor(g, 'sling')?.id).toBe('archer');
    expect(successor(g, 'exo')).toBeUndefined();
  });

  it('Kosten = Unterschied der Ausrüstung + halbe Nahrung der neuen Einheit, keine Waffen-Erstattung', () => {
    const g = new Game(content);
    const club = unitDef(g, 'club')!;
    const spear = unitDef(g, 'spear')!;
    const c = promoteCost(g, club, spear, false);
    expect(c.food.toNumber()).toBe(Math.ceil(spear.train!.cost.food * 0.5));
    expect(c.bonespear?.toNumber()).toBe(1);
    expect(c.fur).toBeUndefined(); // der Keulenkrieger hatte schon Fell
  });

  it('gesperrt, bis die neue Einheit gedrillt ist; danach Ausbildungszeit, Platz bleibt belegt', () => {
    const g = ironAge({ b_barracks: [1, 3], u_club: [1, 1] });
    g.state.army.units.club = { plain: 3, geared: 0 };
    g.setRes('food', D(1000));
    g.setRes('bonespear', D(10));
    expect(promoteBlock(g, 'club', false, 1)?.kind).toBe('locked');
    g.setStage('u_spear', 1, 1);
    g.recompute();
    const used = armyUsed(g, 'b_barracks');
    expect(promoteBlock(g, 'club', false, 4)?.kind).toBe('troops');
    expect(promoteUnits(g, 'club', false, 2)).toBe(true);
    expect(troop(g, 'club').plain).toBe(1);
    expect(armyUsed(g, 'b_barracks')).toBe(used);
    expect(g.state.army.queue[0]).toMatchObject({ unit: 'spear', n: 2, from: 'club' });
    const sec = promoteSec(g, unitDef(g, 'spear')!, false);
    tickArmy(g, sec + 0.01);
    expect(troop(g, 'spear').plain).toBe(1);
    tickArmy(g, sec);
    expect(troop(g, 'spear').plain).toBe(2);
    expect(g.stat('army.promoted').toNumber()).toBe(2);
    expect(g.stat('trained:spear').toNumber()).toBe(0);
  });

  it('Abbrechen: Kosten zurück, Soldaten zurück in die alte Einheit; übersteht Speichern', () => {
    const g = ironAge({ b_barracks: [1, 3], u_club: [1, 1], u_spear: [1, 1] });
    g.state.army.units.club = { plain: 0, geared: 2 };
    for (const [r, v] of Object.entries(promoteCost(g, unitDef(g, 'club')!, unitDef(g, 'spear')!, true))) g.setRes(r, v.mul(2));
    expect(promoteUnits(g, 'club', true, 2)).toBe(true);
    const h = new Game(content, deserialize(serialize(g.state), content));
    expect(h.state.army.queue[0].from).toBe('club');
    const food = h.res('food').toNumber();
    expect(cancelOrder(h, 0)).toBe(true);
    expect(troop(h, 'club').geared).toBe(2);
    expect(h.res('food').toNumber()).toBeGreaterThan(food);
  });

  it('der Bot befördert, wenn die Kaserne voll ist', () => {
    const g = ironAge({ b_barracks: [1, 1], u_club: [1, 1], u_spear: [1, 1] });
    const cap = Math.floor(g.stats['army.cap.b_barracks'] ?? 0);
    g.state.army.units.club = { plain: cap, geared: 0 };
    g.setRes('food', g.cap('food') ?? D(1e6));
    g.setRes('bonespear', g.cap('bonespear') ?? D(100));
    runBot(content, { game: g, seconds: 20, step: 1 });
    expect(g.stat('army.promoted').toNumber() + g.state.army.queue.filter((o) => o.from === 'club').length).toBeGreaterThan(0);
  });
});

describe('Miliz-Ränge', () => {
  const withMilitia = () => {
    const g = ironAge({ b_barracks: [1, 1], m_militia: [1, 2] });
    const r = g.state.residents.list[0];
    r.at = 'm_militia';
    g.recompute();
    return { g, r };
  };

  it('Erfahrung aus mitgekämpften Wellen, Befördern durch den Spieler (kostet Nahrung), Kampfbonus', () => {
    const { g, r } = withMilitia();
    const ranks = g.balance.army.militiaRanks!;
    for (let i = 0; i < ranks[1].battles - 1; i++) applyLosses(g, 0, true);
    expect(canRankUp(g, r)).toBe(false);
    g.drainEvents();
    applyLosses(g, 0, true);
    expect(r.battles).toBe(ranks[1].battles);
    expect(canRankUp(g, r)).toBe(true);
    expect(g.drainEvents().some((e) => e.type === 'rank' && e.ready)).toBe(true);
    expect(promotable(g).map((x) => x.id)).toContain(r.id);
    g.setRes('food', D(0));
    expect(rankUp(g, r.id)).toBe(false);
    const before = militiaStats(g).atk;
    g.setRes('food', D(1000));
    expect(rankUp(g, r.id)).toBe(true);
    expect(r.mrank).toBe(1);
    expect(g.res('food').toNumber()).toBe(1000 - ranks[1].cost!.food);
    expect(militiaStats(g).atk).toBeCloseTo(before * (1 + ranks[1].bonus), 6);
    expect(canRankUp(g, r)).toBe(false);
  });

  it('ohne Kampf keine Erfahrung; Rang und Wellen überstehen Speichern', () => {
    const { g, r } = withMilitia();
    applyLosses(g, 0, false);
    expect(r.battles ?? 0).toBe(0);
    r.battles = 9;
    r.mrank = 2;
    const h = new Game(content, deserialize(serialize(g.state), content));
    expect(h.state.residents.list[0]).toMatchObject({ battles: 9, mrank: 2 });
  });
});
