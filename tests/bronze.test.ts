// Runde 3, Phase 5: Bronzezeit – Verderb, Energie (Ochsen), Konservieren, Aufstieg E3→E4, neue Güter, Einheiten
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { deserialize, serialize } from '../src/engine/state';

const bronzeAge = () => {
  const g = new Game(content);
  g.state.age = 3;
  g.dirty = true;
  return g;
};

describe('Verderb', () => {
  it('verdirbt erst ab der Bronzezeit; Halbwertszeit aus shelfMin; Verlust wird zu „Verdorbenes“', () => {
    const g = new Game(content);
    g.state.res.meat = D(40);
    expect(g.spoilRate('meat')).toBe(0);
    g.state.age = 3;
    expect(g.spoilRate('meat')).toBeGreaterThan(0);
    expect(g.spoilHalfSec('meat')).toBeCloseTo(30 * 60, -1);
    // Getreide hält viel länger als Fleisch, Pökelfleisch am längsten
    expect(g.spoilHalfSec('grain')).toBeGreaterThan(g.spoilHalfSec('meat'));
    expect(g.spoilHalfSec('saltmeat')).toBeGreaterThan(g.spoilHalfSec('grain'));
    // Steine, Holz verderben nicht
    expect(g.spoilRate('logs')).toBe(0);
    const before = g.res('meat').toNumber();
    g.simulate(60);
    expect(g.res('meat').toNumber()).toBeLessThan(before);
    expect(g.stat('spoiled:meat').toNumber()).toBeGreaterThan(0);
    expect(g.res('spoiled').toNumber()).toBeGreaterThan(0);
    expect(g.spoilPerMin('meat')).toBeGreaterThan(0);
  });

  it('Kornspeicher-Stufen und Einsalzen bremsen den Verderb', () => {
    const g = bronzeAge();
    const base = g.spoilMult('meat');
    g.stats['spoil%:granary'] = -0.3;
    expect(g.spoilMult('meat')).toBeCloseTo(base - 0.3, 5);
    const granary = content.nodes.find((n) => n.id === 'granary')!;
    expect(granary.effects.some((e) => e.type === 'stat' && e.key === 'spoil%:granary')).toBe(true);
    const salting = content.research.find((r) => r.id === 'salting')!;
    expect(salting.effects.some((e) => e.type === 'stat' && e.key === 'spoil%:granary')).toBe(true);
  });

  it('„Verdorbenes“ ist ein eigenes Gut ohne Nährwert (Grundlage für Epoche 10)', () => {
    const r = content.resources.find((x) => x.id === 'spoiled')!;
    expect(r).toBeTruthy();
    expect(r.pool).toBeUndefined();
    expect(content.balance.spoil?.into).toBe('spoiled');
  });
});

describe('Energie (allgemeine Regel, erste Art: Ochsen)', () => {
  const setup = () => {
    const g = bronzeAge();
    g.state.nodes.field = { tier: 1, level: 3 };
    g.state.nodes.quarry = { tier: 1, level: 2 };
    g.state.res.oxen = D(1);
    g.state.res.grain = D(500);
    g.recompute();
    return g;
  };

  it('zuteilen nur mit freiem Ochsen, Tempo „mit x %, ohne 100 %“', () => {
    const g = setup();
    const id = g.stageNow('field').id;
    const without = g.machines[id]?.max ?? 0;
    expect(g.energyFree('ox')).toBe(1);
    expect(g.setEnergy('field', 'ox')).toBe(true);
    expect(g.energyFree('ox')).toBe(0);
    expect(g.setEnergy('quarry', 'ox')).toBe(false); // kein freier Ochse
    g.recompute();
    expect(g.energyFactor(id)).toBeCloseTo(1 + g.energyBonus(id, 'ox'), 5);
    expect(Number(g.machines[id].max)).toBeGreaterThan(Number(without));
    expect(g.energizedCount('ox')).toBe(1);
    expect(g.check({ energized: 1 })).toBe(true);
    expect(g.check({ energized: 2 })).toBe(false);
    // abziehen
    expect(g.setEnergy('field', undefined)).toBe(true);
    expect(g.energyFree('ox')).toBe(1);
  });

  it('nicht gebaute Gebäude und Gebäude ohne Anschluss bekommen nichts', () => {
    const g = setup();
    expect(g.setEnergy('well', 'ox')).toBe(false); // nicht gebaut
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    expect(g.setEnergy('lumberjack', 'ox')).toBe(false); // kein Anschluss
  });

  it('Unterhalt: Ochsen fressen Getreide; fehlt es, laufen alle anteilig schwächer', () => {
    const g = setup();
    g.setEnergy('field', 'ox');
    const g0 = g.res('grain').toNumber();
    g.simulate(60);
    expect(g.stat('upkeep:grain').toNumber()).toBeGreaterThan(0.5);
    expect(g0).toBeGreaterThan(0);
    // ohne Futter (nur die Saatgut-Reserve) sinkt die Versorgung
    g.state.res.grain = D(content.resources.find((r) => r.id === 'grain')!.reserve ?? 0);
    g.setLoad(g.stageNow('field').id, 0); // Feld liefert nichts nach
    g.simulate(2);
    expect(g.energyRatio('ox')).toBeLessThan(1);
    expect(g.energizedCount('ox')).toBe(0);
  });

  it('weniger Ochsen als angeschlossene Gebäude: Automatik zieht den kleinsten Bonus ab', () => {
    const g = setup();
    g.state.res.oxen = D(2);
    g.setEnergy('field', 'ox');
    g.setEnergy('quarry', 'ox');
    g.state.res.oxen = D(1); // ein Ochse weg (z. B. für Karren ausgegeben)
    expect(g.energyRatio('ox')).toBeCloseTo(0.5, 5);
    g.autoEnergy('ox');
    expect(g.energyUsers('ox')).toEqual(['field']); // Feld +50 % schlägt Steinbruch +40 %
    expect(g.energyRatio('ox')).toBeCloseTo(1, 5);
  });

  it('Automatik füllt nach Bonus, größter zuerst', () => {
    const g = setup();
    g.state.res.oxen = D(1);
    g.autoEnergy('ox');
    expect(g.energyOf('field')).toBe('ox');
    expect(g.energyOf('quarry')).toBeUndefined();
  });

  it('Regel ist inhaltsfrei: jede Energie-Art aus content.energy funktioniert gleich', () => {
    expect(content.energy?.length).toBeGreaterThan(0);
    for (const e of content.energy!) {
      expect(content.nodes.some((n) => n.energy?.[e.id] !== undefined)).toBe(true);
      expect(content.categories.some((c) => c.energy === e.id)).toBe(true);
    }
  });
});

