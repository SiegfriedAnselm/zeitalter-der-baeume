// Runde 3, Phase 6.2: Bedienung (Spieltest 0.10.0) – Engine-Helfer für die Oberfläche: abgelöste Stufen, „Gelagert in“,
// Beförderungs-Kandidaten, Verwundete mit Restzeit.
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { finishLevel } from '../src/engine/game/shop';
import { gainXp, promotable, woundedList, woundResidents } from '../src/engine/residents';

const b = content.balance.residents;
const minFor = (L: number) => (L <= 1 ? 0 : b.levelMin[L - 2]);

describe('Abgelöste Stufen', () => {
  it('Holzlager II löst Holzlager I ab: supersededBy zeigt auf den Nachfolger, vorher nichts', () => {
    const g = new Game(content);
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    g.recompute();
    expect(g.supersededBy('woodstore')).toBeUndefined();
    finishLevel(g, 'woodstore_t2', 2, 1, false);
    expect(g.node('woodstore').off).toBe(true);
    expect(g.supersededBy('woodstore')).toBe('woodstore_t2');
    expect(g.supersededBy('woodstore_t2')).toBeUndefined();
  });
});

describe('Gelagert in', () => {
  it('Grundplatz + Lagergebäude (× Bonus) ergibt die Lagergrenze; abgelöste Stufen geben 0', () => {
    const g = new Game(content);
    const before = g.storedIn('logs')!;
    expect(before.base).toBe(70);
    expect(before.slots.every((x) => !x.active && x.amount.eq(0))).toBe(true);
    g.state.nodes.woodstore = { tier: 1, level: 3 };
    g.recompute();
    const info = g.storedIn('logs')!;
    const sum = info.slots.reduce((s, x) => s + x.amount.toNumber(), info.base);
    expect(Math.floor(sum * (1 + info.bonus))).toBe(g.cap('logs')!.toNumber());
    expect(info.slots.find((x) => x.id === 'woodstore')!.active).toBe(true);
    finishLevel(g, 'woodstore_t2', 2, 1, false);
    const after = g.storedIn('logs')!;
    expect(after.slots.find((x) => x.id === 'woodstore')!.amount.eq(0)).toBe(true);
    expect(after.slots.find((x) => x.id === 'woodstore_t2')!.active).toBe(true);
  });

  it('ohne Lagergrenze und beim Vorrat (Nahrung lagert in den Sorten): null', () => {
    const g = new Game(content);
    const noCap = content.resources.find((r) => r.baseCap === undefined && !content.resources.some((s) => s.pool === r.id));
    if (noCap) expect(g.storedIn(noCap.id)).toBeNull();
    const pool = content.resources.find((r) => content.resources.some((s) => s.pool === r.id));
    if (pool) expect(g.storedIn(pool.id)).toBeNull();
  });
});

describe('Bewohner schneller erreichen', () => {
  it('promotable listet genau die Bewohner mit möglicher Beförderung', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(promotable(g)).toEqual([]);
    const r = g.state.residents.list[0];
    gainXp(g, r, 'woodcutter', minFor(4));
    expect(promotable(g).map((x) => x.id)).toEqual([r.id]);
  });
});

describe('Verwundete einzeln', () => {
  it('Name und Restzeit, kürzeste zuerst; nach der Genesung weg', () => {
    const g = new Game(content);
    g.state.residents.auto = false;
    const [r] = woundResidents(g, 1);
    expect(r).toBeDefined();
    const list = woundedList(g);
    expect(list.map((x) => x.r.id)).toEqual([r.id]);
    expect(list[0].left).toBeCloseTo(b.woundSec / (1 + (g.stats['heal%'] ?? 0)));
    expect(woundedList(g, 'nirgends')).toEqual([]);
    g.simulate(b.woundSec + 2);
    expect(woundedList(g)).toEqual([]);
  });
});
