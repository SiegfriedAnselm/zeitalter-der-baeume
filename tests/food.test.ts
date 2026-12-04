import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { foodConversion, paidCost } from '../src/data/migrations';
import { Game } from '../src/engine/game';
import { fillWorkplaces } from '../src/engine/residents';
import { D } from '../src/engine/num';
import { deserialize, SAVE_VERSION, serialize } from '../src/engine/state';

const animalGoods = ['wool', 'cloth', 'feathers', 'leather'];

describe('Nahrung (Phase 2): nur noch ein Rohstoff', () => {
  it('Getreide, Mehl, Brot, Mühle und Bäckerei gibt es nicht mehr', () => {
    const ids = content.resources.map((r) => r.id);
    for (const r of ['grain', 'flour', 'bread']) expect(ids).not.toContain(r);
    expect(content.nodes.find((n) => n.id === 'mill' || n.id === 'bakery')).toBeUndefined();
    // Nirgends mehr als Kosten, Eingang, Ausgang, Zeitalter-Kosten oder Kennzahl
    const text = JSON.stringify([content.nodes, content.ages, content.research, content.categories]);
    expect(text).not.toMatch(/"(grain|flour|bread)"|prod%:(grain|flour|bread)/);
  });

  it('Alle Nahrungsquellen der Steinzeit liefern nur Nahrung', () => {
    for (const id of ['gatherer', 'hunter', 'fisher', 'field']) {
      const n = content.nodes.find((x) => x.id === id)!;
      expect(n.category).toBe('food');
      // Querverbindungen (Kennzahlen) zählen nicht – hergestellt wird nur Nahrung
      expect(n.effects.filter((e) => e.type !== 'stat').every((e) => e.type === 'produce' && e.res === 'food')).toBe(true);
    }
  });

  it('Alle Kosten und Rezepte nennen nur bekannte Rohstoffe', () => {
    const known = new Set(content.resources.map((r) => r.id));
    const bad: string[] = [];
    for (const n of content.nodes) {
      for (const t of n.cost.tiers) for (const r of Object.keys(t)) if (!known.has(r)) bad.push(`${n.id}: ${r}`);
      for (const e of n.effects) {
        if (e.type === 'produce' && !known.has(e.res)) bad.push(`${n.id}: ${e.res}`);
        if (e.type === 'convert') for (const r of [...Object.keys(e.input), ...Object.keys(e.output)]) if (!known.has(r)) bad.push(`${n.id}: ${r}`);
      }
    }
    for (const a of content.ages) for (const r of Object.keys(a.cost)) if (!known.has(r)) bad.push(`Zeitalter ${a.n}: ${r}`);
    expect(bad).toEqual([]);
  });

  it('Fischer erscheint erst nach dem Jäger (nächster Schritt) und liefert Nahrung', () => {
    const g = new Game(content);
    g.state.stats['made:food'] = D(200);
    g.state.stats['made:planks'] = D(50);
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('fisher')).toBe(false);
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('fisher')).toBe(true);
    expect(g.isVisible('field')).toBe(false);
  });
});

describe('Weide (Phase 2): Tiere', () => {
  it('Wolle, Stoff, Federn und Leder kommen nur von Tieren', () => {
    const g = new Game(content);
    for (const r of animalGoods) {
      const makers = g.makersOf(r);
      expect(makers.length).toBeGreaterThan(0);
      expect(makers.every((n) => n.category === 'herding')).toBe(true);
    }
  });

  it('Jedes Tier-Gut hat Abnehmer (Verarbeitung, Level-Kosten oder Zeitalter)', () => {
    const g = new Game(content);
    for (const r of animalGoods) {
      const u = g.usedFor(r);
      expect(u.inputs.length + u.costs.length + u.ages.length, r).toBeGreaterThan(0);
    }
    // Stoff und Leder braucht der Aufstieg in die Eisenzeit
    expect(g.usedFor('cloth').ages).toContain(3);
    expect(g.usedFor('leather').ages).toContain(3);
    // Federn für Pfeile (Phase 3: über den Pfeilmacher ab Stufe II); die Pfeile brauchen Bogenturm und Fernkämpfer
    expect(g.usedFor('feathers').inputs).toContain('fletcher');
    expect(g.usedFor('arrows').costs).toEqual(expect.arrayContaining(['tw_bow', 'b_range', 'u_archer']));
  });

  it('Weide erscheint erst in der Bronzezeit; Nebel pro Kettenschritt', () => {
    const g = new Game(content);
    expect(g.isVisible('herding')).toBe(false);
    expect(g.isTeased('herding')).toBe(false);
    g.state.age = 2;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('herding')).toBe(true);
    expect(g.isVisible('shepherd')).toBe(true);
    g.state.stats['made:wool'] = D(100);
    g.state.stats['made:feathers'] = D(100);
    g.recompute();
    // Weberei und Hühnerhof erst, wenn der Schafhirte steht; Viehweide erst nach dem Hühnerhof
    expect(g.isVisible('weaver')).toBe(false);
    expect(g.isVisible('chickens')).toBe(false);
    expect(g.requirements('weaver')[0]).toMatchObject({ kind: 'cond', ok: false, cond: { node: 'shepherd' } });
    g.state.nodes.shepherd = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('weaver')).toBe(true);
    expect(g.isVisible('chickens')).toBe(true);
    expect(g.isVisible('cattle')).toBe(false);
    g.state.nodes.chickens = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('cattle')).toBe(true);
  });

  it('Weberei: 2 Wolle → 1 Stoff, mit Reserve und Auslastungsregler', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.weaver = { tier: 1, level: 1 };
    g.state.res.wool = D(30);
    fillWorkplaces(g);
    g.simulate(60);
    // 5,5 Stoff/min aus 11 Wolle (Phase 4c: Weberei 4 → 5,5 Gänge/min); die letzten 10 Wolle bleiben als Reserve liegen
    expect(g.res('cloth').toNumber()).toBeCloseTo(5.5, 0);
    expect(g.res('wool').toNumber()).toBeCloseTo(19, 0);
    g.state.res.wool = D(14);
    g.simulate(120);
    expect(g.res('wool').toNumber()).toBeGreaterThanOrEqual(10 - 1e-6);
    g.setLoad('weaver', 0);
    const before = g.res('cloth').toNumber();
    g.state.res.wool = D(50);
    g.simulate(60);
    expect(g.res('cloth').toNumber()).toBe(before);
    expect(g.machines.weaver.limit).toBe('paused');
  });

  it('Viehweide liefert Leder und Fleisch/Milch (Nahrung), Hühnerhof Federn und Eier', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.cattle = { tier: 1, level: 1 };
    g.state.nodes.chickens = { tier: 1, level: 1 };
    g.state.nodes.granary = { tier: 1, level: 3 };
    fillWorkplaces(g);
    g.simulate(60);
    expect(g.res('leather').toNumber()).toBeCloseTo(3, 0);
    expect(g.res('feathers').toNumber()).toBeCloseTo(5, 0);
    expect(g.res('food').toNumber()).toBeCloseTo(15, 0);
  });
});

