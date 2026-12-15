import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { toolsByAge } from '../src/data/migrations';
import { weaves } from '../src/data/weave';
import { runBot } from '../src/engine/bot';
import { wearActive, wearOptions } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { fillWorkplaces } from '../src/engine/residents';
import { deserialize, OldSaveError, SAVE_VERSION, serialize } from '../src/engine/state';

/** Umbau Phase 4c – Werkzeuge als einzelne Güter: Herstellung, Verschleiß je Werkzeug, Wahl, Migration v10 → v11. */
const tools = content.resources.filter((r) => r.group === 'tools');
const byId = new Map(content.nodes.map((n) => [n.id, n]));

/** Ein Spiel mit Förster, Holzfäller (Stufe I Level 4 – ab hier verschleißt er Steinäxte) und viel Platz. */
function lumberGame(level = 4) {
  const g = new Game(content);
  g.setStage('forester', 2, 5);
  g.state.nodes.lumberjack = { tier: 1, level };
  g.setStage('woodstore', 2, 5);
  // Runde 3, Phase 2.5: Bestände werden auf die Lagergrenze gekappt – die Werkzeugkammer fasst die 100 Test-Werkzeuge
  g.state.nodes.toolstore = { tier: 1, level: 3 };
  g.state.res.trees = D(1e5);
  fillWorkplaces(g);
  return g;
}

