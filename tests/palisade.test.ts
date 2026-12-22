import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import type { BauKit } from '../src/map3d/bau/kit';
import { GATE_SPAN, gateModel, PALISADE_H, WallRing, wallPiece, wallSpots } from '../src/map3d/bau/palisade';

const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;
const meshes = (g: THREE.Object3D) => { const out: THREE.Mesh[] = []; g.traverse((o) => { if ((o as THREE.Mesh).isMesh) out.push(o as THREE.Mesh); }); return out; };
const triangles = (g: THREE.Object3D) => meshes(g).reduce((n, m) => n + m.geometry.getAttribute('position').count / 3, 0);
const finite = (g: THREE.Object3D) => { for (const m of meshes(g)) for (const a of ['position', 'normal']) expect(m.geometry.getAttribute(a).array.every(Number.isFinite)).toBe(true); };

const RINGS = [[67, [0, 90, 180, 270]], [159, [0, 45, 90, 135, 180, 225, 270, 315]]] as const;

describe('Palisadenwall der Urzeit (?bau=1)', () => {
  it.each(RINGS)('Ring %i m: Die Stücke schließen lückenlos an und lassen die Tore frei', (radius, gates) => {
    const { length, spots } = wallSpots(radius, [...gates]);
    const covered = spots.reduce((n, s) => n + length * s.stretch, 0) + gates.length * GATE_SPAN * 2;
    expect(covered).toBeCloseTo(Math.PI * 2 * radius, 3);
    for (const s of spots) {
      expect(Math.abs(s.stretch - 1)).toBeLessThan(0.05);
      for (const g of gates) {
        const d = Math.abs(Math.atan2(Math.sin(s.angle - (g * Math.PI) / 180), Math.cos(s.angle - (g * Math.PI) / 180))) * radius;
        expect(d).toBeGreaterThanOrEqual(GATE_SPAN + (length * s.stretch) / 2 - 1e-6);
      }
    }
    expect(new Set(spots.map((s) => s.variant))).toEqual(new Set([0, 1, 2]));
  });

  it.each([['Holz', false], ['Erdwall', true]] as const)('%s: von weitem leicht, nah ausgearbeitet, gleich hoch', (_name, earth) => {
    const k = kit();
    for (const v of [0, 1, 2]) {
      const far = wallPiece(k, true, 67, 6.2, v, earth), near = wallPiece(k, false, 67, 6.2, v, earth);
      finite(far); finite(near);
      expect(triangles(far)).toBeLessThan(1200);
      expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
      for (const g of [far, near]) expect(Math.abs(new THREE.Box3().setFromObject(g).max.y - PALISADE_H)).toBeLessThan(0.15);
    }
    const o = { earth, bell: true, repair: true }, far = gateModel(k, true, 67, o), near = gateModel(k, false, 67, o);
    finite(far); finite(near);
    expect(triangles(far)).toBeLessThan(7000);
    expect(triangles(near)).toBeLessThan(150000);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) { expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.2); expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.2); }
  });

  it('zeigt nur die Stücke nahe der Kamera in voller Fassung, jedes Stück genau einmal', async () => {
    const built: string[] = [], box = (far: boolean, v: number) => { built.push(`${far}-${v}`); const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ name: far ? 'fern' : 'nah' }))); return g; };
    const spots = Array.from({ length: 12 }, (_, i) => ({ at: new THREE.Matrix4().makeTranslation(i * 10, 0, 0), variant: i % 3 })), ring = new WallRing({}, 'x', spots, box, 25);
    const count = (name: string) => ring.children.filter((c) => ((c as THREE.InstancedMesh).material as THREE.Material).name === name).reduce((n, c) => n + (c as THREE.InstancedMesh).count, 0);
    const cam = new THREE.PerspectiveCamera(), look = (x: number) => { cam.position.set(x, 0, 0); cam.updateMatrixWorld(); ring.update(cam); };
    look(900);
    expect([count('fern'), count('nah')]).toEqual([12, 0]);
    look(0);
    expect([count('fern'), count('nah')]).toEqual([12, 0]); // wird im Hintergrund gebaut
    await new Promise((r) => setTimeout(r, 10));
    look(0);
    expect([count('fern'), count('nah')]).toEqual([9, 3]);
    look(900);
    expect([count('fern'), count('nah')]).toEqual([12, 0]);
    expect(built).toHaveLength(6);
  });
});
