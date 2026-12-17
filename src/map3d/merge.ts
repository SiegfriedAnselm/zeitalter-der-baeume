// Leistung auf schwachen Handys: Alle unbewegten Teile der Karte werden je Material zu einem Mesh zusammengefasst.
// So kostet die Karte im späten Spiel wenige Dutzend statt über tausend Zeichenaufrufe.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Fasst alle Meshes unter `root` zusammen, die weder selbst noch über ein Elternteil als bewegt (`userData.live`) markiert sind. */
export function mergeStatic(root: THREE.Object3D): number {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const groups = new Map<string, { mat: THREE.Material; shadow: boolean; geos: THREE.BufferGeometry[] }>();
  const done: THREE.Mesh[] = [];
  const m4 = new THREE.Matrix4();
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || Array.isArray(m.material) || !m.visible) return;
    for (let p: THREE.Object3D | null = m; p && p !== root; p = p.parent) if (p.userData.live || p.userData.pick) return;
    const src = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', src.getAttribute('position').clone());
    if (src.getAttribute('normal')) g.setAttribute('normal', src.getAttribute('normal').clone());
    else g.computeVertexNormals();
    const hasUv = Boolean(src.getAttribute('uv'));
    if (hasUv) g.setAttribute('uv', src.getAttribute('uv').clone());
    const hasColor = Boolean(src.getAttribute('color'));
    if (hasColor) g.setAttribute('color', src.getAttribute('color').clone());
    g.applyMatrix4(m4.multiplyMatrices(inv, m.matrixWorld));
    if (src !== m.geometry) src.dispose();
    const key = `${m.material.uuid}-${m.castShadow}-${hasUv}-${hasColor}`;
    let grp = groups.get(key);
    if (!grp) groups.set(key, (grp = { mat: m.material, shadow: m.castShadow, geos: [] }));
    grp.geos.push(g);
    done.push(m);
  });
  for (const m of done) {
    m.geometry.dispose();
    m.parent?.remove(m);
  }
  for (const { mat, shadow, geos } of groups.values()) {
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) continue;
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return groups.size;
}
