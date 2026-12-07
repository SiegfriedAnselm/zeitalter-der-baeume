import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { convertInput, levelCost } from '../src/engine/formulas';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

const node = (id: string) => content.nodes.find((n) => n.id === id)!;
const conv = (id: string) => node(id).effects.find((e) => e.type === 'convert') as Extract<(typeof content.nodes)[0]['effects'][0], { type: 'convert' }>;
const newGoods = ['reed', 'ropes', 'arrowheads', 'arrows', 'bows', 'armor', 'swords'];

describe('Phase 3: Rezept je Stufe', () => {
  it('Pfeilmacher: Stufe I Bretter + Spitzen, ab Stufe II zusätzlich Federn', () => {
    expect(convertInput(conv('fletcher'), 1)).toEqual({ planks: 1, arrowheads: 2 });
    expect(convertInput(conv('fletcher'), 2)).toEqual({ planks: 1, arrowheads: 2, feathers: 2 });
    expect(convertInput(conv('fletcher'), 3)).toEqual({ planks: 1, arrowheads: 2, feathers: 2 });
    // Knoten ohne Stufenrezept bleiben unverändert
    expect(convertInput(conv('sawmill'), 3)).toEqual({ logs: 1 });
  });

  it('die Engine verbraucht auf Stufe II die Federn und stockt ohne sie', () => {
    const g = new Game(content);
    g.setStage('fletcher', 2, 1);
    g.state.res.planks = D(50);
    g.state.res.arrowheads = D(50);
    g.state.res.feathers = D(0);
    g.recompute();
    g.simulate(30);
    expect(g.res('arrows').toNumber()).toBe(0);
    expect(g.consumersOf('feathers').map((n) => n.id)).toContain('fletcher_t2'); // Runde 3, Phase 2.8: eigener Knoten
    g.state.res.feathers = D(50);
    g.simulate(30);
    expect(g.res('arrows').toNumber()).toBeGreaterThan(0);
    expect(g.res('feathers').toNumber()).toBeLessThan(50);
    // Stufe I braucht keine Federn
    const g1 = new Game(content);
    g1.state.nodes.fletcher = { tier: 1, level: 1 };
    g1.state.res.planks = D(50);
    g1.state.res.arrowheads = D(50);
    g1.recompute();
    g1.simulate(30);
    expect(g1.res('arrows').toNumber()).toBeGreaterThan(0);
    expect(g1.consumersOf('feathers')).toEqual([]);
  });
});

describe('Phase 3: Wird gebraucht für', () => {
  it('liest auch die Güter der höheren Level (Runde 3: cost.levels statt cost.second) – Steine und Seile des Sägewerks', () => {
    const g = new Game(content);
    expect(g.usedFor('stone').costs).toContain('sawmill');
    expect(g.usedFor('ropes').costs).toEqual(expect.arrayContaining(['sawmill', 'd_wall', 'b_townhall']));
    expect(g.usedFor('ropes').inputs).toContain('bowyer');
    expect(g.usedFor('reed').inputs).toContain('ropery');
    expect(g.usedFor('reed').costs).toContain('baskets');
    expect(g.usedFor('feathers').inputs).toContain('fletcher');
  });

  it('jeder neue Gegenstand hat Hersteller und Abnehmer', () => {
    const g = new Game(content);
    for (const r of newGoods) {
      const u = g.usedFor(r);
      expect(g.makersOf(r).length, r).toBeGreaterThan(0);
      expect(u.inputs.length + u.costs.length + u.ages.length, r).toBeGreaterThan(0);
    }
    expect(g.usedFor('swords').costs).toEqual(expect.arrayContaining(['g_weapon_m', 'u_spear', 'u_scout']));
    expect(g.usedFor('bows').costs).toEqual(expect.arrayContaining(['g_weapon_r', 'u_archer']));
    expect(g.usedFor('armor').costs).toEqual(expect.arrayContaining(['g_armor', 'u_club']));
    // Runde 3, Phase 2.5: Waffen nur für Kampf – der Jäger kostet keine Pfeile mehr (UMBAU-PLAN 2.8)
    expect(g.usedFor('arrows').costs).toEqual(expect.arrayContaining(['tw_wood', 'tw_bow', 'b_range']));
    expect(g.usedFor('arrows').costs).not.toContain('hunter');
    expect(g.usedFor('arrowheads').costs).toContain('u_sling');
    expect(g.usedFor('bows').costs).not.toContain('u_sling');
  });
});

describe('Phase 3: Sockel', () => {
  it('Schwerter, Bögen und Rüstungen haben leere Sockel, andere Güter keine', () => {
    const s = (id: string) => content.resources.find((r) => r.id === id)!.sockets;
    for (const id of ['swords', 'bows', 'armor']) expect(s(id), id).toBeGreaterThan(0);
    for (const id of ['arrows', 'arrowheads', 'ropes', 'planks', 'stonehammer']) expect(s(id), id).toBeUndefined();
  });
});

describe('Phase 3: Schilf und Seile', () => {
  // Runde 3, Phase 2: Schilf ist die zweite Faserquelle fürs Seil am Lagerfeuer – es kommt mit dem Lagerfeuer;
  // die Seilerei ist Jungsteinzeit
  it('Schilf-Kategorie erscheint mit dem Lagerfeuer, Seilerei (Jungsteinzeit) nach Schilfsammler und erstem Schilf', () => {
    const g = new Game(content);
    expect(g.isVisible('reed')).toBe(false);
    g.state.stats['made:flint'] = D(1);
    g.state.nodes.campfire = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('reed')).toBe(true);
    expect(g.isVisible('reedcutter')).toBe(true);
    expect(g.isVisible('ropery')).toBe(false);
    g.state.nodes.reedcutter = { tier: 1, level: 1 };
    g.state.stats['made:reed'] = D(10);
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('ropery')).toBe(false); // erst in der Jungsteinzeit
    g.state.age = 2;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('ropery')).toBe(true);
  });

  it('Palisade Level 1 ohne Seile, ab Level 2 mit; Tragekörbe kosten Schilf statt Bretter', () => {
    expect(Object.keys(levelCost(node('d_wall'), 1, 1, content.balance))).toEqual(['logs']);
    expect(Object.keys(levelCost(node('d_wall'), 1, 2, content.balance))).toContain('ropes');
    const baskets = levelCost(node('baskets'), 1, 1, content.balance);
    expect(baskets.reed).toBeDefined();
    expect(baskets.planks).toBeUndefined();
  });
});

describe('Spielstand v8 → Phase 3', () => {
  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: ein v8-Stand lädt, die neuen Güter stehen auf 0 und alles läuft', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 2 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.sawmill = { tier: 1, level: 1 };
    g.state.res.logs = D(50);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 8;
    for (const r of newGoods) delete raw.res[r];
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(raw), content);
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(raw));
    }
  });
});
