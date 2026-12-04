import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { mapRings, mapSlots, mapTowerRows, mapWalls, towerAngles } from '../src/data/map';
import { layoutFromGame, layoutPreview } from '../src/map3d/layout';
import { Game } from '../src/engine/game';
import { newState } from '../src/engine/state';

describe('3D-Karte: feste Plätze', () => {
  it('Platz-IDs sind eindeutig und Knoten existieren', () => {
    const ids = [...mapSlots.map((s) => s.id), ...mapWalls.map((w) => w.id)];
    expect(new Set(ids).size).toBe(ids.length);
    const nodes = new Set(content.nodes.map((n) => n.id));
    for (const s of mapSlots) if (s.node) expect(nodes.has(s.node), s.node).toBe(true);
    for (const w of mapWalls) if (w.node) expect(nodes.has(w.node), w.node).toBe(true);
  });

  it('jeder Platz liegt in seinem Ring', () => {
    for (const s of mapSlots) {
      const r = mapRings.find((x) => x.id === s.ring)!;
      expect(s.radius >= r.inner && s.radius < r.outer, s.id).toBe(true);
    }
  });

  it('Türme: 8/12/16, Turm 1 auf der Wellenseite (Süden), Turm 2 gegenüber', () => {
    expect(mapTowerRows.map((r) => r.count)).toEqual([8, 12, 16]);
    for (const row of mapTowerRows) {
      const a = towerAngles(row.count);
      expect(new Set(a).size).toBe(row.count);
      expect(a[0]).toBe(180);
      expect(a[1]).toBe(0);
    }
  });
});

describe('3D-Karte: Belegung', () => {
  it('neues Spiel: nur Hauptgebäude steht, keine Türme, keine Mauer', () => {
    const g = new Game(content, newState(content));
    const l = layoutFromGame(g);
    expect(l.slots.filter((s) => s.status === 'built').map((s) => s.def.id)).toEqual(['k_hall']);
    expect(l.towers.some((t) => t.built)).toBe(false);
    expect(l.walls).toEqual([]);
  });

  it('gebaute Knoten erscheinen, sichtbare als Baustelle', () => {
    const st = newState(content);
    st.nodes['forester'] = { tier: 1, level: 2 };
    const g = new Game(content, st);
    const forest = layoutFromGame(g).slots.find((s) => s.def.id === 'r_forest')!;
    expect(forest.status).toBe('built');
  });

  it('Vorschau wächst mit dem Zeitalter', () => {
    const n = (a: number) => layoutPreview(a).slots.filter((s) => s.status === 'built').length;
    expect(n(1)).toBeLessThan(n(2));
    expect(n(2)).toBeLessThan(n(3));
    expect(layoutPreview(3).towers.filter((t) => t.built && t.ring === 'kern').length).toBe(8);
    expect(layoutPreview(1).towers.filter((t) => t.built).length).toBe(3);
  });
});
