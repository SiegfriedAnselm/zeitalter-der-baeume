import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { goals } from '../src/data/goals';
import { finishBattle, startBattle } from '../src/engine/combat';
import { effectValue } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { validateContent } from '../src/engine/validate';
import { SAVE_VERSION, deserialize, serialize } from '../src/engine/state';
import type { Effect } from '../src/engine/types';

/**
 * Runde 3, Phase 2.5 – Hotfix (UMBAU-PLAN.md Phase 2.5).
 */
describe('Lager kappen (Bestände über der Grenze, Spieltest Bild 1)', () => {
  it('Ursache 1: Ein Lager fasst auf Stufe II Level 1 nicht weniger als auf Stufe I Level 5', () => {
    const b = content.balance;
    const e: Effect = { type: 'storage', group: 'wood', amount: 140 };
    for (let t = 2; t <= 4; t++) expect(effectValue(e, t, 1, b).gte(effectValue(e, t - 1, b.maxLevel, b))).toBe(true);
  });

  it('Stufenaufstieg eines vollen Lagers: Grenze sinkt nicht, Bestand bleibt unter der Grenze', () => {
    const g = new Game(content);
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    g.recompute();
    const cap1 = g.cap('logs')!;
    g.setRes('logs', cap1);
    g.state.nodes.woodstore = { tier: 2, level: 1 };
    g.markDirty();
    g.simulate(1);
    expect(g.cap('logs')!.gte(cap1)).toBe(true);
    expect(g.res('logs').lte(g.cap('logs')!)).toBe(true);
  });

  it('Ursache 2: Beute aus Wellen landet in einer Nahrungssorte und hält deren Grenze ein', () => {
    const g = new Game(content);
    g.state.res.meat = D(0);
    g.setRes('berries', g.cap('berries')!.sub(1));
    g.state.discovered['res:berries'] = 0;
    g.state.discovered['res:food'] = 0;
    const b = startBattle(g, 12);
    finishBattle(g, b, true);
    expect(g.res('berries').lte(g.cap('berries')!)).toBe(true);
  });

  it('Sicherung: Was über der Grenze liegt (Erstattung, Grenze sinkt), wird im nächsten Tick gekappt', () => {
    const g = new Game(content);
    const cap = g.cap('stone')!;
    g.gain('stone', cap.mul(3));
    g.simulate(1);
    expect(g.res('stone').lte(g.cap('stone')!)).toBe(true);
  });
});

describe('Wellenzähler „waves.won“', () => {
  it('jeder Sieg zählt: Mission „drei Wellen“, Auto-Wellen ab 5', () => {
    const g = new Game(content);
    for (let i = 0; i < 5; i++) {
      g.state.waves.battle = startBattle(g, g.state.waves.next);
      g.endBattle(true);
    }
    expect(g.stat('waves.won').toNumber()).toBe(5);
    const goal = goals.find((x) => (x.done as any)?.stat === 'waves.won')!;
    expect(g.check(goal.done as any)).toBe(true);
    g.recompute();
    expect(g.isVisible('d_bell') || g.check({ stat: 'waves.won', gte: 5 })).toBe(true);
  });

  it('Niederlagen zählen nicht', () => {
    const g = new Game(content);
    g.state.waves.battle = startBattle(g, 1);
    g.endBattle(false);
    expect(g.stat('waves.won').toNumber()).toBe(0);
  });
});

describe('Spielstand v14 → v16 (Ladetest)', () => {
  function oldSave() {
    const g = new Game(content);
    const s: any = g.state;
    s.version = 14;
    s.nodes.b_longhouse = { tier: 1, level: 2 };
    s.discovered.b_longhouse = 12;
    s.viewed.b_longhouse = 1;
    s.stats['made:logs'] = D(500);
    s.waves.best = 7;
    s.log = [{ t: 5, text: 'Das Langhaus steht.', kind: 'info' }];
    return serialize(s);
  }

  it('waves.won wird aus der besten Welle abgeleitet', () => {
    const st = deserialize(oldSave(), content);
    expect(st.version).toBe(SAVE_VERSION);
    expect(st.stats['waves.won'].toNumber()).toBe(7);
    expect(st.stats['made:logs'].toNumber()).toBe(500);
  });

  it('Langhaus → Rathaus: Kennung, Entdeckt/Gesehen und Chronik umbenannt, Level bleibt', () => {
    const st: any = deserialize(oldSave(), content);
    expect(st.nodes.b_longhouse).toBeUndefined();
    expect(st.nodes.b_townhall).toEqual({ tier: 1, level: 2 });
    expect(st.discovered.b_townhall).toBe(12);
    expect(st.viewed.b_townhall).toBe(1);
    expect(st.log[0].text).toBe('Das Rathaus steht.');
    const g = new Game(content, st);
    expect(g.nodeName('b_townhall')).toContain('Rathaus');
    g.simulate(5);
    expect(g.node('b_townhall').level).toBe(2);
  });
});