describe('Phase 4c – Werkzeuge als Güter', () => {
  it('statt „Werkzeuge“ gibt es je Epoche vier einzelne Werkzeuge mit eigenem Lager', () => {
    expect(content.resources.some((r) => r.id === 'tools')).toBe(false);
    // Runde 3, Phase 2.5: dazu der Jagdspeer (Werkzeug des Jägers, UMBAU-PLAN 2.8)
    // Runde 3, Phase 10: dazu das Stahlwerkzeug des Mittelalters (Zeugschmiede)
    expect(tools.length).toBe(14);
    expect(tools.some((r) => r.id === 'huntspear')).toBe(true);
    for (const age of [1, 2, 3]) for (const id of toolsByAge[age]) expect(tools.some((r) => r.id === id), id).toBe(true);
    for (const t of tools) expect(t.storage, t.id).toBe('toolshed');
  });

  it('jedes Werkzeug hat einen Hersteller und mindestens drei Abnehmer („Wird gebraucht für“)', () => {
    const g = new Game(content);
    for (const t of tools) {
      expect(g.makersOf(t.id).length, t.id).toBeGreaterThan(0);
      const u = g.usedFor(t.id);
      const users = new Set([...u.inputs, ...u.costs, ...u.wear]);
      expect(users.size, t.id).toBeGreaterThanOrEqual(3);
      expect(u.wear.length, `${t.id} wird von niemandem verschlissen`).toBeGreaterThan(0);
    }
    // Hersteller: Werkbank (Steinzeit), Gießerei (Bronze), Zeugschmiede (Eisen)
    expect(g.makersOf('stonehammer').map((n) => n.id)).toEqual(['workbench']);
    expect(g.makersOf('chisel').map((n) => n.id)).toEqual(['foundry']);
    expect(g.makersOf('saw').map((n) => n.id)).toEqual(['toolsmith']);
    // Runde 3, Phase 3: Der Werkplatz ist eine Tätigkeit des Holzfällers (Berufsbaum, SPIELDESIGN 9.5); den
    // Werkzeugmacher gibt es nicht mehr
    expect(byId.get('workbench')!.job).toBe('woodcutter');
    expect(content.professions.find((p) => p.id === 'toolmaker')).toBeUndefined();
  });

  it('neue Knoten folgen den Verflechtungs-Regeln (Leiter, Hürden, Forschung für Stufe II)', () => {
    for (const id of ['workbench', 'toolstore', 'toolsmith']) {
      expect(weaves[id], id).toBeDefined();
      const n = byId.get(id)!;
      expect(n.cost.levels?.[0]?.length ?? 0, id).toBeGreaterThan(1); // Runde 3: Leiter steckt in cost.levels
      expect(n.gates?.level?.[5], id).toBeDefined();
      expect(n.gates?.tier?.[2], id).toBeDefined();
    }
  });

  it('Steinwerkzeuge verschleißen ab Stufe I Level 4, nicht früher', () => {
    const lj = byId.get('lumberjack')!;
    const e = lj.effects.find((x) => x.type === 'produce' || x.type === 'convert')!;
    expect(wearActive(e, 1, 3)).toBe(false);
    expect(wearActive(e, 1, 4)).toBe(true);
    expect(wearActive(e, 2, 1)).toBe(true);
    const g = lumberGame(3);
    g.simulate(30);
    expect(g.activeTool('lumberjack')).toBeUndefined();
    expect(g.machines.lumberjack.worn).toBeFalsy();
  });

  // Runde 3, Phase 2: Werkplatz (ersetzt die Werkbank) mit Speer, Pfeilspitzen und Bast als weitere Rezepte
  it('Werkplatz: mehrere Rezepte, Automatik macht das Knappste und wartet, wenn der Vorrat reicht', () => {
    const g = new Game(content);
    g.state.nodes.workbench = { tier: 1, level: 3 };
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    g.state.nodes.stonestore = { tier: 1, level: 5 };
    g.state.nodes.reedstore = { tier: 1, level: 5 };
    g.state.nodes.toolstore = { tier: 1, level: 5 };
    g.state.nodes.armory_store = { tier: 1, level: 5 };
    g.recompute();
    for (const r of ['logs', 'stone', 'ropes', 'flint', 'bones', 'bark']) g.state.res[r] = D(1e3);
    g.state.res.stonehammer = D(20);
    g.state.res.stoneaxe = D(20);
    g.state.res.scraper = D(20);
    // Speer, Spitzen und Fasern reichen – nur der Grabstock fehlt
    g.state.res.bonespear = D(20);
    g.state.res.huntspear = D(20); // Runde 3, Phase 2.5: Jagdspeer als weiteres Rezept
    g.state.res.arrowheads = D(200);
    g.state.res.fibers = D(200);
    fillWorkplaces(g);
    g.simulate(5);
    // Grabstock (0 Vorrat) liegt am weitesten unter dem Bedarf
    expect(content.nodes.find((n) => n.id === 'workbench')!.effects[g.machines.workbench.recipe!].type).toBe('convert');
    expect(Object.keys((byId.get('workbench')!.effects[g.machines.workbench.recipe!] as any).output)).toEqual(['diggingstick']);
    expect(g.res('diggingstick').toNumber()).toBeGreaterThan(0);
    // Eigene Wahl bleibt (Rezept 1 = Steinhammer)
    g.setRecipe('workbench', 1);
    const before = g.res('stonehammer').toNumber();
    g.simulate(60);
    expect(g.res('stonehammer').toNumber()).toBeGreaterThan(before);
    // Alles über dem Bedarf: Die Automatik wartet und verbraucht nichts
    g.setRecipe('workbench', undefined);
    for (const t of [...toolsByAge[1], 'bonespear', 'huntspear', 'arrowheads', 'fibers']) g.state.res[t] = D(500);
    const logs = g.res('logs').toNumber();
    g.simulate(30);
    expect(g.machines.workbench.limit).toBe('stocked');
    expect(g.res('logs').toNumber()).toBeCloseTo(logs, 5);
  });

  it('Wahl beim Verschleiß: besseres Werkzeug hält länger und gibt Bonus, billiges bleibt möglich', () => {
    const lj = byId.get('lumberjack')!;
    const e = lj.effects.find((x) => x.type === 'produce' || x.type === 'convert')!;
    const opts = wearOptions((e as any).wear);
    expect(opts.map((o) => o.res)).toEqual(['stoneaxe', 'saw']);
    expect(opts[1].per).toBeGreaterThan(opts[0].per);
    expect(opts[1].bonus).toBeGreaterThan(0);

    // Automatik: die Säge, sobald eine da ist
    const auto = lumberGame();
    auto.state.res.stoneaxe = D(100);
    auto.state.res.saw = D(100);
    auto.simulate(60);
    expect(auto.activeTool('lumberjack')?.res).toBe('saw');
    expect(auto.machines.lumberjack.tool).toBe('saw');
    // Billig gewählt: Steinaxt, auch wenn Sägen da sind
    const cheap = lumberGame();
    cheap.state.res.stoneaxe = D(100);
    cheap.state.res.saw = D(100);
    cheap.setTool('lumberjack', 'stoneaxe');
    cheap.simulate(60);
    expect(cheap.activeTool('lumberjack')?.res).toBe('stoneaxe');
    expect(cheap.res('saw').toNumber()).toBe(100);
    expect(cheap.res('stoneaxe').toNumber()).toBeLessThan(100);
    // Mit Säge mehr Stämme (Bonus), und sie hält länger (weniger verbraucht je Stamm)
    const sawLogs = auto.stat('made:logs').toNumber();
    const axeLogs = cheap.stat('made:logs').toNumber();
    expect(sawLogs / axeLogs).toBeCloseTo(1 + opts[1].bonus!, 1);
    const sawPer = sawLogs / (100 - auto.res('saw').toNumber());
    const axePer = axeLogs / (100 - cheap.res('stoneaxe').toNumber());
    expect(sawPer).toBeGreaterThan(axePer * 1.5);
  });

  // Runde 3: ohne Werkzeug 25 % statt 50 % (PK 0.3, ENTSCHEIDUNGEN.md) – nie Stillstand bleibt
  it('fehlt das Werkzeug, arbeitet das Glied mit 25 % – nie Stillstand', () => {
    const none = lumberGame();
    none.simulate(60);
    expect(none.machines.lumberjack.worn).toBe(true);
    const half = none.stat('made:logs').toNumber();
    expect(half).toBeGreaterThan(0);
    const full = lumberGame();
    full.state.res.stoneaxe = D(100);
    full.simulate(60);
    expect(content.balance.wearMissing).toBe(0.25);
    expect(half / full.stat('made:logs').toNumber()).toBeCloseTo(content.balance.wearMissing, 1);
    // Gewähltes Werkzeug fehlt: auch dann nur 25 %, keine Säge als stiller Ersatz
    const chosen = lumberGame();
    chosen.state.res.stoneaxe = D(100);
    chosen.setTool('lumberjack', 'saw');
    chosen.simulate(60);
    expect(chosen.machines.lumberjack.worn).toBe(true);
    expect(chosen.res('stoneaxe').toNumber()).toBe(100);
  });

  it('alle Werkzeuge zählen zusammen als „Werkzeuge“ (Heureka Metallurgie, Eisenpflug)', () => {
    const g = lumberGame();
    g.state.res.stoneaxe = D(100);
    g.simulate(120);
    expect(g.stat('worn:tools').toNumber()).toBeCloseTo(g.stat('worn:stoneaxe').toNumber(), 6);
    expect(g.stat('worn:tools').toNumber()).toBeGreaterThan(0);
    const w = new Game(content);
    w.state.nodes.workbench = { tier: 1, level: 1 };
    w.state.res.logs = D(50);
    fillWorkplaces(w);
    w.simulate(60);
    expect(w.stat('made:tools').toNumber()).toBeGreaterThan(0);
    expect(content.research.find((r) => r.id === 'metallurgy')?.eureka?.cond).toMatchObject({ stat: 'made:tools' });
  });

  it('Rezept- und Werkzeugwahl bleiben im Spielstand', () => {
    const g = lumberGame();
    g.state.nodes.workbench = { tier: 1, level: 1 };
    g.setTool('lumberjack', 'saw');
    g.setRecipe('workbench', 2);
    const s = deserialize(serialize(g.state), content);
    expect(s.nodes.lumberjack.tool).toBe('saw');
    expect(s.nodes.workbench.recipe).toBe(2);
  });
});