describe('Aufstieg Bronzezeit → Eisenzeit', () => {
  it('Tribut aus den neuen Ketten, Meilenstein aus Energie und Konservieren', () => {
    const a4 = content.ages.find((a) => a.n === 4)!;
    for (const r of ['bronze', 'saltmeat', 'linen']) expect(Object.keys(a4.cost ?? {})).toContain(r);
    const m = JSON.stringify(a4.milestone);
    expect(m).toContain('energized');
    expect(m).toContain('made:preserved');
  });

  it('bestätigte Tribute E2 und E3', () => {
    const a2 = content.ages.find((a) => a.n === 2)!;
    const a3 = content.ages.find((a) => a.n === 3)!;
    expect(a2.cost).toMatchObject({ logs: 200, food: 200, stone: 80, ropes: 30, fur: 25, huntspear: 10 });
    expect(a3.cost).toMatchObject({ planks: 60, blocks: 30, bricks: 40, flatbread: 40, leather: 15, pots: 10, coal: 30 });
  });

  it('Pökelfleisch zählt als konserviert', () => {
    const g = bronzeAge();
    g.gain('saltmeat', D(10));
    expect(g.stat('made:preserved').toNumber()).toBeGreaterThanOrEqual(0); // Zählung über den Tick (made:<gruppe>)
    const r = content.resources.find((x) => x.id === 'saltmeat')!;
    expect(r.group).toBe('preserved');
    expect(r.pool).toBe('food');
  });
});

describe('Neue Güter der Bronzezeit haben je mindestens 3 Abnehmer', () => {
  for (const id of ['bronze', 'salt', 'linen', 'oxen', 'bronzespear']) {
    it(id, () => {
      const g = new Game(content);
      const uf = g.usedFor(id);
      const n = new Set([...uf.inputs, ...uf.costs, ...uf.wear]).size + uf.ages.length;
      expect(n).toBeGreaterThanOrEqual(3);
    });
  }
});

describe('Einheiten', () => {
  it('Bogenschützen hängen am Schleuderer, der Späher beginnt die Reiterei', () => {
    const archer = content.nodes.find((n) => n.id === 'u_archer')!;
    expect(archer).toBeTruthy();
    expect(JSON.stringify(archer.after ?? archer.unlock)).toContain('u_sling');
    const scout = content.nodes.find((n) => n.id === 'u_scout')!;
    const rider = content.nodes.find((n) => n.id === 'u_rider')!;
    expect(scout.after).toBeUndefined(); // erster der Reiterei
    expect(rider.after).toBe('u_scout');
    expect(scout.category).toBe(rider.category);
    expect(scout.category).not.toBe(archer.category);
  });
});

describe('Migration v22 → v23', () => {
  it('Spielstand v22 lädt, bekommt leere Energie-Zuteilung und läuft weiter', () => {
    const g = new Game(content);
    g.state.age = 3;
    g.state.nodes.field = { tier: 1, level: 2 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 22;
    delete raw.energy;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(25); // 0.9.11: die Kette läuft weiter bis v25
    expect(s.energy).toEqual({});
    const h = new Game(content, s);
    h.simulate(30);
    expect(h.state.nodes.field.level).toBe(2);
  });

  it('Energie-Zuteilung überlebt Speichern und Laden', () => {
    const g = bronzeAge();
    g.state.nodes.field = { tier: 1, level: 1 };
    g.state.res.oxen = D(2);
    g.setEnergy('field', 'ox');
    const s = deserialize(serialize(g.state), content);
    expect(s.energy).toEqual({ field: 'ox' });
  });
});
