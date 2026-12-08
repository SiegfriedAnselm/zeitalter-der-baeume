import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { goals } from '../src/data/goals';
import { finishBattle, startBattle } from '../src/engine/combat';
import { effectValue } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { buyResident, epochCap, epochStores, fillableCap, residentBlock, residentCap, residentCost, residentCostAt, residentEpoch, residentMarks } from '../src/engine/residents';
import { validateContent } from '../src/engine/validate';
import { supersede } from '../src/engine/game/shop';
import { OldSaveError, SAVE_VERSION, deserialize, parseRaw, runMigrations, serialize } from '../src/engine/state';

/** Runde 3, Phase 2.8: Stände vor v18 werden beim Laden abgelehnt (Neustart); die alten Migrationen prüfen wir direkt. */
const migrateOld = (text: string) => runMigrations(parseRaw(text), content);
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
    g.setStage('woodstore', 2, 1);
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

  it('Phase 2.8: ein v14-Stand wird beim Laden sauber abgelehnt (Neustart)', () => {
    expect(() => deserialize(oldSave(), content)).toThrow(OldSaveError);
  });

  it('waves.won wird aus der besten Welle abgeleitet', () => {
    const st = migrateOld(oldSave());
    expect(st.version).toBe(SAVE_VERSION);
    expect(st.stats['waves.won'].toNumber()).toBe(7);
    expect(st.stats['made:logs'].toNumber()).toBe(500);
  });

  it('Langhaus → Rathaus: Kennung, Entdeckt/Gesehen und Chronik umbenannt, Level bleibt', () => {
    const st: any = migrateOld(oldSave());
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

// Runde 3, Phase 2.6 (Spieltest 0.8.0): Bewohnerkosten an den Lagern ausgerichtet
describe('Bewohnerkosten an den Lagern', () => {
  // Hotfix 0.9.9: Anteil je Epoche aus balance (statt fest ≥ 70 %), Bezug eine Lager-Stufe tiefer
  it('jeder Bewohner bis zur höchsten Grenze passt in die Lager seiner Epoche; der Marken-Bewohner kostet seinen Anker-Anteil', () => {
    const g = new Game(content);
    const marks = residentMarks(g);
    // Runde 3, Phase 3: Das Wohnhaus hat keine Obergrenze mehr – geprüft wird bis zur letzten Marke; das Wohnhaus muss
    // sie mit allen Gütern der Zukunft erreichen können (Level 16), danach steigen die Kosten weiter
    const last = marks[marks.length - 1][1];
    const maxCap = Math.min(residentCap(epochStoresAll(g)), last);
    const h = new Game(content);
    h.state.nodes.house = { tier: 1, level: content.nodes.find((n) => n.id === 'house')!.cost.table!.length + 1 };
    h.recompute();
    expect(residentCap(h)).toBeGreaterThanOrEqual(last);
    expect(residentCostAt(g, last + 10, true).food.toNumber()).toBeGreaterThan(residentCostAt(g, last, true).food.toNumber());
    for (let k = 2; k <= maxCap; k++) {
      const e = residentEpoch(g, k);
      for (const [r, v] of Object.entries(residentCostAt(g, k, true))) {
        const cap = epochCap(g, e, r);
        if (cap) expect(v.toNumber(), `Bewohner ${k} (E${e}): ${r}`).toBeLessThanOrEqual(cap.toNumber());
      }
    }
    const b = content.balance.residents;
    for (const [e, m] of marks) {
      const cost = residentCostAt(g, m, true);
      for (const [r, v] of Object.entries(cost)) {
        const x = b.extraCost.find((y) => r in y.cost);
        const anchor = x?.anchor ?? b.anchor;
        const share = anchor[e] ?? Object.entries(anchor).filter(([k]) => +k <= e).pop()?.[1] ?? Object.values(anchor)[0];
        if (x && m <= x.from) continue; // Zusatzgut beginnt genau hier mit seiner Grundmenge
        expect(v.toNumber() / epochCap(g, e, r)!.toNumber(), `Marke E${e} (Bewohner ${m}): ${r}`).toBeGreaterThanOrEqual(share * 0.99);
      }
    }
  });

  // Hotfix 0.9.9 (Spieltest): Marken weiter auseinander – vorher 7 → 8 in einem Schritt (Bewohner 8 kostete 12 000 Nahrung)
  it('die Bewohnerzahlen aus ages.ts sind die Marken: 10 (Ende E1), 20 (E2), 32 (E3), 45 (E4)', () => {
    const g = new Game(content);
    expect(residentMarks(g).slice(0, 4)).toEqual([[1, 10], [2, 20], [3, 32], [4, 45]]);
  });

  it('Hotfix 0.9.9: der nächste Bewohner kostet nie mehr als capShare des jetzigen Lagers', () => {
    const g = new Game(content);
    const share = content.balance.residents.capShare;
    g.state.age = 3;
    for (let i = 1; i < 25; i++) g.state.residents.list.push({ ...g.state.residents.list[0], id: 100 + i, name: 'B' + i });
    g.state.nodes.house = { tier: 1, level: 20 };
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.stats['made:cloth'] = D(1);
    g.recompute();
    const raw = residentCostAt(g, 26);
    const cost = residentCost(g);
    let clamped = false;
    for (const [r, v] of Object.entries(cost)) {
      const cap = fillableCap(g, r);
      if (cap && cap.gt(0)) expect(v.toNumber(), r).toBeLessThanOrEqual(Math.ceil(cap.toNumber() * share));
      if (v.lt(raw[r])) clamped = true;
    }
    expect(clamped).toBe(true);
    // volle Lager reichen also immer
    for (const r of Object.keys(cost)) g.setRes(r, g.cap(r)!);
    expect(residentBlock(g)).toBeNull();
  });

  it('Hotfix 0.9.9: die ersten 20 Bewohner kosten höchstens 500 Nahrung', () => {
    const g = new Game(content);
    for (let k = 2; k <= 20; k++) expect(residentCostAt(g, k, true).food.toNumber(), `Bewohner ${k}`).toBeLessThanOrEqual(500);
  });

  it('Ladetest: ein Stand mit 29 Bewohnern in E4 kann bei vollen Lagern wieder Bewohner kaufen', () => {
    const ref = epochStores(new Game(content), 4);
    const g = new Game(content);
    g.state.age = 4;
    g.state.nodes = structuredClone(ref.state.nodes);
    g.state.research.done = { ...ref.state.research.done };
    g.state.nodes.house = { tier: 1, level: 10 };
    for (let i = 1; i < 29; i++) g.state.residents.list.push({ ...g.state.residents.list[0], id: 100 + i, name: 'B' + i });
    g.state.stats['made:cloth'] = D(1);
    const s = deserialize(serialize(g.state), content);
    const h = new Game(content, s);
    h.recompute();
    expect(h.state.residents.list.length).toBe(29);
    for (const r of Object.keys(residentCost(h))) h.setRes(r, h.cap(r)!);
    expect(residentBlock(h)).toBeNull();
    expect(buyResident(h)).not.toBeNull();
    expect(h.state.residents.list.length).toBe(30);
  });
});

function epochStoresAll(g: Game): Game {
  // höchste erreichbare Bewohnergrenze: alle Knoten außer Vermächtnis auf Höchststand der letzten Epoche
  const h = new Game(content);
  // Runde 3, Phase 2.8: je Linie die letzte Stufe (eigener Knoten) fertig gelevelt
  for (const n of content.nodes) {
    if ((n.stage ?? 1) > 1 || g.catById.get(n.category)?.realm === 'legacy') continue;
    h.setStage(n.id, h.stagesOf.get(n.id)!.length, n.maxLevel ?? content.balance.maxLevel);
  }
  h.recompute();
  return h;
}

// 0.8.4 (Spielerwunsch): Die Wellen-Tafel zeigt gefallene Einheiten und verwundete Bewohner
describe('Verluste im Wellen-Ergebnis', () => {
  it('eine verlorene Welle meldet verwundete Bewohner und gefallene Einheiten mit Namen', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.flags.waveSeen = '1';
    g.state.nodes.b_barracks = { tier: 1, level: 1 };
    g.state.nodes.u_club = { tier: 1, level: 5 };
    g.state.army.units.club = { plain: 20, geared: 0 };
    for (let i = 1; i < 6; i++) g.state.residents.list.push({ ...g.state.residents.list[0], id: 200 + i, name: 'Bewohner' + i, woundedUntil: undefined });
    g.recompute();
    g.state.waves.battle = startBattle(g, 60);
    g.state.waves.battle.armyHp = 0; // Armee ganz aufgerieben
    g.endBattle(false);
    const last = g.state.waves.last!;
    expect(last.won).toBe(false);
    expect(last.wounded.length).toBeGreaterThan(0);
    for (const n of last.wounded) expect(g.state.residents.list.some((r) => r.name === n)).toBe(true);
    expect((last.fallen.club ?? 0) + last.saved).toBeGreaterThan(0);
  });

  it('Spielstand v16 → v17: altes Ergebnis bekommt leere Verlust-Angaben', () => {
    const g = new Game(content);
    g.state.waves.last = { wave: 3, won: true, killed: 4, total: 4, fame: 9, loot: {}, lost: {}, boss: false } as any;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 16;
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError); // Phase 2.8: vor dem Schnitt
    const s = migrateOld(JSON.stringify(raw));
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.waves.last).toMatchObject({ wave: 3, fallen: {}, saved: 0, wounded: [] });
  });
});

