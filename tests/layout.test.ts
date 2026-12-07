// Runde 3, Phase 2.7: Anordnung der radialen Bäume – keine Überlappung, keine Kreuzungen, Kinder nahe am Eltern-Winkel
import { describe, expect, it } from 'vitest';
import { boxAt, itemBox, overlaps, radialLayout, type LItem } from '../src/ui/layout';
import { rand } from '../src/engine/rng';

const opts = { base: (k: number) => 200 + (k - 1) * 150, ringGap: 150, pad: 8, center: 64 };

function seg(ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number): boolean {
  const o = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) => Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px));
  return o(ax, ay, bx, by, cx, cy) * o(ax, ay, bx, by, dx, dy) < 0 && o(cx, cy, dx, dy, ax, ay) * o(cx, cy, dx, dy, bx, by) < 0;
}

function check(items: LItem[], rings: number[]) {
  const L = radialLayout(items, rings, opts);
  const pos = (id: string) => {
    const it = items.find((x) => x.id === id)!;
    const a = (L.angle[id] * Math.PI) / 180;
    return { x: L.radius[it.ring] * Math.cos(a), y: L.radius[it.ring] * Math.sin(a) };
  };
  // keine Überlappung
  for (let i = 0; i < items.length; i++)
    for (let j = i + 1; j < items.length; j++) {
      const a = boxAt(items[i], L.radius[items[i].ring], (L.angle[items[i].id] * Math.PI) / 180);
      const b = boxAt(items[j], L.radius[items[j].ring], (L.angle[items[j].id] * Math.PI) / 180);
      expect(overlaps(a, b), `${items[i].id} / ${items[j].id}`).toBe(false);
    }
  // Ringe nach außen größer
  const rs = Object.keys(L.radius).map(Number).sort((a, b) => a - b);
  for (let i = 1; i < rs.length; i++) expect(L.radius[rs[i]]).toBeGreaterThan(L.radius[rs[i - 1]]);
  // Kanten (Eltern → Kind, Mitte → Wurzel) kreuzen sich nicht
  const edges = items.map((it) => {
    const b = pos(it.id);
    const a = it.parent && items.some((x) => x.id === it.parent) ? pos(it.parent) : { x: 0, y: 0 };
    return { id: it.id, p: it.parent ?? '', a, b };
  });
  let crossings = 0;
  for (let i = 0; i < edges.length; i++)
    for (let j = i + 1; j < edges.length; j++) {
      const e = edges[i];
      const f = edges[j];
      if (e.p === f.id || f.p === e.id || (e.p && e.p === f.p)) continue;
      if (seg(e.a.x, e.a.y, e.b.x, e.b.y, f.a.x, f.a.y, f.b.x, f.b.y)) crossings++;
    }
  return { L, crossings };
}

const item = (id: string, ring: number, parent?: string, label = id): LItem => ({ id, ring, parent, ...itemBox(label, 'Level 3', 44) });

describe('Baum-Anordnung (layout.ts)', () => {
  it('Beispiel Holz: Holz → Sägewerk → Plattenwerk, Holz → Köhlerei in Ring 2', () => {
    const items = [
      item('holz', 1, undefined, 'Holzfäller'),
      item('saw', 2, 'holz', 'Sägewerk'),
      item('plate', 2, 'saw', 'Plattenwerk'),
      item('coal', 2, 'holz', 'Köhlerei'),
      item('forest', 1, undefined, 'Wald'),
    ];
    const { L, crossings } = check(items, [1, 2, 3]);
    expect(crossings).toBe(0);
    // Kinder nahe am Eltern-Winkel
    const d = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180);
    expect(d(L.angle.saw, L.angle.holz)).toBeLessThan(60);
    expect(d(L.angle.coal, L.angle.holz)).toBeLessThan(60);
  });

  it('Fußtruppen mit 40 Knoten: Einheiten je Epoche, Werte-Knoten an ihrer Einheit', () => {
    const items: LItem[] = [];
    for (let u = 0; u < 8; u++) {
      const ring = 1 + u;
      items.push(item('u' + u, ring, undefined, 'Speerträger'));
      for (const s of ['Angriff', 'Verteidigung', 'Leben', 'Tempo']) items.push(item(`u${u}_${s}`, ring, 'u' + u, s));
    }
    const { crossings } = check(items, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
    expect(items.length).toBe(40);
    expect(crossings).toBe(0);
  });

  it('Zufällige Bäume: nie Überlappung, keine Kreuzungen', () => {
    const h = { rng: 7 };
    const rng = () => rand(h);
    for (let t = 0; t < 25; t++) {
      const n = 3 + Math.floor(rng() * 40);
      const items: LItem[] = [];
      for (let i = 0; i < n; i++) {
        const ring = 1 + Math.floor(rng() * 6);
        const cands = items.filter((x) => x.ring <= ring);
        const parent = cands.length && rng() < 0.7 ? cands[Math.floor(rng() * cands.length)].id : undefined;
        items.push(item('n' + i, ring, parent, 'Knoten' + 'x'.repeat(Math.floor(rng() * 8))));
      }
      const { crossings } = check(items, [1, 2, 3, 4, 5, 6]);
      expect(crossings).toBe(0);
    }
  });

  it('Zyklen in den Eltern hängen an der Mitte statt endlos zu laufen', () => {
    const items = [item('a', 1, 'b'), item('b', 1, 'a'), item('c', 2, 'c')];
    const L = radialLayout(items, [1, 2], opts);
    expect(Object.keys(L.angle)).toHaveLength(3);
  });
});
