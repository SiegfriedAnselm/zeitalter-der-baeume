import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { blendIntoLand, digLandHoles, landHole, landHoles, landUniforms } from '../src/map3d/boden';

describe('Boden der Gebäude', () => {
  it('setzt Kartenerde und Grasflecken in das Hof-Material ein', () => {
    const mat = blendIntoLand(new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true }));
    const std = THREE.ShaderLib.standard;
    const shader = { uniforms: {} as Record<string, unknown>, vertexShader: std.vertexShader, fragmentShader: std.fragmentShader };
    mat.onBeforeCompile(shader as never, null as never);
    // Fehlt ein Ansatzpunkt (z. B. nach einem Update von three), bliebe der Hof wieder hell
    expect(shader.vertexShader).toContain('vLand = (modelMatrix');
    expect(shader.fragmentShader).toContain('uSoilRef;');
    expect(shader.fragmentShader).toContain('diffuseColor.rgb = land');
    // geteilt: Die später geladenen Texturen der Karte wirken in allen Höfen
    expect(shader.uniforms.uLandDirt).toBe(landUniforms.uLandDirt);
    expect(shader.uniforms.uLandSand).toBe(landUniforms.uLandSand);
  });
});

describe('Löcher im Gelände (Gruben, Brunnen)', () => {
  it('sammelt Mitte und Radius in Weltmaßen ein und räumt alte Löcher weg', () => {
    const root = new THREE.Group(), house = new THREE.Group();
    house.position.set(10, 0, -4);
    house.scale.setScalar(0.8);
    house.add(landHole(new THREE.Vector3(1, 0, 0), 5));
    root.add(house);
    digLandHoles(root);
    expect(landHoles.value[0].x).toBeCloseTo(10.8);
    expect(landHoles.value[0].y).toBeCloseTo(-4);
    expect(landHoles.value[0].z).toBeCloseTo(4);
    expect(landHoles.value.slice(1).every((h) => h.z === 0)).toBe(true);
    digLandHoles(new THREE.Group());
    expect(landHoles.value.every((h) => h.z === 0)).toBe(true);
  });
});
