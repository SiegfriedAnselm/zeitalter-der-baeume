import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { blendIntoLand, landUniforms } from '../src/map3d/boden';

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
