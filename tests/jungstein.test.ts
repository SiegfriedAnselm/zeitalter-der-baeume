// Runde 3, Phase 4: Jungsteinzeit, levelbare Forschung, Aufstieg mit drei Bedingungen, Rezept-Ampel, Produktionslinien
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { deserialize, serialize } from '../src/engine/state';

const b = content.balance;

describe('Forschung: levelbar, 1 aktiv + 1 wartend', () => {
  it('Warteschlange fasst zwei, Level steigen, Zeit und Kosten wachsen', () => {
    const g = new Game(content);
    expect(b.researchQueue).toBe(2);
    const r = content.research[0];
    g.state.flags['research:' + r.id] = '1';
    expect(g.researchLevel(r.id)).toBe(0);
    const t1 = g.researchTime(r.id, 1);
    const t2 = g.researchTime(r.id, 2);
    const c1 = g.researchCost(r.id, 1);
    const c2 = g.researchCost(r.id, 2);
    expect(t2).toBeGreaterThan(t1);
    expect(c2.gt(c1)).toBe(true);
    // Level 2 bringt mehr als Level 1 (kleiner Bonus je Level)
    const sum = (es: ReturnType<Game['researchEffects']>) => es.reduce((a, e) => a + ('amount' in e ? Number(e.amount) : 0), 0);
    expect(sum(g.researchEffects(r.id, 2))).toBeGreaterThan(sum(g.researchEffects(r.id, 1)));
    expect(g.researchMaxLevel(r.id)).toBe(b.research.maxLevel);
  });

  it('abgeschlossene Forschung zählt Level, die Summe ist ein Meilenstein', () => {
    const g = new Game(content);
    g.state.research.done.firemaking = 0;
    g.state.research.done.toolmaking = 0;
    g.state.research.level = { firemaking: 3, toolmaking: 2 };
    expect(g.researchLevelSum()).toBe(5);
    expect(g.check({ researchLevels: 5 })).toBe(true);
    expect(g.check({ researchLevels: 6 })).toBe(false);
  });
});