describe('Waffen nur für Kampf (UMBAU-PLAN 2.8)', () => {
  it('heutige Inhalte: keine Waffe außerhalb von Truppen, Held, Türmen, Miliz und Militärgebäuden', () => {
    expect(validateContent(content).filter((e) => e.startsWith('Waffe'))).toEqual([]);
  });

  it('die Prüfung meldet Waffen bei anderen Abnehmern (Kosten, Verschleiß, Tribut, Füllgut)', () => {
    const c = {
      ...content,
      nodes: content.nodes.map((n) => structuredClone(n)),
      ages: content.ages.map((a) => ({ ...a, cost: { ...a.cost } })),
      balance: { ...content.balance, levelFill: { ...content.balance.levelFill, perAge: { ...content.balance.levelFill.perAge } } },
    };
    const hunter = c.nodes.find((n) => n.id === 'hunter')!;
    hunter.cost.tiers[1] = { ...hunter.cost.tiers[1], arrows: 10 };
    const e = hunter.effects.find((x) => x.type === 'produce') as any;
    e.wear = { res: 'bonespear', per: 24 };
    c.ages[0].cost = { ...c.ages[0].cost, swords: 1 };
    c.ages[1].cost = { ...c.ages[1].cost, swords: 1 };
    c.balance.levelFill.perAge[3] = [...c.balance.levelFill.perAge[3], 'arrows'];
    const errs = validateContent(c).filter((x) => x.startsWith('Waffe'));
    expect(errs.some((x) => x.includes('arrows als Kosten bei hunter'))).toBe(true);
    expect(errs.some((x) => x.includes('bonespear als Verschleiß bei hunter'))).toBe(true);
    expect(errs.some((x) => x.includes('Tribut'))).toBe(true);
    expect(errs.some((x) => x.includes('Füllgut'))).toBe(true);
  });

  it('der Jäger verschleißt ab Level 3 den Jagdspeer; der Werkplatz macht ihn', () => {
    const hunter = content.nodes.find((n) => n.id === 'hunter')!;
    const e = hunter.effects.find((x) => x.type === 'produce') as any;
    expect(e.wear.res).toBe('huntspear');
    const wb = content.nodes.find((n) => n.id === 'workbench')!;
    expect(wb.effects.some((x) => x.type === 'convert' && 'huntspear' in x.output)).toBe(true);
    expect(content.ages.find((a) => a.n === 2)!.cost.huntspear).toBeGreaterThan(0);
  });
});

describe('Heldenbegriffe je Klasse', () => {
  it('ohne Klasse Angriff/Geschwindigkeit/Reichweite, Fernkampf Schuss…, Nahkampf Schlag…', () => {
    const g = new Game(content);
    expect(['h_power', 'h_speed', 'h_reach'].map((id) => g.baseName(id))).toEqual(['Angriff', 'Geschwindigkeit', 'Reichweite']);
    g.choose('heroClass', 'ranged');
    expect(['h_power', 'h_speed', 'h_reach'].map((id) => g.baseName(id))).toEqual(['Schuss', 'Schussgeschwindigkeit', 'Reichweite']);
    g.state.nodes.h_speed = { tier: 1, level: 1 };
    expect(g.nodeName('h_speed')).toBe('Schussgeschwindigkeit I');
    const m = new Game(content);
    m.choose('heroClass', 'melee');
    expect(m.baseName('h_power')).toBe('Schlagstärke');
  });
});

describe('Nur den nächsten Schritt zeigen', () => {
  it('Andeutungen höchstens eine Epoche voraus; Vermächtnis im Ring seiner Epoche', () => {
    const g = new Game(content);
    for (const n of content.nodes) if (g.isTeased(n.id)) expect(g.epochOf(n.id)).toBeLessThanOrEqual(2);
    for (const c of content.categories) if (g.isTeased(c.id)) expect(c.ring).toBeLessThanOrEqual(2);
    expect(content.realms.find((r) => r.id === 'legacy')!.ring).toBe(4);
    g.state.age = 3;
    g.recompute();
    expect(g.isTeased('legacy')).toBe(true);
    // Gilden späterer Epochen (Dampfmaschine, Chipfabrik) bleiben verborgen
    expect(g.withinReach('gj_engineer')).toBe(false);
  });

  it('dieselbe Bedingung steht nur einmal in der Benötigt-Liste', () => {
    const g = new Game(content);
    for (const id of [...content.nodes.map((n) => n.id), ...content.categories.map((c) => c.id)]) {
      const keys = g.requirements(id).filter((i) => i.kind === 'cond').map((i) => JSON.stringify((i as any).cond));
      expect(new Set(keys).size).toBe(keys.length);
    }
  });
});

describe('Fähigkeiten nur während einer Welle', () => {
  it('ohne laufende Welle lässt sich keine Fähigkeit auslösen', () => {
    const g = new Game(content);
    g.choose('heroClass', 'melee');
    g.state.nodes.a_whirl = { tier: 1, level: 1 };
    g.recompute();
    expect(g.activateAbility('a_whirl')).toBe(false);
    g.state.waves.battle = startBattle(g, 1);
    expect(g.activateAbility('a_whirl')).toBe(true);
    const cd = content.nodes.find((n) => n.id === 'a_whirl')!.ability!.cooldown;
    expect(g.abilityCooldown('a_whirl')).toBeCloseTo(cd * content.balance.abilityCooldownMult);
  });
});
