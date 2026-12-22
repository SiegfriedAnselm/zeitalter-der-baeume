import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { mapSlots } from '../src/data/map';
import { BAU_PROBE_SPECS } from '../src/map3d/bau/buildings';
import type { BauKit } from '../src/map3d/bau/kit';
import { hofModel, templeModel } from '../src/map3d/bau/tempel';
import { computeDaylight } from '../src/map3d/grund';

const measure = (g: THREE.Object3D) => {
  let triangles = 0, radius = 0;
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const p = m.geometry.getAttribute('position');
    triangles += p.count / 3;
    for (let i = 0; i < p.count; i++) radius = Math.max(radius, Math.hypot(p.getX(i), p.getZ(i)));
  });
  return { triangles, radius };
};

describe('Tempel (?bau=1)', () => {
  const kit = { mats: {} } as unknown as BauKit, day = computeDaylight(13), slot = mapSlots.find((s) => s.id === 'k_temple')!;

  it('bleibt in beiden Fassungen auf seinem Platz, der Hof im freien Ring', () => {
    expect(BAU_PROBE_SPECS.k_temple.age).toBe(slot.age);
    const max = slot.size + slot.free!;
    for (const far of [false, true]) {
      expect(measure(templeModel(kit, day, far)).radius).toBeLessThanOrEqual(slot.size);
      expect(measure(hofModel(kit, day, max, far)).radius).toBeLessThanOrEqual(max);
    }
  });

  it('ist in der Ferne deutlich einfacher', () => {
    const sum = (far: boolean) => measure(templeModel(kit, day, far)).triangles + measure(hofModel(kit, day, 12, far)).triangles;
    expect(sum(true)).toBeLessThan(30000);
    expect(sum(true)).toBeLessThan(sum(false) / 5);
  });
});