describe('Migration v21 → v22', () => {
  it('laufende Forschung bleibt (Warteschlange samt Fortschritt), Erforschtes wird Level 1, Feld bekommt Saatgut', () => {
    const g = new Game(content);
    g.state.research.done.firemaking = 0;
    g.state.research.queue = ['toolmaking', 'knots', 'pottery'];
    g.state.research.progress = 42;
    g.state.nodes.field = { tier: 1, level: 1 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 21;
    delete raw.research.level;
    raw.res.grain = '0';
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(23); // Runde 3, Phase 5: die Kette läuft weiter bis v23
    expect(s.research.queue).toEqual(['toolmaking', 'knots', 'pottery']);
    expect(s.research.progress).toBe(42);
    expect(s.research.level.firemaking).toBe(1);
    expect(Number(s.res.grain.toString())).toBeGreaterThanOrEqual(10);
    // und der Stand läuft weiter
    const h = new Game(content, s);
    h.simulate(30);
    expect(h.state.research.progress).toBeGreaterThan(0);
  });
});

describe('Jungsteinzeit: Feld mit Saatgut, Brunnen, neue Ketten', () => {
  it('das Feld bringt beim Bau 10 Korn mit, die Saat-Reserve bleibt fürs Feld', () => {
    const g = new Game(content);
    expect(content.resources.find((r) => r.id === 'grain')!.reserve).toBe(10);
    g.state.nodes.well = { tier: 1, level: 1 };
    g.state.nodes.oven = { tier: 1, level: 1 };
    g.setRes('grain', D(10));
    g.setRes('logs', D(50));
    g.recompute();
    g.simulate(60);
    // der Steinofen darf das Saatgut nicht aufessen
    expect(g.state.res.grain?.gte(10) ?? false).toBe(true);
    expect(g.res('flatbread').toNumber()).toBe(0);
  });

  it('Feld vermehrt Korn mit Wasser aus dem Brunnen, auch ohne Bauern', () => {
    const g = new Game(content);
    g.state.residents.auto = false;
    for (const id of ['field', 'well']) g.state.nodes[id] = { tier: 1, level: 1 };
    g.setRes('grain', D(10));
    g.recompute();
    g.simulate(300);
    expect(g.res('grain').toNumber()).toBeGreaterThan(10);
  });

  it('neue Güter haben Erzeuger: Wasser, Fladenbrot, Lehm, Ziegel, Asche, Tongefäße, Leder', () => {
    for (const res of ['water', 'flatbread', 'clay', 'bricks', 'ash', 'pots', 'leather'])
      expect((content.recipes ?? []).some((r) => r.output[res] !== undefined || r.byproducts[res] !== undefined), res).toBe(true);
  });

  it('Herstellung (Gefäße) in der Wirtschaft, Brennofen bei den Rohstoffen', () => {
    const cat = (id: string) => content.categories.find((c) => c.id === content.nodes.find((n) => n.id === id)!.category)!;
    expect(cat('potworks').realm).toBe('economy');
    expect(cat('brickkiln').realm).toBe('resources');
    expect(cat('claypit').realm).toBe('resources');
  });

  it('neue Gebäude haben Bauzeiten', () => {
    const g = new Game(content);
    for (const id of ['well', 'oven', 'pen', 'tannery', 'claypit', 'brickkiln', 'potworks', 'ancestorfire']) expect(g.hasBuildTime(id), id).toBe(true);
  });
});

describe('Aufstieg: Wellenziel, Tribut, Meilenstein', () => {
  it('jede Epoche ab 2 hat ein Wellenziel, Tribut und (E2, E3) einen Meilenstein', () => {
    for (const a of content.ages.filter((x) => x.n >= 2 && x.n <= 9)) {
      expect(a.wave, `E${a.n}`).toBeGreaterThan(0);
      expect(Object.keys(a.cost).length, `E${a.n}`).toBeGreaterThan(0);
    }
    expect(content.ages.find((a) => a.n === 2)!.milestone?.length).toBeGreaterThan(0);
    expect(content.ages.find((a) => a.n === 3)!.milestone?.length).toBeGreaterThan(0);
  });

  it('ohne Wellenziel kein Aufstieg, mit allen drei schon', () => {
    const g = new Game(content);
    const a2 = content.ages.find((a) => a.n === 2)!;
    for (const [r, n] of Object.entries(a2.cost)) g.setRes(r, D(n as number).times(2));
    for (const [r] of Object.entries(a2.cost)) if (g.cap(r)) g.setRes(r, D((a2.cost as any)[r]));
    let ai = g.ageInfo()!;
    expect(ai.waveOk).toBe(false);
    expect(ai.reqsOk).toBe(false);
    g.state.waves.best = a2.wave;
    // Meilenstein: vier Bewohner mit Beruf
    const rs = g.state.residents;
    for (let i = 0; i < 4; i++) rs.list.push({ id: rs.nextId++, name: 'X' + i, female: false, at: null, xp: {}, career: [{ job: 'gatherer', t: 0 }], origin: 'root' } as any);
    g.recompute();
    ai = g.ageInfo()!;
    expect(ai.waveOk).toBe(true);
    expect(ai.milestoneOk).toBe(true);
    expect(ai.tributeOk).toBe(true);
    expect(ai.reqsOk).toBe(true);
  });
});

describe('Rezept-Ampel und Produktionslinien', () => {
  it('Brennofen: Lehm grün, Holzkohle rot ohne Köhlerei, Sprung zur Köhlerei', () => {
    const g = new Game(content);
    g.state.age = 2;
    // gebaute Knoten sind im Spiel immer entdeckt; die Köhlerei ist entdeckt, aber nicht gebaut
    for (const id of ['claypit', 'brickkiln', 'well']) g.state.nodes[id] = { tier: 1, level: 1 };
    for (const id of ['claypit', 'brickkiln', 'well', 'charcoal']) g.state.discovered[id] = 0;
    g.recompute();
    g.checkDiscoveries(true);
    g.simulate(30);
    const ing = g.recipeIngredients('brickkiln').flat();
    expect(ing.find((x) => x.res === 'clay')!.light).toBe('green');
    expect(ing.find((x) => x.res === 'coal')!.light).not.toBe('green');
    expect(g.firstMissingIngredient('brickkiln')!.source!.node).toBe('charcoal');
    // mit Köhlerei grün
    g.state.nodes.charcoal = { tier: 1, level: 1 };
    g.recompute();
    g.simulate(1);
    expect(g.recipeIngredients('brickkiln').flat().find((x) => x.res === 'coal')!.light).toBe('green');
  });

  it('Linien: Lehmgrube → Brennofen, rot, wenn dem Brennofen die Holzkohle fehlt', () => {
    const g = new Game(content);
    g.state.age = 2;
    // gebaute Knoten sind im Spiel immer entdeckt; die Köhlerei ist entdeckt, aber nicht gebaut
    for (const id of ['claypit', 'brickkiln', 'well']) g.state.nodes[id] = { tier: 1, level: 1 };
    for (const id of ['claypit', 'brickkiln', 'well', 'charcoal']) g.state.discovered[id] = 0;
    g.recompute();
    g.checkDiscoveries(true);
    g.simulate(60);
    const f = g.flows('stone');
    expect(f.some((x) => x.from === 'claypit' && x.to === 'brickkiln' && x.res === 'clay')).toBe(true);
    expect(f.some((x) => x.to === 'brickkiln' && x.res === 'coal' && x.state === 'missing')).toBe(true);
    expect(f.some((x) => x.from === 'well' && x.to === 'claypit')).toBe(true);
  });
});