describe('Spielstand v6 → v7 (Phase 2)', () => {
  /** Ein Bronzezeit-Stand im alten Format (Version 6) mit Getreide, Mehl, Brot, Mühle und Bäckerei. */
  function oldSave(): string {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.forester = { tier: 1, level: 3 };
    g.state.nodes.field = { tier: 1, level: 2, load: 0.5 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 6;
    raw.res = { ...raw.res, food: '§100', grain: '§40', flour: '§10', bread: '§25', blocks: '§5' };
    raw.stats = { ...raw.stats, 'made:food': '§500', 'made:grain': '§200', 'made:flour': '§30', 'made:bread': '§60' };
    raw.nodes.mill = { tier: 1, level: 3, load: 0.25 };
    raw.nodes.bakery = { tier: 1, level: 1 };
    raw.discovered = { ...raw.discovered, mill: true, bakery: true, 'res:grain': true, 'res:bread': true };
    return JSON.stringify(raw);
  }

  it('rechnet Getreide, Mehl und Brot in Nahrung um und erstattet Mühle und Bäckerei', () => {
    const s = deserialize(oldSave(), content);
    expect(s.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(7); // Phase 2b: v8 (Wellen-Countdown entfällt)
    const gained = 40 * foodConversion.grain + 10 * foodConversion.flour + 25 * foodConversion.bread;
    expect(s.res.food.toNumber()).toBe(100 + gained);
    expect(s.res.grain).toBeUndefined();
    expect(s.res.flour).toBeUndefined();
    expect(s.res.bread).toBeUndefined();
    expect(s.stats['made:food'].toNumber()).toBe(500 + 200 + 30 * 3 + 60 * 2);
    expect(s.stats['made:grain']).toBeUndefined();
    // entfallene Knoten weg, Kosten zurück (Mühle Level 1–3: Quader und Bretter, Bäckerei Level 1: Quader und Bronze)
    expect(s.nodes.mill).toBeUndefined();
    expect(s.nodes.bakery).toBeUndefined();
    expect(s.discovered['res:grain']).toBeUndefined();
    expect(s.res.blocks.toNumber()).toBeGreaterThan(5 + 20 + 25);
    expect(s.res.bronze.toNumber()).toBeGreaterThanOrEqual(10);
    // bestehende Knoten behalten Stufe, Level und Auslastung
    expect(s.nodes.field).toEqual({ tier: 1, level: 2, load: 0.5 });
    expect(s.nodes.forester).toEqual({ tier: 1, level: 3 });
    expect(s.log.some((l) => l.text.includes('Nahrung'))).toBe(true);
  });

  it('Erstattung = Summe aller bezahlten Level', () => {
    const def = { id: 'x', category: 'food', name: 'X', icon: 'gear', desc: '', effects: [], cost: { tiers: [{ planks: 10 }] } };
    const paid = paidCost(def, 1, 2, content);
    expect(paid.planks.toNumber()).toBe(10 + Math.ceil(10 * content.balance.costLevelMult));
  });

  it('der umgewandelte Stand läuft ohne Fehler weiter', () => {
    const g = new Game(content, deserialize(oldSave(), content));
    g.simulate(120);
    expect(g.res('food').toNumber()).toBeGreaterThan(0);
    expect(Number.isFinite(g.totalLevels)).toBe(true);
  });
});