// Runde 3, Phase 2.8: Stufen als eigene Knoten
describe('Stufen als eigene Knoten', () => {
  it('Holzlager I → Holzlager II: eigener Knoten im Ring der nächsten Epoche, am Vorgänger', () => {
    const t2 = content.nodes.find((n) => n.id === 'woodstore_t2')!;
    const t1 = content.nodes.find((n) => n.id === 'woodstore')!;
    expect(t2).toMatchObject({ stage: 2, base: 'woodstore', after: 'woodstore' });
    expect(t2.ring).toBe(Math.max(t1.ring ?? 0, content.categories.find((c) => c.id === t1.category)!.ring) + 1);
    expect(validateContent(content)).toEqual([]);
  });

  it('die Prüfung meldet Stufen ohne Vorgänger und Lücken in den Epochen', () => {
    const bad = { ...content, nodes: content.nodes.map((n) => ({ ...n })) };
    const t2 = bad.nodes.find((n) => n.id === 'woodstore_t2')!;
    t2.ring = (t2.ring ?? 1) + 1;
    const t3 = bad.nodes.find((n) => n.id === 'woodstore_t3')!;
    t3.after = undefined;
    const errs = validateContent(bad);
    expect(errs.some((e) => e.includes('woodstore_t2') && e.includes('Epoche'))).toBe(true);
    expect(errs.some((e) => e.includes('woodstore_t3 ohne Vorgänger'))).toBe(true);
  });

  it('Einheitenlinien: jede Einheit hängt an ihrem Vorgänger (Fußtruppen, Fernkämpfer, Reiterei, Kriegsgerät)', () => {
    const lines = [
      ['club', 'spear', 'sword', 'pike', 'halberd', 'infantry', 'soldier', 'exo'],
      ['sling', 'archer', 'xbow', 'musket', 'rifle', 'sniper', 'drone'],
      ['scout', 'rider', 'knight', 'cuirassier'],
      ['cannon', 'tank', 'mech'],
    ];
    const byId = new Map(content.nodes.map((n) => [n.id, n]));
    for (const l of lines) {
      expect(byId.get('u_' + l[0])!.after).toBeUndefined();
      for (let i = 1; i < l.length; i++) expect(byId.get('u_' + l[i])!.after, l[i]).toBe('u_' + l[i - 1]);
    }
  });

  it('Lagerwert steigt nur: Stufe T Level 1 ist nie kleiner als Stufe T−1 auf dem letzten Level', () => {
    const g = new Game(content);
    for (const n of content.nodes) {
      if ((n.stage ?? 1) < 2) continue;
      const p = g.nodeById.get(n.after!)!;
      n.effects.forEach((e, i) => {
        if (e.type !== 'storage' && e.type !== 'stat') return;
        const a = effectValue(p.effects[i], p.stage ?? 1, p.maxLevel ?? content.balance.maxLevel, content.balance).toNumber();
        const b = effectValue(e, n.stage!, 1, content.balance).toNumber();
        expect(Math.abs(b), `${n.id} ${e.type}`).toBeGreaterThanOrEqual(Math.abs(a) - 1e-9);
      });
    }
  });

  it('Kauf der Stufe II löst Stufe I ab: Bewohner, Auslastung und Lager wandern mit, Lager schrumpft nie', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    g.state.nodes.b_warehouse = { tier: 1, level: 2 }; // Hürde für Holzlager II
    g.state.nodes.lumberjack = { tier: 1, level: 5, load: 0.5 };
    g.state.residents.list[0].at = 'lumberjack';
    g.recompute();
    const capBefore = g.cap('logs')!.toNumber();
    for (const r of Object.keys(g.buyInfo('woodstore_t2').cost)) g.setRes(r, g.cap(r) ?? D(1e9));
    expect(g.buy('woodstore_t2')).toBe(true);
    // Runde 3, Phase 3.6: erst im Bau (Stufe I wirkt weiter), dann fertig
    expect(g.node('woodstore').off).toBeUndefined();
    g.finishBuilds();
    expect(g.cap('logs')!.toNumber()).toBeGreaterThanOrEqual(capBefore);
    expect(g.node('woodstore').off).toBe(true);
    // Holzfäller II hat Hürden (Gilde, Förster) – die Ablösung selbst wie beim Kauf
    g.state.nodes.lumberjack_t2 = { tier: 2, level: 1 };
    supersede(g, 'lumberjack_t2');
    g.recompute();
    expect(g.node('lumberjack_t2').load).toBe(0.5);
    expect(g.state.residents.list[0].at).toBe('lumberjack_t2');
    expect(g.machines.lumberjack.max.toNumber()).toBe(0);
    expect(g.machines.lumberjack_t2.max.toNumber()).toBeGreaterThan(0);
    const s = deserialize(serialize(g.state), content);
    expect(new Game(content, s).node('woodstore').off).toBe(true);
  });
});