describe('Spielstand v10 → v11 (Phase 4c)', () => {
  const oldRaw = (age: number, tools: number) => {
    const g = new Game(content);
    g.state.age = age;
    g.state.nodes.foundry = { tier: 1, level: 3 };
    g.setStage('lumberjack', 2, 2);
    g.state.stats['made:tools'] = D(77);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 10;
    raw.res.tools = '§' + tools;
    for (const t of tools ? Object.values(toolsByAge).flat() : []) delete raw.res[t];
    return JSON.stringify(raw);
  };

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: verteilt alte Werkzeuge auf die Werkzeuge der Epoche', () => {
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(13);
    for (const [age, tools] of [[2, 41], [1, 8], [5, 4]]) expect(() => deserialize(oldRaw(age, tools), content)).toThrow(OldSaveError);
  });

  it('Spielstand-Schnitt: der alte Stand bleibt als Rohtext erhalten – vorher: der alte Stand lädt und läuft weiter', () => {
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    const raw = oldRaw(2, 40);
    try {
      deserialize(raw, content);
      expect.unreachable();
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(raw);
      expect((e as OldSaveError).version).toBe(10);
    }
  });
});

describe('Phase 4c – beide Werkzeug-Wege spielbar', () => {
  it('Bot mit „immer billigem Werkzeug“ erreicht die Bronzezeit wie der Bot mit Automatik', () => {
    const cheap = runBot(content, { seconds: 4.5 * 3600, tools: 'cheap' });
    expect(cheap.ages.find((a) => a.age === 2)).toBeDefined();
    const idle = cheap.idle.filter((x) => x.from >= 1800).reduce((m, x) => Math.max(m, x.length), 0);
    expect(idle).toBeLessThanOrEqual(300);
  }, 120000);
});
