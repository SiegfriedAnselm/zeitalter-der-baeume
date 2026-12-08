import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { buyResident, fillableCap, residentBlock, residentPrice, storeNodesFor } from '../src/engine/residents';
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
    expect(SAVE_VERSION).toBe(24);
    const g = capped();
    const raw = JSON.parse(serialize(g.state));
    raw.version = 23;
    delete raw.residents.capBuys;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(24);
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
