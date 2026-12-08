import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { buyResident, fillableCap, jobLevel, levelProgress, residentBlock, residentPrice, storeNodesFor, xpLevel } from '../src/engine/residents';
import { SAVE_VERSION, deserialize, serialize } from '../src/engine/state';

// 0.9.10 (Spieler): Bewohner kosten höchstens 60 % des Lagers; nach 3 Käufen zum Höchstpreis muss ein Lager wachsen.

/** Stand in der Bronzezeit mit `n` Bewohnern, viel Wohnraum und gebauten Nahrungs-Sammlern – der Preis liegt am Deckel. */
function capped(n = 25): Game {
  const g = new Game(content);
  g.state.age = 3;
  for (let i = 1; i < n; i++) g.state.residents.list.push({ ...g.state.residents.list[0], id: 100 + i, name: 'B' + i });
  g.state.nodes.house = { tier: 1, level: 20 };
  for (const id of ['hunter', 'gatherer', 'lumberjack', 'sawmill', 'granary', 'woodstore']) g.state.nodes[id] = { tier: 1, level: 1 };
  g.state.stats['made:cloth'] = D(1);
  g.recompute();
  return g;
}
const fill = (g: Game) => {
  for (const r of Object.keys(residentPrice(g).cost)) g.setRes(r, g.cap(r)!);
  for (const sort of content.resources.filter((x) => x.pool === 'food')) if (g.cap(sort.id)) g.setRes(sort.id, g.cap(sort.id)!);
};

describe('Bewohner zum Höchstpreis (0.9.10)', () => {
  it('der Preis liegt bei höchstens 60 % des füllbaren Lagers und meldet die gedeckelten Güter', () => {
    const g = capped();
    const { cost, capped: cp } = residentPrice(g);
    expect(cp.length).toBeGreaterThan(0);
    for (const r of cp) expect(cost[r].toNumber()).toBe(fillableCap(g, r)!.mul(content.balance.residents.capShare).ceil().toNumber());
  });

  it('drei Käufe zum Höchstpreis, dann Sperre bis ein Lager wächst; danach wieder drei', () => {
    const g = capped();
    const max = content.balance.residents.capBuys;
    expect(max).toBe(3);
    for (let i = 0; i < max; i++) {
      fill(g);
      expect(residentBlock(g), `Kauf ${i + 1}`).toBeNull();
      expect(buyResident(g)).not.toBeNull();
    }
    fill(g);
    const b = residentBlock(g);
    expect(b?.kind).toBe('store');
    expect(buyResident(g)).toBeNull();
    // Ein Lager der gedeckelten Güter wächst (Forschung/Level: hier über die Lagergrenze-Kennzahl)
    const res = (b as { kind: 'store'; res: string[] }).res;
    const stores = storeNodesFor(g, res[0]);
    expect(stores.length).toBeGreaterThan(0);
    const st = stores[0];
    g.state.nodes[st.id] = { tier: g.state.nodes[st.id]?.tier ?? 1, level: (g.state.nodes[st.id]?.level ?? 0) + 2 };
    g.recompute();
    fill(g);
    expect(residentBlock(g)).toBeNull();
    expect(buyResident(g)).not.toBeNull();
    expect(g.state.residents.capBuys.n).toBe(1);
  });

  it('ohne sichtbares Lager für die gedeckelten Güter gibt es keine Sperre (das Dorf sitzt nie fest)', () => {
    const g = capped();
    delete g.state.nodes.granary;
    delete g.state.nodes.woodstore;
    g.recompute();
    const before = g.state.residents.list.length;
    for (let i = 0; i < 5; i++) {
      fill(g);
      expect(residentPrice(g).capped.length).toBeGreaterThan(0);
      expect(residentPrice(g).capped.some((r) => storeNodesFor(g, r).length)).toBe(false);
      expect(buyResident(g), `Kauf ${i + 1}`).not.toBeNull();
    }
    expect(g.state.residents.list.length).toBe(before + 5);
  });

  it('günstige Bewohner unter dem Höchstpreis zählen nicht', () => {
    const g = new Game(content);
    g.state.nodes.house = { tier: 1, level: 5 };
    g.recompute();
    for (let i = 0; i < 4; i++) {
      g.setRes('berries', g.cap('berries')!);
      if (!residentPrice(g).capped.length) {
        expect(buyResident(g)).not.toBeNull();
        expect(g.state.residents.capBuys.n).toBe(0);
      }
    }
  });

  it('Migration v23 → v24: leerer Zähler; der Zähler übersteht Speichern und Laden', () => {
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(24); // 0.9.11: v25
    const g = capped();
    const raw = JSON.parse(serialize(g.state));
    raw.version = 23;
    delete raw.residents.capBuys;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.residents.capBuys).toEqual({ n: 0, caps: {} });
    const h = new Game(content, s);
    h.recompute();
    fill(h);
    expect(buyResident(h)).not.toBeNull();
    const n = h.state.residents.capBuys.n;
    expect(n).toBe(1);
    const k = new Game(content, deserialize(serialize(h.state), content));
    expect(k.state.residents.capBuys.n).toBe(n);
    expect(Object.keys(k.state.residents.capBuys.caps).length).toBeGreaterThan(0);
  });
});

// 0.9.11 (Spieler: „lernen viel zu schnell“): Hauptberuf erst nach 75 Arbeitsminuten; alte Stände behalten ihr Level
describe('Bewohner lernen langsamer (0.9.11)', () => {
  it('Level 2 nach 12, Hauptberuf (Level 4) nach 75, Level 5 nach 180 Arbeitsminuten', () => {
    const g = new Game(content);
    expect(content.balance.residents.levelMin).toEqual([12, 35, 75, 180]);
    expect(xpLevel(g, 11.9)).toBe(1);
    expect(xpLevel(g, 12)).toBe(2);
    expect(xpLevel(g, 74)).toBe(3);
    expect(xpLevel(g, 75)).toBe(4);
    expect(xpLevel(g, 180)).toBe(5);
  });

  it('Migration v24 → v25: Erfahrung umgerechnet, Level und Fortschritt bleiben', () => {
    const g = new Game(content);
    const r0 = g.state.residents.list[0];
    // alte Minuten: 3 (L1, halb), 24 (L3, Hälfte zwischen 16 und 32), 32 (L4 genau), 100 (L5, 20 über 80)
    const old: Record<string, number> = { gatherer: 3, hunter: 24, woodcutter: 32, militia: 100 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 24;
    raw.residents.list[0].xp = old;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION);
    const xp = s.residents.list[0].xp;
    expect(xp.gatherer).toBeCloseTo(6);
    expect(xp.hunter).toBeCloseTo(55);
    expect(xp.woodcutter).toBeCloseTo(75);
    expect(xp.militia).toBeCloseTo(200);
    const h = new Game(content, s);
    const r = h.state.residents.list[0];
    expect(jobLevel(h, r, 'hunter')).toBe(3);
    expect(levelProgress(h, r, 'hunter')).toBeCloseTo(0.5);
    expect(xpLevel(h, xp.woodcutter)).toBe(4);
    expect(r0.id).toBe(r.id);
  });
});
