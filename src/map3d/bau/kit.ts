// Parametrischer Architektur-Baukasten (Phase 6.6): wiederverwendbare Bauteile für alle 10 Epochen.
// - Weltmaßstab-UVs (keine verzerrten Texturen, First-Person-tauglich)
// - Subtiles Vertex-AO (Abnutzung/Schmutz am Sockel, Schatten unter Traufen, Ruß am Schornstein)
// - Alle Bauteile teilen denselben PBR-Material-Satz → `mergeStatic` fasst sie zu wenigen Zeichenaufrufen zusammen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { BauMatKey, BauMaterialMap } from './materials';

/** Erzeugt eine deterministische Pseudozufallszahl [0..1) aus einem Index (kein Math.random). */
export function hash01(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/** Skaliert Box-UVs proportional zu den realen Seitenlängen (in Metern), damit Texturen nicht gedehnt wirken. */
export function applyWorldBoxUV(geo: THREE.BufferGeometry, w: number, h: number, d: number, tileSize = 1.6) {
  const uv = geo.getAttribute('uv');
  const nor = geo.getAttribute('normal');
  const pos = geo.getAttribute('position');
  if (!uv || !nor || !pos) return;
  const inv = 1 / Math.max(0.15, tileSize);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (nx >= ny && nx >= nz) {
      uv.setXY(i, (z + d * 0.5) * inv, (y + h * 0.5) * inv);
    } else if (ny >= nx && ny >= nz) {
      uv.setXY(i, (x + w * 0.5) * inv, (z + d * 0.5) * inv);
    } else {
      uv.setXY(i, (x + w * 0.5) * inv, (y + h * 0.5) * inv);
    }
  }
  uv.needsUpdate = true;
}

/** Triplanare Welt-UVs für Extrude-/Lathe-/Freiform-Geometrien. */
export function applyTriplanarUV(geo: THREE.BufferGeometry, tileSize = 1.6) {
  if (!geo.getAttribute('normal')) geo.computeVertexNormals();
  const pos = geo.getAttribute('position');
  const nor = geo.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  const inv = 1 / Math.max(0.15, tileSize);
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x * inv;
      uv[i * 2 + 1] = z * inv;
    } else if (nx >= nz) {
      uv[i * 2] = z * inv;
      uv[i * 2 + 1] = y * inv;
    } else {
      uv[i * 2] = x * inv;
      uv[i * 2 + 1] = y * inv;
    }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

/** Vertex-Farben für natürliches Boden-AO, Traufschatten, Ruß oder leichte Farbvariation. */
export function paintVertexAO(
  geo: THREE.BufferGeometry,
  opts: { baseDark?: number; topDark?: number; tint?: number; brighten?: number } = {},
) {
  const pos = geo.getAttribute('position');
  geo.computeBoundingBox();
  const bb = geo.boundingBox!;
  const minY = bb.min.y;
  const spanY = Math.max(0.001, bb.max.y - minY);
  const baseDark = opts.baseDark ?? 0.88;
  const topDark = opts.topDark ?? 1.0;
  const mul = opts.brighten ?? 1.0;
  const tintCol = opts.tint !== undefined ? new THREE.Color(opts.tint) : new THREE.Color(1, 1, 1);

  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = THREE.MathUtils.clamp((pos.getY(i) - minY) / spanY, 0, 1);
    const v = THREE.MathUtils.lerp(baseDark, topDark, Math.pow(t, 0.72)) * mul;
    colors[i * 3] = Math.min(1.15, tintCol.r * v);
    colors[i * 3 + 1] = Math.min(1.15, tintCol.g * v);
    colors[i * 3 + 2] = Math.min(1.15, tintCol.b * v);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

export interface PartOpts {
  x?: number;
  y?: number;
  z?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  uv?: number;
  baseDark?: number;
  topDark?: number;
  tint?: number;
  brighten?: number;
  shadow?: boolean;
}

/** Kontext-Helfer zum sauberen Zusammensetzen von Bauteilen auf einer Gruppe. */
export class BauKit {
  constructor(readonly mats: BauMaterialMap, readonly lowPower = false) {}

  place(parent: THREE.Object3D, geo: THREE.BufferGeometry, matKey: BauMatKey, opts: PartOpts = {}): THREE.Mesh {
    if (!geo.getAttribute('color')) {
      paintVertexAO(geo, {
        baseDark: opts.baseDark,
        topDark: opts.topDark,
        tint: opts.tint,
        brighten: opts.brighten,
      });
    }
    const m = new THREE.Mesh(geo, this.mats[matKey]);
    m.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.rx || opts.ry || opts.rz) m.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
    m.castShadow = opts.shadow !== false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  /** Quader mit Fußpunkt bei y = opts.y (Unterkante auf dem Boden) und Weltmaßstab-UVs. */
  box(parent: THREE.Object3D, w: number, h: number, d: number, matKey: BauMatKey, opts: PartOpts = {}): THREE.Mesh {
    const g = new THREE.BoxGeometry(w, h, d);
    applyWorldBoxUV(g, w, h, d, opts.uv ?? 1.6);
    g.translate(0, h * 0.5, 0);
    return this.place(parent, g, matKey, opts);
  }

  /**
   * Verwitterter Quader (`weatheredBox`) mit 3 Höhenzonen in den Vertex-Farben:
   * - dunklerer Sockel (`baseDark`, Bodenfeuchtigkeit),
   * - helle saubere Wandmitte (`midBright`),
   * - abgedunkeltes Verwitterungsband direkt unter dem Gesims (`underEaveDark`, Regenspuren/Traufschatten).
   * Kostet nur +16 Dreiecke gegenüber `box()`, verleiht hohen Kalksteinwänden spürbare historische Tiefe.
   */
  weatheredBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    matKey: BauMatKey,
    opts: PartOpts & { midBright?: number; underEaveDark?: number } = {},
  ): THREE.Mesh {
    const g = new THREE.BoxGeometry(w, h, d, 1, 3, 1);
    applyWorldBoxUV(g, w, h, d, opts.uv ?? 1.6);
    g.translate(0, h * 0.5, 0);

    const pos = g.getAttribute('position');
    const baseDark = opts.baseDark ?? 0.78;
    const midBright = opts.midBright ?? 1.0;
    const underEaveDark = opts.underEaveDark ?? 0.74;
    const tintCol = opts.tint !== undefined ? new THREE.Color(opts.tint) : new THREE.Color(1, 1, 1);
    const mul = opts.brighten ?? 1.0;
    const colors = new Float32Array(pos.count * 3);
    const invH = 1 / Math.max(0.001, h);

    for (let i = 0; i < pos.count; i++) {
      const f = THREE.MathUtils.clamp(pos.getY(i) * invH, 0, 1);
      // 0.00 → baseDark, 0.33 → midBright, 0.67 → midBright * 0.98, 1.00 → underEaveDark (Regenband unter Gesims!)
      let v: number;
      if (f < 0.34) v = THREE.MathUtils.lerp(baseDark, midBright, f / 0.34);
      else if (f < 0.68) v = THREE.MathUtils.lerp(midBright, midBright * 0.97, (f - 0.34) / 0.34);
      else v = THREE.MathUtils.lerp(midBright * 0.97, underEaveDark, (f - 0.68) / 0.32);
      v *= mul;
      colors[i * 3] = Math.min(1.15, tintCol.r * v);
      colors[i * 3 + 1] = Math.min(1.15, tintCol.g * v);
      colors[i * 3 + 2] = Math.min(1.15, tintCol.b * v);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return this.place(parent, g, matKey, opts);
  }

  /**
   * Verjüngter Pyramidenstumpf (Schornsteine, Eisenbarren, Bastionen, Öfen) mit Fußpunkt bei y = opts.y:
   * Jede der 4 schrägen Seitenflächen hat eigene Eckpunkte, eine exakte ebene Flächennormale und
   * affine Weltmaßstab-UVs (u = x/tile bzw. z/tile, v = y/tile) → null Streckung, null Schlieren!
   */
  taperedBox(
    parent: THREE.Object3D,
    bw: number,
    bd: number,
    tw: number,
    td: number,
    h: number,
    matKey: BauMatKey,
    opts: PartOpts = {},
  ): THREE.Mesh {
    const hbw = bw * 0.5, hbd = bd * 0.5;
    const htw = tw * 0.5, htd = td * 0.5;
    const inv = 1 / Math.max(0.12, opts.uv ?? 1.4);
    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const vA = new THREE.Vector3(), vB = new THREE.Vector3(), vC = new THREE.Vector3();
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3(), nrm = new THREE.Vector3();

    const addQuad = (
      p0: [number, number, number],
      p1: [number, number, number],
      p2: [number, number, number],
      p3: [number, number, number],
      uvFn: (p: [number, number, number]) => [number, number],
    ) => {
      vA.set(p0[0], p0[1], p0[2]);
      vB.set(p1[0], p1[1], p1[2]);
      vC.set(p2[0], p2[1], p2[2]);
      e1.subVectors(vB, vA);
      e2.subVectors(vC, vA);
      nrm.crossVectors(e1, e2).normalize();
      for (const p of [p0, p1, p2, p0, p2, p3]) {
        pos.push(p[0], p[1], p[2]);
        nor.push(nrm.x, nrm.y, nrm.z);
        const [u, v] = uvFn(p);
        uv.push(u, v);
      }
    };

    const slopeY = Math.hypot(h, Math.max(Math.abs(hbw - htw), Math.abs(hbd - htd))) / Math.max(0.001, h);
    // +Z (vorn)
    addQuad([-hbw, 0, hbd], [hbw, 0, hbd], [htw, h, htd], [-htw, h, htd], (p) => [(p[0] + hbw) * inv, p[1] * slopeY * inv]);
    // -Z (hinten)
    addQuad([hbw, 0, -hbd], [-hbw, 0, -hbd], [-htw, h, -htd], [htw, h, -htd], (p) => [(-p[0] + hbw) * inv, p[1] * slopeY * inv]);
    // +X (rechts)
    addQuad([hbw, 0, hbd], [hbw, 0, -hbd], [htw, h, -htd], [htw, h, htd], (p) => [(-p[2] + hbd) * inv, p[1] * slopeY * inv]);
    // -X (links)
    addQuad([-hbw, 0, -hbd], [-hbw, 0, hbd], [-htw, h, htd], [-htw, h, -htd], (p) => [(p[2] + hbd) * inv, p[1] * slopeY * inv]);
    // Oberseite (+Y)
    addQuad([-htw, h, htd], [htw, h, htd], [htw, h, -htd], [-htw, h, -htd], (p) => [(p[0] + htw) * inv, (p[2] + htd) * inv]);
    // Unterseite (-Y)
    addQuad([-hbw, 0, -hbd], [hbw, 0, -hbd], [hbw, 0, hbd], [-hbw, 0, hbd], (p) => [(p[0] + hbw) * inv, (p[2] + hbd) * inv]);

    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return this.place(parent, g, matKey, opts);
  }

  /** Quader mit 45°-abgefasten vertikalen Kanten (Betonpfeiler, Sockel, Gesimse). */
  chamferBox(
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    bevel: number,
    matKey: BauMatKey,
    opts: PartOpts = {},
  ): THREE.Mesh {
    const hw = w * 0.5;
    const hd = d * 0.5;
    const b = Math.min(bevel, hw * 0.45, hd * 0.45);
    const shape = new THREE.Shape();
    shape.moveTo(-hw + b, -hd);
    shape.lineTo(hw - b, -hd);
    shape.lineTo(hw, -hd + b);
    shape.lineTo(hw, hd - b);
    shape.lineTo(hw - b, hd);
    shape.lineTo(-hw + b, hd);
    shape.lineTo(-hw, hd - b);
    shape.lineTo(-hw, -hd + b);
    shape.closePath();
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    applyTriplanarUV(g, opts.uv ?? 1.8);
    return this.place(parent, g, matKey, opts);
  }

  /** Zylinder mit Fußpunkt bei y = opts.y. */
  cyl(
    parent: THREE.Object3D,
    rt: number,
    rb: number,
    h: number,
    seg: number,
    matKey: BauMatKey,
    opts: PartOpts = {},
  ): THREE.Mesh {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg);
    const uv = g.getAttribute('uv');
    const circ = Math.PI * (rt + rb);
    const tile = opts.uv ?? 1.4;
    if (uv) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, uv.getX(i) * (circ / tile), uv.getY(i) * (h / tile));
      }
      uv.needsUpdate = true;
    }
    g.translate(0, h * 0.5, 0);
    return this.place(parent, g, matKey, opts);
  }

  /** Naturholz-Stamm: Rinde auf der Mantelfläche + helle Schnittfläche an beiden Enden. */
  log(
    parent: THREE.Object3D,
    radius: number,
    length: number,
    opts: PartOpts & { barkMat?: BauMatKey; cutMat?: BauMatKey; seg?: number; taper?: number } = {},
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    g.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
    const seg = opts.seg ?? 9;
    const rt = radius * (opts.taper ?? 0.94);
    const body = new THREE.CylinderGeometry(rt, radius, length, seg, 1, true);
    const uv = body.getAttribute('uv');
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, uv.getX(i) * ((Math.PI * 2 * radius) / 0.8), uv.getY(i) * (length / 1.4));
    }
    this.place(g, body, opts.barkMat ?? 'bark', { baseDark: opts.baseDark ?? 0.86, brighten: opts.brighten });

    const capTop = new THREE.CircleGeometry(rt, seg);
    capTop.rotateX(-Math.PI / 2);
    capTop.translate(0, length * 0.5, 0);
    this.place(g, capTop, opts.cutMat ?? 'woodCut', { baseDark: 0.94, brighten: opts.brighten });

    const capBot = new THREE.CircleGeometry(radius, seg);
    capBot.rotateX(Math.PI / 2);
    capBot.translate(0, -length * 0.5, 0);
    this.place(g, capBot, opts.cutMat ?? 'woodCut', { baseDark: 0.94, brighten: opts.brighten });

    parent.add(g);
    return g;
  }

  // ── Fundamente, Plätze & Treppen ──────────────────────────────────────────

  /** Abgestufte Freitreppe (vor +Z-Fassade, optional per `ry` gedreht). */
  steps(
    parent: THREE.Object3D,
    w: number,
    h: number,
    depth: number,
    count: number,
    matKey: BauMatKey,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) {
    const sh = h / count;
    const sd = depth / count;
    if (!ry) {
      for (let i = 0; i < count; i++) {
        const stepH = sh * (count - i);
        const stepZ = z + i * sd;
        this.box(parent, w + i * 0.12, stepH, sd + 0.02, matKey, {
          x,
          y,
          z: stepZ + sd * 0.5,
          uv: 1.4,
          baseDark: 0.82,
        });
      }
      return;
    }
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);
    for (let i = 0; i < count; i++) {
      const stepH = sh * (count - i);
      const stepZ = i * sd;
      this.box(g, w + i * 0.12, stepH, sd + 0.02, matKey, {
        x: 0,
        y: 0,
        z: stepZ + sd * 0.5,
        uv: 1.4,
        baseDark: 0.82,
      });
    }
  }

  /** Niedrige Trockenmauer aus unregelmäßigen Feldsteinen (z. B. Holzfällerplatz-Einfassung). */
  dryStoneWall(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    h: number,
    thickness: number,
    seed = 1,
  ) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const cols = Math.max(2, Math.round(len / 0.52));
    const rows = Math.max(2, Math.round(h / 0.28));
    const sw = len / cols;
    const sh = h / rows;

    const grp = new THREE.Group();
    grp.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    grp.rotation.y = ry;
    parent.add(grp);

    // Kernfüllung verhindert Lücken zwischen den Steinen
    this.box(grp, thickness * 0.72, h * 0.88, len * 0.96, 'fieldstoneDark', {
      y: 0,
      uv: 1.2,
      baseDark: 0.75,
    });

    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * sw * 0.4;
      for (let c = 0; c < cols; c++) {
        const s = seed * 97 + r * 31 + c * 13;
        const cz = -len * 0.5 + (c + 0.5) * sw + (stagger - sw * 0.2) * (c < cols - 1 ? 0.5 : 0);
        const bw = thickness * (0.86 + hash01(s) * 0.26);
        const bh = sh * (0.88 + hash01(s + 1) * 0.22);
        const bd = sw * (0.86 + hash01(s + 2) * 0.22);
        const ox = (hash01(s + 3) - 0.5) * 0.08;
        this.chamferBox(grp, bw, bh, bd, 0.07, 'fieldstone', {
          x: ox,
          y: r * sh,
          z: cz,
          uv: 1.1,
          baseDark: r === 0 ? 0.72 : 0.86,
          brighten: 0.9 + hash01(s + 4) * 0.18,
        });
      }
    }
  }

  // ── Dächer (mit realer Dicke, Überstand, Sparren, Ortgang, First) ─────────

  /**
   * Realistisches Satteldach über einer Grundfläche `w` (X, Giebelbreite) × `d` (Z, Firstlänge):
   * - Dicke Dachflächen mit Überstand (`overhangX`, `overhangZ`)
   * - Ortgangbretter / Windbretter, Firstbalken/Firstziegel, sichtbare Sparrenköpfe an den Traufen
   * - Optional gekreuzte Windlatten auf dem First (Epoche 1–2) oder kleine Gauben (Epoche 5–6).
   */
  gableRoof(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      h: number;
      y: number;
      x?: number;
      z?: number;
      ry?: number;
      roofMat: BauMatKey;
      trimMat: BauMatKey;
      ridgeMat?: BauMatKey;
      overhangX?: number;
      overhangZ?: number;
      thickness?: number;
      rafters?: number;
      windBattens?: number;
      thatchEdge?: boolean;
      dormers?: number;
      uv?: number;
      gableFillMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const ovX = opts.overhangX ?? 0.38;
    const ovZ = opts.overhangZ ?? 0.34;
    const thick = opts.thickness ?? 0.16;
    const halfW = opts.w * 0.5 + ovX;
    const totalD = opts.d + ovZ * 2;
    const slopeLen = Math.hypot(halfW, opts.h);
    const slopeAng = Math.atan2(opts.h, halfW);
    const tile = opts.uv ?? 1.5;

    // Optionales Giebeldreieck unter dem Dach
    if (opts.gableFillMat) {
      const tri = new THREE.Shape();
      tri.moveTo(-opts.w * 0.5, 0);
      tri.lineTo(opts.w * 0.5, 0);
      tri.lineTo(0, opts.h);
      tri.closePath();
      const tg = new THREE.ExtrudeGeometry(tri, { depth: opts.d, bevelEnabled: false });
      tg.translate(0, 0, -opts.d * 0.5);
      applyTriplanarUV(tg, 1.8);
      this.place(g, tg, opts.gableFillMat, { baseDark: 0.90, topDark: 0.84 });
    }

    // Zwei Dachschrägen (links und rechts)
    for (const side of [-1, 1] as const) {
      const slab = new THREE.BoxGeometry(slopeLen + 0.08, thick, totalD);
      applyWorldBoxUV(slab, slopeLen, thick, totalD, tile);
      const m = this.place(g, slab, opts.roofMat, {
        x: side * (halfW * 0.5),
        y: opts.h * 0.5 + thick * 0.32,
        rz: -side * slopeAng,
        baseDark: 0.86,
        topDark: 1.0,
      });
      m.castShadow = true;

      // Organische Stroh-Flicken an den beiden Dach-Ecken (wie in der Holzfäller-Vorlage, kein gerader Streifen)
      if (opts.thatchEdge) {
        for (const [zFrac, lenFrac, patchW] of [[-0.36, 0.28, 0.34], [0.34, 0.32, 0.38]] as const) {
          const pw = slopeLen * patchW;
          const pd = totalD * lenFrac;
          const patch = new THREE.BoxGeometry(pw, thick * 1.24, pd);
          applyWorldBoxUV(patch, pw, thick, pd, 1.0);
          this.place(g, patch, 'thatch', {
            x: side * (halfW - (pw * 0.5) * Math.cos(slopeAng) - 0.04),
            y: (pw * 0.5) * Math.sin(slopeAng) + thick * 0.38,
            z: zFrac * totalD,
            rz: -side * slopeAng,
            baseDark: 0.84,
          });
        }
      }

      // Ortgangbretter / Windbretter an beiden Giebelenden
      for (const end of [-1, 1] as const) {
        const barge = new THREE.BoxGeometry(slopeLen + 0.14, thick * 1.35, 0.11);
        applyWorldBoxUV(barge, slopeLen, thick * 1.35, 0.11, 1.4);
        this.place(g, barge, opts.trimMat, {
          x: side * (halfW * 0.5),
          y: opts.h * 0.5 + thick * 0.24,
          z: end * (totalD * 0.5 + 0.03),
          rz: -side * slopeAng,
          baseDark: 0.82,
        });
      }
    }

    // Firstbalken / Firstziegel
    this.cyl(g, thick * 0.72, thick * 0.72, totalD + 0.14, 7, opts.ridgeMat ?? opts.trimMat, {
      y: opts.h + thick * 0.52,
      rx: Math.PI / 2,
      z: 0,
      uv: 1.2,
      baseDark: 0.90,
    });
    // Zylinder liegt nach rx=PI/2 entlang Z, aber cyl hat Fußpunkt y=0 → um -totalD/2 korrigieren:
    const ridgeMesh = g.children[g.children.length - 1] as THREE.Mesh;
    ridgeMesh.position.set(0, opts.h + thick * 0.58, -(totalD + 0.14) * 0.5);

    // Sichtbare Sparrenköpfe unter der Traufe
    const nRafters = opts.rafters ?? Math.max(4, Math.round(totalD / 0.75));
    for (let i = 0; i < nRafters; i++) {
      const rz = -totalD * 0.46 + (i / Math.max(1, nRafters - 1)) * totalD * 0.92;
      for (const side of [-1, 1] as const) {
        this.box(g, 0.12, 0.11, 0.12, opts.trimMat, {
          x: side * (halfW - 0.10),
          y: -0.02,
          z: rz,
          uv: 1.0,
          baseDark: 0.78,
        });
      }
    }

    // Gekreuzte Holz-Windlatten / Firsthörner: liegen flach auf den Dachschrägen und kreuzen sich über dem First!
    if (opts.windBattens && opts.windBattens > 0) {
      const n = opts.windBattens;
      const bLen = slopeLen * 0.56;
      const ux = Math.cos(slopeAng); // Einheitsvektor entlang Schräge (von First nach außen)
      const uy = -Math.sin(slopeAng);
      for (let i = 0; i < n; i++) {
        const bz = -totalD * 0.38 + (i / Math.max(1, n - 1)) * totalD * 0.76;
        for (const side of [-1, 1] as const) {
          // Mittelpunkt: 0.14m über den First hinaus auf die andere Seite, Rest nach außen
          const along = bLen * 0.34;
          const bx = side * along * ux;
          const by = opts.h + thick * 0.92 + along * uy;
          // Standard-Zylinder ist entlang +Y; rz = side * (PI/2 - slopeAng) richtet +Y schräg nach außen-unten / innen-oben
          const pole = new THREE.CylinderGeometry(0.055, 0.062, bLen, 6);
          this.place(g, pole, 'bark', {
            x: bx,
            y: by,
            z: bz + side * 0.04,
            rz: -side * (Math.PI / 2 - slopeAng),
            baseDark: 0.88,
          });
        }
        // Kleiner Querriegel zwischen zwei Windlatten auf der Dachfläche
        if (i < n - 1 && i % 2 === 0) {
          const nextZ = -totalD * 0.38 + ((i + 1) / Math.max(1, n - 1)) * totalD * 0.76;
          for (const side of [-1, 1] as const) {
            const along = bLen * 0.42;
            const bar = new THREE.CylinderGeometry(0.042, 0.042, Math.abs(nextZ - bz) + 0.18, 6);
            bar.rotateX(Math.PI / 2);
            this.place(g, bar, 'timber', {
              x: side * along * ux,
              y: opts.h + thick * 0.96 + along * uy,
              z: (bz + nextZ) * 0.5,
            });
          }
        }
      }
    }

    // Kleine Dachgauben / Lukarnen (Dom-Vorlage!)
    if (opts.dormers && opts.dormers > 0) {
      const n = opts.dormers;
      for (let i = 0; i < n; i++) {
        const dz = -opts.d * 0.28 + (n === 1 ? 0 : (i / (n - 1)) * opts.d * 0.56);
        for (const side of [-1, 1] as const) {
          const dx = side * (halfW * 0.46);
          const dy = opts.h * 0.54;
          this.box(g, 0.42, 0.36, 0.42, 'limestoneTrim', { x: dx, y: dy, z: dz, uv: 1.2 });
          this.box(g, 0.48, 0.08, 0.48, opts.roofMat, { x: dx, y: dy + 0.36, z: dz, uv: 1.2 });
        }
      }
    }

    return g;
  }

  /** Pultdach (Anbau / Vordach, z. B. Schmiede-Vordach oder Seiten-Seitenschiffe des Doms). */
  leanToRoof(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      hBack: number;
      hFront: number;
      x?: number;
      z?: number;
      ry?: number;
      roofMat: BauMatKey;
      trimMat: BauMatKey;
      thickness?: number;
      posts?: boolean;
      postRadius?: number;
      braces?: boolean;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const drop = opts.hBack - opts.hFront;
    const slopeLen = Math.hypot(opts.w, drop);
    const slopeAng = Math.atan2(drop, opts.w);
    const thick = opts.thickness ?? 0.13;

    // Pultdach-Platte neigt sich von +X (hBack) nach -X (hFront)
    const slab = new THREE.BoxGeometry(slopeLen + 0.22, thick, opts.d + 0.24);
    applyWorldBoxUV(slab, slopeLen, thick, opts.d, opts.uv ?? 1.4);
    this.place(g, slab, opts.roofMat, {
      x: 0,
      y: (opts.hBack + opts.hFront) * 0.5 + thick * 0.5,
      rz: slopeAng,
      baseDark: 0.85,
    });

    // Tragpfette vorne
    this.box(g, 0.14, 0.16, opts.d + 0.12, opts.trimMat, {
      x: -opts.w * 0.46,
      y: opts.hFront - 0.14,
      z: 0,
      uv: 1.2,
    });

    // Pfosten und Kopfbänder
    if (opts.posts) {
      const pr = opts.postRadius ?? 0.095;
      for (const pz of [-opts.d * 0.44, opts.d * 0.44]) {
        this.box(g, pr * 2, opts.hFront, pr * 2, opts.trimMat, {
          x: -opts.w * 0.46,
          y: 0,
          z: pz,
          uv: 1.2,
          baseDark: 0.72,
        });
        if (opts.braces) {
          this.box(g, 0.10, 0.65, 0.10, opts.trimMat, {
            x: -opts.w * 0.46,
            y: opts.hFront - 0.58,
            z: pz - Math.sign(pz) * 0.22,
            rx: Math.sign(pz) * 0.72,
            uv: 1.0,
          });
          this.box(g, 0.10, 0.68, 0.10, opts.trimMat, {
            x: -opts.w * 0.46 + 0.24,
            y: opts.hFront - 0.55,
            z: pz,
            rz: -0.68,
            uv: 1.0,
          });
        }
      }
    }
    return g;
  }

  // ── Fenster, Türen, Fachwerk & Fassaden ───────────────────────────────────

  /** Echtes vertieftes Fachwerk-/Werkstatt-Fenster mit Laibung, Fensterbrett, Kreuz und optionalen Läden. */
  mullionedWindow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      frameMat?: BauMatKey;
      glassMat?: BauMatKey;
      shutters?: boolean;
      shutterMat?: BauMatKey;
    },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const fm = opts.frameMat ?? 'timberDark';
    const gm = opts.glassMat ?? 'glassWarm';
    const fw = 0.075;
    const depth = 0.14;

    // Glasscheibe leicht zurückgesetzt (Laibung)
    this.box(g, opts.w - fw * 1.4, opts.h - fw * 1.4, 0.04, gm, {
      y: fw * 0.7,
      z: 0.02,
      shadow: false,
      baseDark: 0.96,
    });
    // Äußerer Rahmen (links, rechts, oben, Fensterbank unten)
    this.box(g, fw, opts.h, depth, fm, { x: -opts.w * 0.5 + fw * 0.5, y: 0, z: depth * 0.5 });
    this.box(g, fw, opts.h, depth, fm, { x: opts.w * 0.5 - fw * 0.5, y: 0, z: depth * 0.5 });
    this.box(g, opts.w + 0.08, fw * 1.1, depth + 0.04, fm, { y: opts.h - fw * 0.6, z: depth * 0.5 + 0.02 });
    this.box(g, opts.w + 0.14, fw * 1.2, depth + 0.08, fm, { y: -fw * 0.3, z: depth * 0.5 + 0.04 });

    // Echtes 3D-Fensterkreuz
    this.box(g, 0.045, opts.h - fw * 1.4, 0.06, fm, { y: fw * 0.7, z: 0.06 });
    this.box(g, opts.w - fw * 1.4, 0.045, 0.06, fm, { y: opts.h * 0.5 - 0.02, z: 0.06 });

    // Offene Holz-Fensterläden links und rechts
    if (opts.shutters) {
      const sw = opts.w * 0.48;
      const sm = opts.shutterMat ?? 'timber';
      for (const side of [-1, 1] as const) {
        this.box(g, sw, opts.h - 0.04, 0.05, sm, {
          x: side * (opts.w * 0.5 + sw * 0.52),
          y: 0.02,
          z: depth * 0.55,
          ry: -side * 0.16,
          uv: 0.9,
        });
      }
    }
  }

  /** Vertieftes Rundbogen-Fenster (Dom / Renaissance / Kirchen). */
  archedWindow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
    },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const tm = opts.trimMat ?? 'limestoneTrim';
    const gm = opts.glassMat ?? 'glassDom';
    const r = opts.w * 0.5;
    const rectH = Math.max(0.15, opts.h - r);

    // Bogen-Glasscheibe
    const shape = new THREE.Shape();
    shape.moveTo(-r + 0.05, 0);
    shape.lineTo(r - 0.05, 0);
    shape.lineTo(r - 0.05, rectH);
    shape.absarc(0, rectH, r - 0.05, 0, Math.PI, false);
    shape.closePath();
    const glassGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.04, bevelEnabled: false });
    this.place(g, glassGeo, gm, { z: 0.01, shadow: false, baseDark: 0.96 });

    // Steingewände links, rechts, Fensterbank & Bogenwulst
    this.box(g, 0.10, rectH, 0.16, tm, { x: -r, y: 0, z: 0.07 });
    this.box(g, 0.10, rectH, 0.16, tm, { x: r, y: 0, z: 0.07 });
    this.box(g, opts.w + 0.22, 0.10, 0.22, tm, { y: -0.06, z: 0.09 });

    const archGeo = new THREE.TorusGeometry(r, 0.065, 6, 12, Math.PI);
    this.place(g, archGeo, tm, { y: rectH, z: 0.09, baseDark: 0.90 });

    // Sprossenkreuz
    this.box(g, 0.04, opts.h - 0.12, 0.06, 'metalDark', { y: 0.06, z: 0.05 });
    this.box(g, opts.w - 0.14, 0.04, 0.06, 'metalDark', { y: rectH * 0.65, z: 0.05 });
  }

  /** Kreisförmiges Rosettenfenster mit radialem Maßwerk (Dom-Fassade / Kathedrale). */
  roseWindow(parent: THREE.Object3D, radius: number, x: number, y: number, z: number, ry = 0, spokes = 4) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    // Zurückgesetzte dunkle/nachts warm leuchtende Glasscheibe
    const glass = new THREE.CircleGeometry(radius * 0.94, 20);
    this.place(g, glass, 'glassDom', { z: 0.02, shadow: false, baseDark: 0.94 });

    // Kräftiger äußerer Steinrahmen (Laibungstiefe) + innerer Zierkranz
    const ring = new THREE.TorusGeometry(radius, radius * 0.14, 8, 22);
    this.place(g, ring, 'limestoneTrim', { z: 0.10, baseDark: 0.90 });

    const midRing = new THREE.TorusGeometry(radius * 0.62, radius * 0.045, 6, 18);
    this.place(g, midRing, 'limestoneTrim', { z: 0.08 });

    const innerRing = new THREE.TorusGeometry(radius * 0.28, radius * 0.055, 6, 14);
    this.place(g, innerRing, 'limestoneTrim', { z: 0.09 });

    const spokeW = Math.max(0.036, radius * (spokes > 4 ? 0.048 : 0.07));
    for (let i = 0; i < spokes; i++) {
      const a = (i / spokes) * Math.PI;
      const spoke = this.box(g, spokeW, radius * 1.78, 0.07, 'limestoneTrim', { z: 0.07, rz: a });
      spoke.geometry.translate(0, -radius * 0.89, 0);
      spoke.position.set(0, 0, 0.07);
    }
  }

  /** Rundbogen-Tor / Holztür mit Steingewände und geschmiedeten Eisenbändern (oder klassischer Kassetten-Flügeltür). */
  archedDoor(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      surroundMat?: BauMatKey;
      doorMat?: BauMatKey;
      coffered?: boolean;
      doorTint?: number;
    },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const sm = opts.surroundMat ?? 'fieldstone';
    const dm = opts.doorMat ?? 'timberDark';
    const r = opts.w * 0.5;
    const rectH = Math.max(0.2, opts.h - r * 0.72);

    // Türblatt
    const shape = new THREE.Shape();
    shape.moveTo(-r, 0);
    shape.lineTo(r, 0);
    shape.lineTo(r, rectH);
    shape.absarc(0, rectH, r, 0, Math.PI, false);
    shape.closePath();
    const dGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.10, bevelEnabled: false });
    applyTriplanarUV(dGeo, 1.0);
    this.place(g, dGeo, dm, {
      z: 0.02,
      baseDark: opts.coffered ? 1.0 : 0.78,
      topDark: opts.coffered ? 1.08 : 1.0,
      tint: opts.doorTint ?? (opts.coffered ? 0xf2ba80 : undefined),
      brighten: opts.doorTint !== undefined ? 1.0 : (opts.coffered ? 1.24 : 1.0),
    });

    const jambW = opts.coffered ? Math.max(0.18, opts.w * 0.11) : 0.18;
    const jambD = opts.coffered ? Math.max(0.24, opts.w * 0.14) : 0.22;

    // Gewände + Bogen
    this.box(g, jambW, rectH, jambD, sm, { x: -r - jambW * 0.38, y: 0, z: jambD * 0.45 });
    this.box(g, jambW, rectH, jambD, sm, { x: r + jambW * 0.38, y: 0, z: jambD * 0.45 });
    const arch = new THREE.TorusGeometry(r + jambW * 0.35, jambW * 0.55, 7, 14, Math.PI);
    this.place(g, arch, sm, { y: rectH, z: jambD * 0.50, baseDark: 0.86 });

    if (opts.coffered) {
      // Kassetten-Doppelflügeltür mit Profilrahmen & Kämpfer (Renaissance-Portal)
      const leafW = opts.w * 0.44;
      const frameTint = opts.doorTint !== undefined ? 0x3b2412 : 0xb8804e;
      const panelTint = opts.doorTint !== undefined ? 0x6b4628 : 0xd89e64;
      this.box(g, 0.09, opts.h * 0.88, 0.06, dm, { y: 0.04, z: 0.12, tint: frameTint, baseDark: 0.96 });
      this.box(g, opts.w * 0.92, 0.09, 0.08, sm, { y: rectH - 0.04, z: 0.12, baseDark: 0.90 });
      for (const side of [-1, 1] as const) {
        const lx = side * (opts.w * 0.24);
        for (const fracY of [0.16, 0.54]) {
          this.box(g, leafW * 0.70, rectH * 0.28, 0.045, dm, {
            x: lx,
            y: rectH * fracY,
            z: 0.125,
            tint: panelTint,
            baseDark: 1.0,
          });
        }
      }
      // Schlussstein im Bogen
      this.box(g, jambW * 1.1, jambW * 1.4, jambD * 0.72, sm, { y: rectH + r - jambW * 0.15, z: jambD * 0.56, baseDark: 0.94 });
    } else {
      // Geschmiedete Eisenbänder & Ringgriff
      for (const hy of [rectH * 0.28, rectH * 0.72]) {
        this.box(g, opts.w * 0.82, 0.06, 0.03, 'iron', { y: hy, z: 0.13 });
      }
      this.box(g, 0.05, opts.h * 0.82, 0.04, 'iron', { y: 0.04, z: 0.13 });
    }
  }

  /** Fachwerk-Giebel (Putz-Dreieck mit Holzbalken, Streben, Dachluke & Ortgang-Firstspitze). */
  halfTimberGable(
    parent: THREE.Object3D,
    opts: { w: number; h: number; x?: number; y: number; z: number; ry?: number; depth?: number; atticShutter?: boolean },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const beamT = 0.14;
    // Horizontale Schwelle & Mittelriegel
    this.box(g, opts.w + 0.08, beamT, beamT, 'timberDark', { y: -beamT * 0.3, z: 0.04, uv: 1.0 });
    this.box(g, opts.w * 0.62, beamT * 0.85, beamT, 'timberDark', { y: opts.h * 0.42, z: 0.04, uv: 1.0 });

    // Vertikale Ständer
    const studOffsets = [-opts.w * 0.22, opts.w * 0.22];
    for (const sx of studOffsets) {
      const sh = opts.h * (1 - Math.abs(sx) / (opts.w * 0.5)) - 0.06;
      this.box(g, beamT * 0.85, Math.max(0.2, sh), beamT, 'timberDark', { x: sx, y: 0, z: 0.04, uv: 1.0 });
    }
    // Mittelständer oben
    this.box(g, beamT * 0.85, opts.h * 0.52, beamT, 'timberDark', { x: 0, y: opts.h * 0.45, z: 0.04, uv: 1.0 });

    // Diagonale Fachwerk-Streben
    for (const side of [-1, 1] as const) {
      this.box(g, beamT * 0.72, opts.h * 0.48, beamT * 0.9, 'timberDark', {
        x: side * opts.w * 0.32,
        y: 0.04,
        z: 0.04,
        rz: side * 0.56,
        uv: 1.0,
      });
    }

    // Kleine Dachboden-Luke in der Mitte
    if (opts.atticShutter) {
      this.box(g, opts.w * 0.26, opts.h * 0.36, 0.10, 'timber', { y: 0.08, z: 0.05, uv: 0.8 });
    }
  }

  // ── Schmiede-Schornstein & glühende Esse ──────────────────────────────────

  /** Massiver verjüngter Feldstein-Schornstein mit rußigem Kopf & weit geöffneter glühender Gewölbe-Esse (vorn +Z). */
  forgeChimneyAndHearth(parent: THREE.Object3D, x: number, z: number, height: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    // Unterer Herd-Sockel mit kleiner Brennholz-Nische vorn (+Z)
    this.box(g, 0.34, 0.72, 1.26, 'fieldstone', { x: -0.55, y: 0, z: 0, uv: 1.15, baseDark: 0.68 });
    this.box(g, 0.34, 0.72, 1.26, 'fieldstone', { x: 0.55, y: 0, z: 0, uv: 1.15, baseDark: 0.68 });
    this.box(g, 0.78, 0.72, 0.68, 'fieldstoneDark', { x: 0, y: 0, z: -0.29, uv: 1.1, baseDark: 0.55 });
    // Herdplatte (vorspringende Steinbank auf y = 0.68..0.79)
    this.box(g, 1.54, 0.12, 1.38, 'fieldstone', { y: 0.67, z: 0.03, uv: 1.15, baseDark: 0.76 });
    // Holzscheite in der unteren Nische vorn
    for (let i = 0; i < 4; i++) {
      this.log(g, 0.068, 0.48, { x: -0.22 + (i % 2) * 0.44, y: 0.12 + (i >= 2 ? 0.12 : 0), z: 0.34, rx: Math.PI / 2, seg: 6 });
    }

    // Offene Feuerkammer nach vorn (+Z) und leicht schräg nach vorn-links (-X) ohne versperrenden Eckpfeiler!
    // Linker Seitenpfeiler leicht zurückgesetzt, rechter Seitenpfeiler bündig, dunkle rußige Rückwand
    this.box(g, 0.30, 0.76, 0.92, 'fieldstone', { x: -0.57, y: 0.79, z: -0.14, uv: 1.15, baseDark: 0.72 });
    this.box(g, 0.32, 0.76, 1.22, 'fieldstone', { x: 0.56, y: 0.79, z: 0, uv: 1.15, baseDark: 0.72 });
    this.box(g, 0.86, 0.76, 0.46, 'fieldstoneDark', { x: 0, y: 0.79, z: -0.38, uv: 1.1, baseDark: 0.42 });

    // Kräftiger Gewölbebogen & Rauchhaube über der offenen Esse (lässt die Glut voll sichtbar!)
    const archGeo = new THREE.TorusGeometry(0.42, 0.095, 7, 14, Math.PI);
    applyTriplanarUV(archGeo, 0.9);
    this.place(g, archGeo, 'fieldstone', { x: -0.02, y: 1.24, z: 0.56, baseDark: 0.78 });
    this.box(g, 1.48, 0.24, 1.30, 'fieldstone', { y: 1.52, z: 0, uv: 1.15, baseDark: 0.76 });

    // Kohlenschicht + satt glühendes Glutbett + leuchtend gelb-oranger Glutkern gut sichtbar vorn in der Kammer!
    this.box(g, 0.84, 0.10, 0.78, 'coal', { x: -0.04, y: 0.79, z: 0.18, shadow: false, uv: 0.4 });
    const glowBed = new THREE.DodecahedronGeometry(0.32, 1);
    glowBed.scale(1.18, 0.42, 1.05);
    this.place(g, glowBed, 'forgeGlow', { x: -0.04, y: 0.88, z: 0.20, shadow: false, baseDark: 1.0 });
    const hotCore = new THREE.DodecahedronGeometry(0.16, 1);
    hotCore.scale(1.15, 0.45, 0.95);
    this.place(g, hotCore, 'forgeCore', { x: -0.04, y: 0.92, z: 0.24, shadow: false, baseDark: 1.0 });

    // Verjüngter Schornstein-Schacht aus zwei ebenflächigen Pyramidenstümpfen mit Weltmaßstab-UVs (keine Schlieren!)
    const baseY = 1.76;
    const shaftH = height - baseY;
    const lowerH = shaftH * 0.46;
    const upperH = shaftH * 0.54;
    this.taperedBox(g, 1.44, 1.26, 0.90, 0.84, lowerH, 'fieldstone', {
      y: baseY,
      uv: 1.2,
      baseDark: 0.84,
      topDark: 0.82,
    });
    this.taperedBox(g, 0.90, 0.84, 0.70, 0.66, upperH, 'fieldstone', {
      y: baseY + lowerH,
      uv: 1.2,
      baseDark: 0.84,
      topDark: 0.48,
    });

    // Kragstein-Kranz + rußiges Rauchloch oben
    this.box(g, 0.82, 0.16, 0.78, 'fieldstoneDark', { y: height - 0.04, uv: 1.0, baseDark: 0.56 });
    this.box(g, 0.52, 0.08, 0.48, 'coal', { y: height + 0.08, shadow: false, uv: 0.4 });
  }

  // ── Klassische & Renaissance-Bauteile (Dom, Kathedrale, Tempel, Rathaus) ──

  /**
   * Gestuftes umlaufendes Gesims / Kranzgesims (unterer Bettungsstreifen + auskragende Platte).
   * Parameter: `w`/`d` Grundmaß, `h` Gesamthöhe, `overhang` Auskragung je Seite,
   * `y`/`x`/`z`/`ry` Position, `mat` Material (Standard `limestoneTrim`), `stepped` zweistufig.
   */
  cornice(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      h?: number;
      overhang?: number;
      y: number;
      x?: number;
      z?: number;
      ry?: number;
      mat?: BauMatKey;
      stepped?: boolean;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const mat = opts.mat ?? 'limestoneTrim';
    const h = opts.h ?? 0.24;
    const ov = opts.overhang ?? 0.18;
    const uv = opts.uv ?? 1.8;
    if (opts.stepped !== false) {
      this.box(g, opts.w + ov, h * 0.44, opts.d + ov, mat, { y: 0, uv, baseDark: 0.84, topDark: 0.94 });
      this.box(g, opts.w + ov * 2, h * 0.56, opts.d + ov * 2, mat, { y: h * 0.44, uv, baseDark: 0.90, topDark: 1.0 });
    } else {
      this.box(g, opts.w + ov * 2, h, opts.d + ov * 2, mat, { y: 0, uv, baseDark: 0.88, topDark: 1.0 });
    }
    return g;
  }

  /**
   * Parametrische Pilaster-Reihe entlang einer Wand (entlang lokalem X, vorspringend in +Z).
   * Parameter: `count` Anzahl Pilaster (oder Paare bei `paired`), `span` Gesamtspannweite (Mitte-zu-Mitte),
   * `h` Wandhöhe, `width` Schaftbreite, `depth` Vorsprung, `paired`/`pairGap` für Doppelsäulen/-pilaster,
   * `withBaseCap` Sockelbasis & Kapitell.
   */
  pilasterRow(
    parent: THREE.Object3D,
    opts: {
      count: number;
      span: number;
      h: number;
      y: number;
      x?: number;
      z?: number;
      ry?: number;
      width?: number;
      depth?: number;
      mat?: BauMatKey;
      paired?: boolean;
      pairGap?: number;
      withBaseCap?: boolean;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const mat = opts.mat ?? 'limestoneTrim';
    const pw = opts.width ?? 0.22;
    const pd = opts.depth ?? 0.14;
    const uv = opts.uv ?? 1.6;
    const capH = Math.min(0.18, opts.h * 0.08);
    const baseH = Math.min(0.20, opts.h * 0.09);
    const offsets = opts.paired ? [-(opts.pairGap ?? pw * 1.45) * 0.5, (opts.pairGap ?? pw * 1.45) * 0.5] : [0];

    for (let i = 0; i < opts.count; i++) {
      const px = opts.count === 1 ? 0 : -opts.span * 0.5 + (i / (opts.count - 1)) * opts.span;
      for (const off of offsets) {
        const cx = px + off;
        this.box(g, pw, opts.h, pd, mat, { x: cx, y: 0, z: pd * 0.5, uv, baseDark: 0.84, topDark: 0.98 });
        if (opts.withBaseCap !== false) {
          this.box(g, pw + 0.08, baseH, pd + 0.06, mat, { x: cx, y: 0, z: (pd + 0.06) * 0.5, uv, baseDark: 0.78 });
          this.box(g, pw + 0.10, capH, pd + 0.08, mat, { x: cx, y: opts.h - capH, z: (pd + 0.08) * 0.5, uv, baseDark: 0.90 });
        }
      }
    }
    return g;
  }

  /**
   * Vertieftes Renaissance-Rundbogenfenster mit echter Laibung, Fensterbank, Bogenwulst, Schlussstein & Sprossen.
   * Parameter: `w`/`h` lichte Größe, `x`/`y`/`z`/`ry` Position auf der Wand (+Z außen),
   * `depth` Laibungstiefe, `trimMat`/`glassMat` Materialien, `mullions` Sprossenkreuz.
   */
  deepArchedWindow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      depth?: number;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      mullions?: boolean;
      mullionMat?: BauMatKey;
      mullionTint?: number;
      mullionShadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const tm = opts.trimMat ?? 'limestoneTrim';
    const gm = opts.glassMat ?? 'glassDom';
    const dep = opts.depth ?? 0.18;
    const r = opts.w * 0.5;
    const rectH = Math.max(0.14, opts.h - r);

    // Zurückgesetzte dunkle/nachts warm leuchtende Bogen-Glasscheibe (sauber vor der Wand, hinter dem Steingewände!)
    const shape = new THREE.Shape();
    shape.moveTo(-r + 0.03, 0);
    shape.lineTo(r - 0.03, 0);
    shape.lineTo(r - 0.03, rectH);
    shape.absarc(0, rectH, r - 0.03, 0, Math.PI, false);
    shape.closePath();
    const glassGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.035, bevelEnabled: false, curveSegments: 6 });
    this.place(g, glassGeo, gm, { z: 0.02, shadow: false, baseDark: 0.94 });

    // Kräftiges Steingewände (Laibung) links/rechts, schräge Fensterbank, Bogenwulst & Schlussstein
    const jambW = Math.max(0.09, opts.w * 0.14);
    this.box(g, jambW, rectH, dep, tm, { x: -r - jambW * 0.35, y: 0, z: dep * 0.52, uv: 1.4, baseDark: 0.84 });
    this.box(g, jambW, rectH, dep, tm, { x: r + jambW * 0.35, y: 0, z: dep * 0.52, uv: 1.4, baseDark: 0.84 });
    // Fensterbank (etwas breiter & weiter auskragend)
    this.box(g, opts.w + jambW * 2.4, 0.09, dep + 0.09, tm, { y: -0.07, z: dep * 0.58, uv: 1.4, baseDark: 0.82 });
    // Profilierter Rundbogen-Kranz + kleiner Schlussstein oben
    const archGeo = new THREE.TorusGeometry(r + jambW * 0.25, jambW * 0.58, 6, 10, Math.PI);
    this.place(g, archGeo, tm, { y: rectH, z: dep * 0.68, baseDark: 0.88 });
    this.box(g, jambW * 1.15, jambW * 1.55, dep * 0.65, tm, { y: rectH + r - jambW * 0.1, z: dep * 0.74, uv: 1.2, baseDark: 0.94 });

    // Feines dunkles Sprossengitter
    if (opts.mullions !== false) {
      const mm = opts.mullionMat ?? 'metalDark';
      const mShadow = opts.mullionShadow ?? false;
      const mTint = opts.mullionTint;
      this.box(g, 0.036, opts.h - 0.10, 0.05, mm, { y: 0.05, z: 0.065, shadow: mShadow, tint: mTint });
      this.box(g, opts.w - 0.10, 0.036, 0.05, mm, { y: rectH * 0.48, z: 0.065, shadow: mShadow, tint: mTint });
      this.box(g, opts.w - 0.10, 0.036, 0.05, mm, { y: rectH * 0.95, z: 0.065, shadow: mShadow, tint: mTint });
    }
    return g;
  }

  /**
   * Klassisches Renaissance-Zwillingsbogenfenster (Bifora) in rechteckiger Steinrahmung
   * mit gerader Gebälk-Verdachung, Fensterbank und schlanker Mittelsäule (für Palazzo, Rathaus, Palast).
   */
  biforaWindow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      depth?: number;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      mullionMat?: BauMatKey;
      mullionTint?: number;
      mullionShadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const tm = opts.trimMat ?? 'limestoneTrim';
    const gm = opts.glassMat ?? 'glassWarm';
    const dep = opts.depth ?? 0.16;
    const w = opts.w;
    const h = opts.h;
    const jambW = Math.max(0.08, w * 0.105);
    const innerW = Math.max(0.32, w - jambW * 2);
    const colW = Math.max(0.065, innerW * 0.12);
    const lightW = (innerW - colW) * 0.5;
    const archR = lightW * 0.5;
    const springY = Math.max(0.20, h - archR - 0.12);

    // Zurückgesetzte dunkle / nachts warm leuchtende Scheibe hinter den beiden Bögen
    const pane = new THREE.PlaneGeometry(innerW - 0.02, h - 0.08);
    pane.translate(0, (h - 0.08) * 0.5 + 0.02, 0.025);
    this.place(g, pane, gm, { shadow: false, baseDark: 0.94 });

    // Äußere Rahmung: Fensterbank, seitliche Pilaster-Gewände & kräftige gerade Gebälk-Verdachung
    this.box(g, w + 0.14, 0.09, dep + 0.08, tm, { y: -0.07, z: dep * 0.54, uv: 1.4, baseDark: 0.82 });
    this.box(g, jambW, h, dep, tm, { x: -(innerW * 0.5 + jambW * 0.5), y: 0, z: dep * 0.48, uv: 1.4, baseDark: 0.85 });
    this.box(g, jambW, h, dep, tm, { x: innerW * 0.5 + jambW * 0.5, y: 0, z: dep * 0.48, uv: 1.4, baseDark: 0.85 });
    // Fries + auskragende Verdachung oben
    this.box(g, w + 0.06, 0.10, dep + 0.03, tm, { y: h - 0.02, z: dep * 0.50, uv: 1.4, baseDark: 0.88 });
    this.box(g, w + 0.22, 0.09, dep + 0.12, tm, { y: h + 0.07, z: dep * 0.58, uv: 1.4, baseDark: 0.95 });

    // Zwillingsbogen-Zwickel (2 Rundbögen nebeneinander als saubere Extrusion)
    const sp = new THREE.Shape();
    sp.moveTo(-innerW * 0.5, 0);
    for (const side of [-1, 1] as const) {
      const cx = side * (colW * 0.5 + archR);
      sp.lineTo(cx - archR, 0);
      sp.absarc(cx, 0, archR, Math.PI, 0, true);
    }
    sp.lineTo(innerW * 0.5, 0);
    sp.lineTo(innerW * 0.5, h - springY);
    sp.lineTo(-innerW * 0.5, h - springY);
    sp.closePath();
    const spGeo = new THREE.ExtrudeGeometry(sp, { depth: dep * 0.72, bevelEnabled: false, curveSegments: 5 });
    spGeo.translate(0, springY, 0.04);
    applyTriplanarUV(spGeo, 1.4);
    this.place(g, spGeo, tm, { baseDark: 0.88, topDark: 0.96 });

    // Schlanke Mittelsäule zwischen den beiden Bögen
    this.cyl(g, colW * 0.42, colW * 0.48, Math.max(0.18, springY - 0.10), 6, tm, {
      y: 0.05,
      z: dep * 0.45,
      uv: 1.2,
      baseDark: 0.86,
      topDark: 0.96,
    });
    this.box(g, colW * 1.4, 0.07, dep * 0.70, tm, { y: springY - 0.06, z: dep * 0.44 });

    // Dezenter dunkler Querriegel
    const mm = opts.mullionMat ?? 'metalDark';
    this.box(g, innerW - 0.06, 0.032, 0.04, mm, {
      y: springY * 0.52,
      z: 0.055,
      shadow: opts.mullionShadow ?? false,
      tint: opts.mullionTint,
    });
    return g;
  }

  /**
   * Umlaufendes 4-Flügel-Walmdach auf 45°-Gehrung um einen quadratischen Innenhof (Arkadenhof):
   * alle 8 Dachschrägen (4 außen, 4 hofseitig) sind wasserdicht ohne überstehende Giebel oder Ecklücken,
   * mit abwärts laufenden Ziegel-UVs, Firstziegeln & diagonalen Gratziegeln (Palazzo, Rathaus, Kloster).
   */
  quadCourtyardRoof(
    parent: THREE.Object3D,
    opts: {
      outerHalf: number;
      innerHalf: number;
      h: number;
      y: number;
      x?: number;
      z?: number;
      overhangOut?: number;
      overhangIn?: number;
      thickness?: number;
      roofMat?: BauMatKey;
      ridgeMat?: BauMatKey;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    parent.add(g);

    const roofMat = opts.roofMat ?? 'terracottaTile';
    const ridgeMat = opts.ridgeMat ?? 'limestoneTrim';
    const ovOut = opts.overhangOut ?? 0.24;
    const ovIn = opts.overhangIn ?? 0.20;
    const thick = opts.thickness ?? 0.14;
    const tile = opts.uv ?? 1.65;
    const h = opts.h;

    const O = opts.outerHalf + ovOut;
    const I = opts.innerHalf - ovIn;
    const R = (opts.outerHalf + opts.innerHalf) * 0.5;
    const ridgeR = Math.max(0.06, thick * 0.56);

    for (let side = 0; side < 4; side++) {
      const sg = new THREE.Group();
      sg.rotation.y = side * (Math.PI / 2);
      g.add(sg);

      // Äußere Trapez-Dachschräge (First bei z = +R → äußere Traufe bei z = +O)
      this.slopedPrism(sg, [-R, h, R], [R, h, R], [O, 0, O], [-O, 0, O], thick, roofMat, tile);
      // Hofseitige Trapez-Dachschräge (First bei z = +R → Hoftraufe bei z = +I)
      this.slopedPrism(sg, [R, h, R], [-R, h, R], [-I, 0, I], [I, 0, I], thick, roofMat, tile);

      // Durchlaufender Firstziegel entlang der Seite (mittig von -R bis +R!)
      const ridgeGeo = new THREE.CylinderGeometry(ridgeR, ridgeR, R * 2 + 0.12, 6);
      ridgeGeo.rotateZ(Math.PI / 2);
      this.place(sg, ridgeGeo, ridgeMat, {
        y: h + ridgeR * 0.35,
        z: R,
        baseDark: 0.92,
      });

      // Diagonaler äußerer Gratziegel von Ecke (+R, h, +R) zur Traufecke (+O, 0, +O)
      const dx = O - R;
      const hipLen = Math.hypot(dx * Math.SQRT2, h);
      const hipGeo = new THREE.CylinderGeometry(ridgeR * 0.78, ridgeR * 0.88, hipLen + 0.08, 6);
      const dir = new THREE.Vector3(dx, -h, dx).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      hipGeo.applyQuaternion(quat);
      this.place(sg, hipGeo, ridgeMat, {
        x: (R + O) * 0.5,
        y: h * 0.5 + ridgeR * 0.3,
        z: (R + O) * 0.5,
        baseDark: 0.90,
      });
    }
    return g;
  }

  /**
   * Klassischer Säulenportikus mit Stylobat, Säulen (einzeln oder gepaart), gestuftem Gebälk
   * und gerahmtem Dreiecksgiebel (für Dom, Tempel, Rathaus).
   * Parameter: `w` Gesamtbreite, `d` Tiefe vor der Fassade (+Z), `colH` Säulenhöhe, `pedH` Giebelhöhe,
   * `columns` Säulenanzahl (Standard 4), `paired` paarweise außen gruppiert, `mat`/`wallMat`/`roofMat`.
   */
  portico(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      colH: number;
      pedH: number;
      y: number;
      x?: number;
      z?: number;
      ry?: number;
      columns?: number;
      paired?: boolean;
      mat?: BauMatKey;
      wallMat?: BauMatKey;
      roofMat?: BauMatKey;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const trim = opts.mat ?? 'limestoneTrim';
    const wall = opts.wallMat ?? 'ashlar';
    const uv = opts.uv ?? 1.8;
    const sc = Math.max(0.85, opts.w / 3.44);
    const styloH = 0.26 * sc;

    // 1. Sockel / Stylobat
    this.box(g, opts.w + 0.28 * sc, styloH, opts.d + 0.20 * sc, trim, { y: 0, z: opts.d * 0.5, uv, baseDark: 0.78 });

    // 2. Säulenstellungen (Standard: 4 gepaarte korinthische Säulen links/rechts des Portals)
    let colXs: number[];
    if (opts.paired !== false && (opts.columns ?? 4) === 4) {
      const outer = opts.w * 0.435;
      const inner = opts.w * 0.27;
      colXs = [-outer, -inner, inner, outer];
    } else {
      const n = Math.max(2, opts.columns ?? 4);
      colXs = Array.from({ length: n }, (_, i) => -opts.w * 0.43 + (i / (n - 1)) * opts.w * 0.86);
    }

    const pedBaseH = Math.min(opts.colH * 0.14, 0.30 * sc);
    const capH = Math.min(opts.colH * 0.10, 0.22 * sc);
    const shaftH = Math.max(0.6, opts.colH - pedBaseH - capH);
    const colR = Math.max(0.13, opts.colH * 0.068);
    const colZ = opts.d - colR * 1.25;

    for (const cx of colXs) {
      // Sockel-Plinthe + Basis-Ring + leicht verjüngter Säulenschaft + korinthisches Kapitell
      const plW = colR * 2.55;
      this.box(g, plW, pedBaseH, plW, trim, { x: cx, y: styloH, z: colZ, uv: 1.4, baseDark: 0.80 });
      this.cyl(g, colR * 1.18, colR * 1.26, 0.08 * sc, 10, trim, { x: cx, y: styloH + pedBaseH, z: colZ, uv: 1.2, baseDark: 0.84 });
      this.cyl(g, colR * 0.88, colR * 1.02, shaftH, 10, trim, { x: cx, y: styloH + pedBaseH, z: colZ, uv: 1.4, baseDark: 0.86, topDark: 0.98 });
      this.box(g, plW * 1.06, capH * 0.55, plW * 1.06, trim, { x: cx, y: styloH + pedBaseH + shaftH, z: colZ, uv: 1.4, baseDark: 0.90 });
      this.box(g, plW * 1.18, capH * 0.45, plW * 1.18, trim, { x: cx, y: styloH + pedBaseH + shaftH + capH * 0.55, z: colZ, uv: 1.4, baseDark: 0.95 });
    }
    // Halbpilaster an der Rückwand (Anten) passend zu den äußeren Säulen
    for (const cx of [colXs[0], colXs[colXs.length - 1]]) {
      this.box(g, colR * 2.0, opts.colH, colR * 1.2, trim, { x: cx, y: styloH, z: colR * 0.55, uv: 1.5, baseDark: 0.82 });
    }

    // 3. Klassisches Gebälk (Architrav + Fries + auskragendes Kranzgesims)
    const entY = styloH + opts.colH;
    const archH = 0.26 * sc;
    const cornH = 0.24 * sc;
    this.box(g, opts.w + 0.24 * sc, archH, opts.d + 0.20 * sc, wall, { y: entY, z: opts.d * 0.5, uv, baseDark: 0.86 });
    this.cornice(g, { w: opts.w + 0.26 * sc, d: opts.d + 0.20 * sc, h: cornH, overhang: 0.16 * sc, y: entY + archH - 0.02, z: opts.d * 0.5, mat: trim, uv });

    // 4. Gerahmter Dreiecksgiebel (vertieftes Tympanon + stark profiliertes Giebelgesims + Relief-Fries)
    const pedY = entY + archH + cornH - 0.02;
    const halfW = opts.w * 0.5 + 0.16 * sc;
    const ped = new THREE.Shape();
    ped.moveTo(-halfW + 0.08 * sc, 0);
    ped.lineTo(halfW - 0.08 * sc, 0);
    ped.lineTo(0, opts.pedH - 0.05 * sc);
    ped.closePath();
    // Tympanon leicht zurückgesetzt, sodass der Gesimsrahmen echten Schatten wirft
    const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: opts.d - 0.06 * sc, bevelEnabled: false });
    applyTriplanarUV(pedGeo, uv);
    this.place(g, pedGeo, wall, { y: pedY, z: -0.02, baseDark: 0.80, topDark: 0.90 });

    // Auskragendes Giebelgesims (Schräggesims) links und rechts + Dachfläche dahinter
    const rakeThick = 0.17 * sc;
    const slopeLen = Math.hypot(halfW + 0.22 * sc, opts.pedH + 0.08 * sc);
    const slopeAng = Math.atan2(opts.pedH, halfW);
    for (const side of [-1, 1] as const) {
      const rake = new THREE.BoxGeometry(slopeLen, rakeThick, opts.d + 0.38 * sc);
      applyWorldBoxUV(rake, slopeLen, rakeThick, opts.d + 0.38 * sc, uv);
      this.place(g, rake, opts.roofMat ?? trim, {
        x: side * (halfW * 0.5 + 0.04 * sc),
        y: pedY + opts.pedH * 0.5 + 0.05 * sc,
        z: opts.d * 0.5 + 0.04 * sc,
        rz: -side * slopeAng,
        baseDark: 0.90,
        topDark: 1.0,
      });
    }
    // Skulpturales Relief-Fries im vertieften Tympanon (Vorlage: figürliche Mittelgruppe + seitliche Girlanden)
    const relZ = opts.d - 0.05 * sc;
    const med = new THREE.CylinderGeometry(opts.pedH * 0.24, opts.pedH * 0.26, 0.10 * sc, 12);
    med.rotateX(Math.PI / 2);
    this.place(g, med, trim, { y: pedY + opts.pedH * 0.44, z: relZ, baseDark: 0.92 });
    this.box(g, opts.w * 0.52, 0.15 * sc, 0.09 * sc, trim, { y: pedY + 0.08 * sc, z: relZ, uv: 1.2, baseDark: 0.88 });
    for (const sx of [-1, 1] as const) {
      this.box(g, opts.w * 0.16, opts.pedH * 0.34, 0.08 * sc, trim, { x: sx * opts.w * 0.16, y: pedY + 0.12 * sc, z: relZ, uv: 1.2, baseDark: 0.90 });
    }

    return g;
  }

  /**
   * Achteckiger oder runder Kuppeltambour (Trommel) mit Sockel, Gesims unten/oben,
   * gepaarten Eck-Säulen/Pilastern, tiefen Rundbogenfenstern und oberer Attika-Brüstung.
   * Parameter: `radius`, `height`, `y`/`x`/`z`, `sides` (Standard 8), `wallMat`/`trimMat`/`glassMat`,
   * `pairedColumns`, `withAttic`, `withFinials`. Gibt Gesamthöhe des Tambours zurück.
   */
  drum(
    parent: THREE.Object3D,
    opts: {
      radius: number;
      height: number;
      y: number;
      x?: number;
      z?: number;
      sides?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      pairedColumns?: boolean;
      withAttic?: boolean;
      withFinials?: boolean;
    },
  ): { group: THREE.Group; topY: number } {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    parent.add(g);

    const R = opts.radius;
    const dH = opts.height;
    const sides = opts.sides ?? 8;
    const wall = opts.wallMat ?? 'ashlar';
    const trim = opts.trimMat ?? 'limestoneTrim';
    const glass = opts.glassMat ?? 'glassDom';
    const halfStep = Math.PI / sides;
    const sc = Math.max(0.85, R / 2.5);

    // 1. Gestufter Sockel & unteres Basisgesims
    const plinthH = 0.32 * sc;
    const baseCornH = 0.14 * sc;
    this.cyl(g, R * 1.12, R * 1.16, plinthH, sides, wall, { y: 0, ry: halfStep, uv: 1.8 * sc * 0.65, baseDark: 0.78, topDark: 0.90 });
    this.cyl(g, R * 1.16, R * 1.13, baseCornH, sides, trim, { y: plinthH, ry: halfStep, uv: 2.0, baseDark: 0.88 });

    // 2. Hauptkörper des Tambours (exakt senkrechte Flächen, damit tiefe Fenster nie klippen!)
    const bodyY = plinthH + baseCornH;
    this.cyl(g, R * 1.04, R * 1.04, dH, sides, wall, { y: bodyY, ry: halfStep, uv: 1.8, baseDark: 0.84, topDark: 0.96 });

    // 3. Gepaarte Ecksäulen auf Postamenten + verkröpftes Gebälk + tiefe Rundbogenfenster auf jeder Seite
    const apothem = R * 1.04 * Math.cos(halfStep);
    const colOffsets = opts.pairedColumns !== false ? [-0.076, 0.076] : [0];
    const colBaseH = 0.24 * sc;
    const colCapH = 0.18 * sc;
    const colRad = 0.095 * sc;
    const entY = bodyY + dH;
    const archH = 0.18 * sc;
    const cornH = 0.20 * sc;

    for (let i = 0; i < sides; i++) {
      const aFace = (i / sides) * Math.PI * 2;
      const aCorner = aFace + halfStep;

      // Gemeinsamer Eck-Pilaster-Pfeiler + gepaarte korinthische Vollsäulen (Vorlage!)
      const cornerR = R * 1.05;
      this.box(g, 0.44 * sc, dH, 0.26 * sc, wall, {
        x: Math.sin(aCorner) * cornerR,
        y: bodyY,
        z: Math.cos(aCorner) * cornerR,
        ry: aCorner,
        uv: 1.6,
        baseDark: 0.84,
      });
      for (const angOff of colOffsets) {
        const ca = aCorner + angOff;
        const cr = R * 1.10;
        const cx = Math.sin(ca) * cr;
        const cz = Math.cos(ca) * cr;
        this.box(g, colRad * 2.5, colBaseH, colRad * 2.5, trim, { x: cx, y: bodyY, z: cz, ry: ca, uv: 1.4, baseDark: 0.82 });
        this.cyl(g, colRad * 0.90, colRad * 1.04, Math.max(0.4, dH - colBaseH - colCapH), 8, trim, {
          x: cx,
          y: bodyY + colBaseH,
          z: cz,
          uv: 1.4,
          baseDark: 0.88,
          topDark: 0.98,
        });
        this.box(g, colRad * 2.75, colCapH, colRad * 2.75, trim, { x: cx, y: bodyY + dH - colCapH, z: cz, ry: ca, uv: 1.4, baseDark: 0.94 });
      }
      // Verkröpftes Gebälk über jedem Säulenpaar (kräftige Schattenkante wie in der Vorlage!)
      this.box(g, 0.72 * sc, archH + cornH * 0.9, 0.42 * sc, trim, {
        x: Math.sin(aCorner) * (R * 1.12),
        y: entY,
        z: Math.cos(aCorner) * (R * 1.12),
        ry: aCorner,
        uv: 1.6,
        baseDark: 0.90,
        topDark: 1.0,
      });

      // Tiefes Rundbogenfenster sauber auf der ebenen Tambour-Fläche
      this.deepArchedWindow(g, {
        w: R * 0.34,
        h: dH * 0.68,
        x: Math.sin(aFace) * (apothem + 0.01),
        y: bodyY + dH * 0.14,
        z: Math.cos(aFace) * (apothem + 0.01),
        ry: aFace,
        depth: 0.22 * sc,
        trimMat: trim,
        glassMat: glass,
      });
    }

    // 4. Reiches oberes Gebälk (Architrav + Fries + stark auskragendes Kranzgesims)
    this.cyl(g, R * 1.09, R * 1.06, archH, sides, trim, { y: entY, ry: halfStep, uv: 2.0, baseDark: 0.86 });
    this.cyl(g, R * 1.19, R * 1.12, cornH, sides, trim, { y: entY + archH, ry: halfStep, uv: 2.2, baseDark: 0.92, topDark: 1.0 });

    let topY = entY + archH + cornH;

    // 5. Optionale Attika-Brüstung & Eck-Fialen/Urnen (Vorlage!)
    if (opts.withAttic !== false) {
      const attH = 0.34 * sc;
      const capH = 0.12 * sc;
      this.cyl(g, R * 1.04, R * 1.05, attH, sides, wall, { y: topY, ry: halfStep, uv: 1.8, baseDark: 0.86, topDark: 0.98 });
      this.cyl(g, R * 1.09, R * 1.07, capH, sides, trim, { y: topY + attH, ry: halfStep, uv: 2.0, baseDark: 0.94 });
      if (opts.withFinials !== false) {
        for (let i = 0; i < sides; i++) {
          const aCorner = (i / sides) * Math.PI * 2 + halfStep;
          const fx = Math.sin(aCorner) * (R * 1.07);
          const fz = Math.cos(aCorner) * (R * 1.07);
          this.box(g, 0.24 * sc, attH + capH + 0.04 * sc, 0.24 * sc, trim, { x: fx, y: topY, z: fz, ry: aCorner, uv: 1.4, baseDark: 0.88 });
          this.cyl(g, 0.05 * sc, 0.095 * sc, 0.28 * sc, 6, trim, { x: fx, y: topY + attH + capH + 0.04 * sc, z: fz, baseDark: 0.94 });
        }
      }
      topY += attH + capH;
    }

    return { group: g, topY: opts.y + topY };
  }

  /**
   * Parametrische Renaissance-/Spitzbogen-Kuppel mit plastischen durchgehenden Rippen (8–16),
   * vertikaler Patina-UV-Abwicklung, optionalen plastischen Kuppel-Lukarnen (Okuli) und
   * krönender Laterne mit Säulchen, Kupfer-Haube & Goldkreuz.
   * Parameter: `radius`, `height`, `y`/`x`/`z`, `profile` (`'ogival'` überhöht | `'hemisphere'`),
   * `ribs` Hauptrippen (Standard 8), `minorRibs` Zwischenrippen (16 gesamt), `oculi` 2 Ringe plastischer
   * Lukarnen-Bullaugen, `seg` Umfangssegmente, `mat`/`ribMat`/`trimMat`/`glassMat`/`finialMat`, `lantern`, `cross`.
   */
  dome(
    parent: THREE.Object3D,
    opts: {
      radius: number;
      height: number;
      y: number;
      x?: number;
      z?: number;
      profile?: 'ogival' | 'hemisphere';
      ribs?: number;
      minorRibs?: boolean;
      oculi?: boolean;
      seg?: number;
      mat?: BauMatKey;
      ribMat?: BauMatKey;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      finialMat?: BauMatKey;
      lantern?: boolean;
      cross?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    parent.add(g);

    const R = opts.radius;
    const kH = opts.height;
    const seg = opts.seg ?? 32;
    const nRibs = opts.ribs ?? 8;
    const domeMat = opts.mat ?? 'copper';
    const ribMat = opts.ribMat ?? 'copperRib';
    const trim = opts.trimMat ?? 'limestoneTrim';
    const glass = opts.glassMat ?? 'glassDom';
    const finMat = opts.finialMat ?? 'gold';
    const rTop = opts.lantern !== false ? R * 0.23 : 0.02;
    const sc = Math.max(0.85, R / 2.5);

    // 1. Profilkurve (Standard: leicht überhöhter Spitzbogen wie Petersdom / Vorlage)
    const steps = 16;
    const pts: THREE.Vector2[] = [];
    const maxTh = Math.PI * 0.485;
    const cEnd = Math.cos(maxTh);
    const sEnd = Math.sin(maxTh);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const th = t * maxTh;
      const c = Math.max(0, (Math.cos(th) - cEnd) / (1 - cEnd));
      const s = Math.sin(th) / sEnd;
      const rad = opts.profile === 'hemisphere'
        ? rTop + (R - rTop) * c
        : rTop + (R - rTop) * Math.pow(c, 0.78);
      const py = opts.profile === 'hemisphere'
        ? s * kH
        : Math.pow(s, 0.89) * kH;
      pts.push(new THREE.Vector2(rad, py));
    }

    // 2. Kuppelschale mit sauberer vertikaler Patina-UV (V = 0 unten → 1 oben, nahtlos in U)
    const domeGeo = new THREE.LatheGeometry(pts, seg);
    const duv = domeGeo.getAttribute('uv');
    if (duv) {
      for (let i = 0; i < duv.count; i++) {
        duv.setXY(i, duv.getX(i) * 1.0, duv.getY(i) * 1.0);
      }
      duv.needsUpdate = true;
    }
    this.place(g, domeGeo, domeMat, { baseDark: 0.90, topDark: 1.14 });

    // 3. Durchgehende plastische Kuppelrippen (8 kräftige Hauptrippen + optional 8 feine Zwischenrippen)
    const buildRib = (angle: number, halfW0: number, depth0: number, mat: BauMatKey) => {
      const sa = Math.sin(angle);
      const ca = Math.cos(angle);
      // Tangentenvektor quer zur Rippe
      const tx = ca;
      const tz = -sa;
      const pos: number[] = [];
      const nor: number[] = [];
      const uv: number[] = [];
      const vA = new THREE.Vector3();
      const vB = new THREE.Vector3();
      const vC = new THREE.Vector3();
      const e1 = new THREE.Vector3();
      const e2 = new THREE.Vector3();
      const nrm = new THREE.Vector3();

      const pushQuad = (
        p0: [number, number, number],
        p1: [number, number, number],
        p2: [number, number, number],
        p3: [number, number, number],
        outHint: [number, number, number],
        v0: number,
        v1: number,
      ) => {
        vA.set(p0[0], p0[1], p0[2]);
        vB.set(p1[0], p1[1], p1[2]);
        vC.set(p2[0], p2[1], p2[2]);
        e1.subVectors(vB, vA);
        e2.subVectors(vC, vA);
        nrm.crossVectors(e1, e2);
        const flip = nrm.x * outHint[0] + nrm.y * outHint[1] + nrm.z * outHint[2] < 0;
        if (flip) nrm.negate();
        nrm.normalize();
        const tris: Array<[[number, number, number], [number, number]]> = flip
          ? [[p0, [0, v0]], [p2, [1, v1]], [p1, [1, v0]], [p0, [0, v0]], [p3, [0, v1]], [p2, [1, v1]]]
          : [[p0, [0, v0]], [p1, [1, v0]], [p2, [1, v1]], [p0, [0, v0]], [p2, [1, v1]], [p3, [0, v1]]];
        for (const [p, uvp] of tris) {
          pos.push(p[0], p[1], p[2]);
          nor.push(nrm.x, nrm.y, nrm.z);
          uv.push(uvp[0] * 0.25, uvp[1]);
        }
      };

      const ringPts: Array<{
        bl: [number, number, number];
        ol: [number, number, number];
        or: [number, number, number];
        br: [number, number, number];
        outN: [number, number, number];
        v: number;
      }> = [];
      let arcLen = 0;
      for (let i = 0; i <= steps; i++) {
        if (i > 0) arcLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
        const pPrev = pts[Math.max(0, i - 1)];
        const pNext = pts[Math.min(steps, i + 1)];
        const dr = pNext.x - pPrev.x;
        const dy = pNext.y - pPrev.y;
        const nLen = Math.max(0.001, Math.hypot(dr, dy));
        const nr = dy / nLen;
        const ny = -dr / nLen;
        const taper = 1 - (i / steps) * 0.42;
        const hw = halfW0 * taper;
        const dOut = depth0 * taper;
        const rBase = pts[i].x - 0.03 * sc;
        const yBase = pts[i].y;
        const rOuter = pts[i].x + nr * dOut;
        const yOuter = pts[i].y + ny * dOut;
        const hwOuter = hw * 0.72;
        ringPts.push({
          bl: [sa * rBase - tx * hw, yBase, ca * rBase - tz * hw],
          ol: [sa * rOuter - tx * hwOuter, yOuter, ca * rOuter - tz * hwOuter],
          or: [sa * rOuter + tx * hwOuter, yOuter, ca * rOuter + tz * hwOuter],
          br: [sa * rBase + tx * hw, yBase, ca * rBase + tz * hw],
          outN: [sa * nr, ny, ca * nr],
          v: arcLen / 1.4,
        });
      }
      for (let i = 0; i < steps; i++) {
        const a0 = ringPts[i];
        const a1 = ringPts[i + 1];
        pushQuad(a0.ol, a0.or, a1.or, a1.ol, a0.outN, a0.v, a1.v);
        pushQuad(a0.bl, a0.ol, a1.ol, a1.bl, [-tx, 0, -tz], a0.v, a1.v);
        pushQuad(a0.or, a0.br, a1.br, a1.or, [tx, 0, tz], a0.v, a1.v);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      this.place(g, geo, mat, { baseDark: 0.88, topDark: 1.08 });
    };

    // Basis-Ringgesims am Kuppelansatz
    this.cyl(g, R * 1.02, R * 1.045, 0.14 * sc, Math.max(8, nRibs), trim, { y: -0.02, ry: Math.PI / Math.max(8, nRibs), uv: 2.0, baseDark: 0.88 });

    for (let i = 0; i < nRibs; i++) {
      const a = (i / nRibs) * Math.PI * 2 + Math.PI / nRibs;
      buildRib(a, 0.095 * sc, 0.135 * sc, ribMat);
      if (opts.minorRibs && !opts.oculi) {
        buildRib(a + Math.PI / nRibs, 0.036 * sc, 0.052 * sc, ribMat);
      } else if (opts.minorRibs && opts.oculi) {
        // Zwei feine Zwischenrippen links & rechts jedes Lukarnen-Mittelfelds (Vorlage!)
        const third = ((Math.PI * 2) / nRibs) / 3;
        buildRib(a + third, 0.026 * sc, 0.038 * sc, ribMat);
        buildRib(a + third * 2, 0.026 * sc, 0.038 * sc, ribMat);
      }
    }

    // 3b. Optionale plastische Kuppel-Lukarnen (2 Ringe feiner gerahmter Bullaugen exakt mittig über jedem Tambour-Fenster!)
    if (opts.oculi) {
      const sampleProfile = (frac: number) => {
        const f = THREE.MathUtils.clamp(frac, 0.05, 0.92) * steps;
        const i0 = Math.floor(f);
        const i1 = Math.min(steps, i0 + 1);
        const alpha = f - i0;
        const r = THREE.MathUtils.lerp(pts[i0].x, pts[i1].x, alpha);
        const y = THREE.MathUtils.lerp(pts[i0].y, pts[i1].y, alpha);
        const dr = pts[i1].x - pts[i0].x;
        const dy = pts[i1].y - pts[i0].y;
        const len = Math.max(0.001, Math.hypot(dr, dy));
        return { r, y, nr: dy / len, ny: -dr / len };
      };
      const rings: ReadonlyArray<{ frac: number; rad: number }> = [
        { frac: 0.27, rad: R * 0.048 },
        { frac: 0.59, rad: R * 0.036 },
      ];
      for (const ring of rings) {
        const p = sampleProfile(ring.frac);
        const tilt = Math.atan2(p.ny, p.nr);
        for (let i = 0; i < nRibs; i++) {
          const a = (i / nRibs) * Math.PI * 2;
          const og = new THREE.Group();
          og.position.set(Math.sin(a) * (p.r + 0.01), p.y, Math.cos(a) * (p.r + 0.01));
          og.rotation.y = a;
          g.add(og);
          const hoodD = ring.rad * 1.4;
          const hood = new THREE.CylinderGeometry(ring.rad * 1.02, ring.rad * 1.10, hoodD, 8);
          hood.rotateX(Math.PI / 2);
          this.place(og, hood, ribMat, { y: 0, z: hoodD * 0.14, rx: -tilt * 0.45, baseDark: 0.90 });
          const rim = new THREE.TorusGeometry(ring.rad * 0.88, ring.rad * 0.24, 5, 10);
          this.place(og, rim, ribMat, { y: 0, z: hoodD * 0.52, rx: -tilt * 0.45, baseDark: 0.98 });
          const pane = new THREE.CircleGeometry(ring.rad * 0.70, 10);
          this.place(og, pane, glass, { y: 0, z: hoodD * 0.54, rx: -tilt * 0.45, shadow: false, baseDark: 0.90 });
        }
      }
    }

    // 4. Krönende Laterne (gestufter Sockel, schlanke 8-Säulen-Galerie, Bogenfenster, Gesims, Kupfer-Haube, Goldkreuz)
    if (opts.lantern !== false) {
      const lanY = kH - 0.06 * sc;
      const lanR = Math.max(0.46, R * 0.235);
      const lanH = Math.max(1.05, kH * 0.36);

      // Gestufter Laternen-Sockel
      const base1H = 0.22 * sc;
      const base2H = 0.16 * sc;
      this.cyl(g, lanR * 1.26, lanR * 1.38, base1H, 8, trim, { y: lanY, ry: Math.PI / 8, uv: 1.2, baseDark: 0.88 });
      this.cyl(g, lanR * 1.12, lanR * 1.20, base2H, 8, trim, { y: lanY + base1H, ry: Math.PI / 8, uv: 1.2, baseDark: 0.92 });

      const shaftY = lanY + base1H + base2H;
      // Innerer verglaster Kern (leuchtet nachts warm!)
      this.cyl(g, lanR * 0.68, lanR * 0.68, lanH, 8, glass, { y: shaftY, ry: Math.PI / 8, shadow: false });
      // 8 schlanke Säulen-Pfeiler + kleine Bogen-Gesimse rundherum
      const colR = Math.max(0.06, lanR * 0.105);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const cx = Math.sin(a) * lanR * 0.95;
        const cz = Math.cos(a) * lanR * 0.95;
        this.cyl(g, colR * 0.88, colR * 1.02, lanH, 6, trim, { x: cx, y: shaftY, z: cz, uv: 1.0, baseDark: 0.92 });
        this.box(g, colR * 2.4, 0.12 * sc, colR * 2.4, trim, { x: cx, y: shaftY + lanH - 0.12 * sc, z: cz, ry: a, baseDark: 0.96 });
      }
      // Oberes Gesims + kleine Attika der Laterne
      const topCorn1 = 0.18 * sc;
      const topCorn2 = 0.14 * sc;
      this.cyl(g, lanR * 1.28, lanR * 1.08, topCorn1, 8, trim, { y: shaftY + lanH, ry: Math.PI / 8, uv: 1.2, baseDark: 0.94 });
      this.cyl(g, lanR * 1.02, lanR * 1.06, topCorn2, 8, trim, { y: shaftY + lanH + topCorn1, ry: Math.PI / 8, uv: 1.2, baseDark: 0.96 });

      // Geschwungene kleine Kupfer-Haube auf der Laterne
      const capY = shaftY + lanH + topCorn1 + topCorn2 - 0.02;
      const capH = lanR * 1.18;
      const capPts: THREE.Vector2[] = [];
      for (let i = 0; i <= 7; i++) {
        const t = i / 7;
        const rC = Math.max(0.03, lanR * 0.94 * Math.pow(Math.cos(t * Math.PI * 0.5), 0.82));
        capPts.push(new THREE.Vector2(rC, Math.sin(t * Math.PI * 0.5) * capH));
      }
      const capGeo = new THREE.LatheGeometry(capPts, 12);
      this.place(g, capGeo, domeMat, { y: capY, baseDark: 0.92, topDark: 1.12 });

      // Vergoldeter Knauf + schlankes Kreuz obendrauf
      if (opts.cross !== false) {
        const tipY = capY + capH;
        const crSc = Math.max(0.95, sc * 0.92);
        this.cyl(g, 0.045 * crSc, 0.08 * crSc, 0.20 * crSc, 6, finMat, { y: tipY });
        this.place(g, new THREE.SphereGeometry(0.115 * crSc, 8, 6), finMat, { y: tipY + 0.24 * crSc });
        this.box(g, 0.068 * crSc, 0.88 * crSc, 0.068 * crSc, finMat, { y: tipY + 0.30 * crSc });
        this.box(g, 0.48 * crSc, 0.068 * crSc, 0.068 * crSc, finMat, { y: tipY + 0.84 * crSc });
      }
    }

    return g;
  }

  /**
   * Interner Helfer: Schräges, ebenes Trapez-/Rechteck-Dachsegment mit exakten abwärts laufenden
   * Ziegel-UVs (`u` entlang First/Traufe, `v` entlang Dachneigung von Traufe nach First) und realer Dicke.
   */
  private slopedPrism(
    parent: THREE.Object3D,
    r0: [number, number, number],
    r1: [number, number, number],
    e1: [number, number, number],
    e0: [number, number, number],
    thickness: number,
    matKey: BauMatKey,
    tileSize: number,
  ) {
    const vR0 = new THREE.Vector3(...r0);
    const vR1 = new THREE.Vector3(...r1);
    const vE1 = new THREE.Vector3(...e1);
    const vE0 = new THREE.Vector3(...e0);

    // Horizontale Achse entlang First (uDir) & Aufwärts-Neigungsachse (vDir)
    const uDir = new THREE.Vector3().subVectors(vR1, vR0).normalize();
    const rawUp = new THREE.Vector3().subVectors(vR1, vE1);
    const nrm = new THREE.Vector3().crossVectors(uDir, rawUp);
    if (nrm.y < 0) nrm.negate();
    nrm.normalize();
    const vDir = new THREE.Vector3().crossVectors(nrm, uDir).normalize();
    if (vDir.dot(rawUp) < 0) vDir.negate();

    const inv = 1 / Math.max(0.15, tileSize);
    const uvTop = (p: THREE.Vector3): [number, number] => [
      p.clone().sub(vR0).dot(uDir) * inv,
      p.clone().sub(vE1).dot(vDir) * inv,
    ];

    const off = nrm.clone().multiplyScalar(-thickness);
    const bR0 = vR0.clone().add(off);
    const bR1 = vR1.clone().add(off);
    const bE1 = vE1.clone().add(off);
    const bE0 = vE0.clone().add(off);

    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const eA = new THREE.Vector3();
    const eB = new THREE.Vector3();
    const fn = new THREE.Vector3();

    const addQuad = (
      a: THREE.Vector3,
      b: THREE.Vector3,
      c: THREE.Vector3,
      d: THREE.Vector3,
      outHint: THREE.Vector3,
      uvs: [[number, number], [number, number], [number, number], [number, number]],
    ) => {
      eA.subVectors(b, a);
      eB.subVectors(c, a);
      fn.crossVectors(eA, eB);
      const flip = fn.dot(outHint) < 0;
      if (flip) fn.negate();
      fn.normalize();
      const idx = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      const pts4 = [a, b, c, d];
      for (const k of idx) {
        pos.push(pts4[k].x, pts4[k].y, pts4[k].z);
        nor.push(fn.x, fn.y, fn.z);
        uv.push(uvs[k][0], uvs[k][1]);
      }
    };

    // Oberseite (Ziegel laufen entlang vDir die Schräge hinab!)
    addQuad(vR0, vR1, vE1, vE0, nrm, [uvTop(vR0), uvTop(vR1), uvTop(vE1), uvTop(vE0)]);
    // Unterseite
    const downN = nrm.clone().negate();
    addQuad(bR0, bE0, bE1, bR1, downN, [[0, 0], [0, 1], [1, 1], [1, 0]]);
    // Traufkante (vE0 -> vE1)
    const eaveOut = vDir.clone().negate();
    addQuad(vE0, vE1, bE1, bE0, eaveOut, [[0, 0.15], [1, 0.15], [1, 0], [0, 0]]);
    // Giebelkante 1 (vR1 -> vE1)
    addQuad(vR1, bR1, bE1, vE1, uDir, [[0, 0.15], [0, 0], [1, 0], [1, 0.15]]);
    // Kante 0 (vR0 -> vE0)
    const backOut = uDir.clone().negate();
    addQuad(vR0, vE0, bE0, bR0, backOut, [[0, 0.15], [1, 0.15], [1, 0], [0, 0]]);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.place(parent, geo, matKey, { baseDark: 0.88, topDark: 1.02 });
  }

  /**
   * Sauberes Pultdach für Seitenschiffe / Anbauten mit abwärts laufenden Ziegel-UVs
   * (`v` entlang der Dachneigung von außen nach innen), Traufgesims & Stein-Ortgang.
   * Neigt sich in lokalem Koordinatensystem von `x = -w/2` (hBack, Wandseite) nach `x = +w/2` (hFront, Traufe).
   * Parameter: `w` Tiefe (X), `d` Länge (Z), `hBack`/`hFront` Höhen, `x`/`z`/`ry`, `roofMat`/`trimMat`, `uv`, `overhangFront`.
   */
  slopedRoofSlab(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      hBack: number;
      hFront: number;
      x?: number;
      z?: number;
      ry?: number;
      roofMat?: BauMatKey;
      trimMat?: BauMatKey;
      thickness?: number;
      overhangFront?: number;
      endCaps?: boolean;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const roofMat = opts.roofMat ?? 'terracottaTile';
    const trim = opts.trimMat ?? 'limestoneTrim';
    const thick = opts.thickness ?? 0.14;
    const ovF = opts.overhangFront ?? 0.18;
    const tile = opts.uv ?? 1.45;
    const hw = opts.w * 0.5;
    const hd = opts.d * 0.5;
    // Traufhöhe leicht abgesenkt entsprechend Überstand
    const slopePerM = (opts.hBack - opts.hFront) / Math.max(0.1, opts.w);
    const yFrontEdge = opts.hFront - ovF * slopePerM;

    this.slopedPrism(
      g,
      [-hw - 0.04, opts.hBack + thick, -hd],
      [-hw - 0.04, opts.hBack + thick, hd],
      [hw + ovF, yFrontEdge + thick, hd],
      [hw + ovF, yFrontEdge + thick, -hd],
      thick,
      roofMat,
      tile,
    );

    if (opts.endCaps) {
      const slopeLen = Math.hypot(opts.w + ovF + 0.04, opts.hBack - yFrontEdge);
      const slopeAng = Math.atan2(opts.hBack - yFrontEdge, opts.w + ovF + 0.04);
      for (const end of [-1, 1] as const) {
        const cap = new THREE.BoxGeometry(slopeLen + 0.06, thick * 1.15, 0.12);
        applyWorldBoxUV(cap, slopeLen, thick, 0.12, 1.4);
        this.place(g, cap, trim, {
          x: (ovF - 0.04) * 0.5,
          y: (opts.hBack + yFrontEdge) * 0.5 + thick * 0.6,
          z: end * (hd + 0.04),
          rz: -slopeAng,
          baseDark: 0.88,
        });
      }
    }
    return g;
  }

  /**
   * Sauberes Kreuz-Satteldach (Langhaus + Querhaus gleicher Breite `naveW`) mit exakten 45°-Kehlen
   * (null Z-Fighting, null überstehende Dachstücke), durchgehendem First, abwärts laufenden Ziegel-UVs,
   * gerahmten Dreiecksgiebeln, optionalen Gauben, Giebelkreuzen und Eck-Urnen.
   * Parameter: `naveW` Breite von Lang- & Querhaus, `naveFront`/`naveBack` Z-Enden, `transLeft`/`transRight` X-Enden,
   * `crossZ` Vierungs-Z, `h` Dachhöhe, `y` Traufhöhe, `overhang` Überstand, `dormers`, `crosses`, `finials`, `uv`.
   */
  crossGableRoof(
    parent: THREE.Object3D,
    opts: {
      naveW: number;
      naveFront: number;
      naveBack: number;
      transLeft: number;
      transRight: number;
      crossZ: number;
      h: number;
      y: number;
      roofMat?: BauMatKey;
      trimMat?: BauMatKey;
      gableMat?: BauMatKey;
      ridgeMat?: BauMatKey;
      overhang?: number;
      thickness?: number;
      dormers?: boolean;
      crosses?: boolean;
      finials?: boolean;
      frontGable?: boolean;
      backGable?: boolean;
      ridgeCrest?: boolean;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    parent.add(g);

    const roofMat = opts.roofMat ?? 'terracottaTile';
    const trim = opts.trimMat ?? 'limestoneTrim';
    const gableMat = opts.gableMat ?? 'ashlar';
    const ridgeMat = opts.ridgeMat ?? 'limestoneTrim';
    const ov = opts.overhang ?? 0.22;
    const thick = opts.thickness ?? 0.15;
    const tile = opts.uv ?? 1.5;
    const hw = opts.naveW * 0.5 + ov;
    const y0 = opts.y;
    const yR = opts.y + opts.h;
    const cz = opts.crossZ;
    const topR = yR + thick;
    const topE = y0 + thick * 0.85;

    // 1. Acht trapezförmige Dachflächen, die sich an den 45°-Kehlen (0,topR,cz) ↔ (±hw,topE,cz±hw) exakt treffen!
    // Front-Langhaus (+Z Arm: cz -> naveFront)
    this.slopedPrism(g, [0, topR, cz], [0, topR, opts.naveFront], [hw, topE, opts.naveFront], [hw, topE, cz + hw], thick, roofMat, tile);
    this.slopedPrism(g, [0, topR, opts.naveFront], [0, topR, cz], [-hw, topE, cz + hw], [-hw, topE, opts.naveFront], thick, roofMat, tile);

    // Chor / Rück-Langhaus (-Z Arm: cz -> naveBack)
    this.slopedPrism(g, [0, topR, opts.naveBack], [0, topR, cz], [hw, topE, cz - hw], [hw, topE, opts.naveBack], thick, roofMat, tile);
    this.slopedPrism(g, [0, topR, cz], [0, topR, opts.naveBack], [-hw, topE, opts.naveBack], [-hw, topE, cz - hw], thick, roofMat, tile);

    // Rechtes Querhaus (+X Arm: 0 -> transRight)
    this.slopedPrism(g, [opts.transRight, topR, cz], [0, topR, cz], [hw, topE, cz + hw], [opts.transRight, topE, cz + hw], thick, roofMat, tile);
    this.slopedPrism(g, [0, topR, cz], [opts.transRight, topR, cz], [opts.transRight, topE, cz - hw], [hw, topE, cz - hw], thick, roofMat, tile);

    // Linkes Querhaus (-X Arm: 0 -> transLeft)
    this.slopedPrism(g, [0, topR, cz], [opts.transLeft, topR, cz], [opts.transLeft, topE, cz + hw], [-hw, topE, cz + hw], thick, roofMat, tile);
    this.slopedPrism(g, [opts.transLeft, topR, cz], [0, topR, cz], [-hw, topE, cz - hw], [opts.transLeft, topE, cz - hw], thick, roofMat, tile);

    // 2. Durchgehende Firstkappen (Langhaus & Querhaus)
    const sc = Math.max(0.9, opts.naveW / 3.8);
    const naveLen = opts.naveFront - opts.naveBack;
    this.box(g, 0.22 * sc, 0.18 * sc, naveLen + 0.14 * sc, ridgeMat, {
      x: 0,
      y: topR - 0.04 * sc,
      z: (opts.naveFront + opts.naveBack) * 0.5,
      uv: 1.6,
      baseDark: 0.90,
    });
    const transLen = opts.transRight - opts.transLeft;
    this.box(g, transLen + 0.14 * sc, 0.18 * sc, 0.22 * sc, ridgeMat, {
      x: (opts.transRight + opts.transLeft) * 0.5,
      y: topR - 0.04 * sc,
      z: cz,
      uv: 1.6,
      baseDark: 0.90,
    });

    // 3. Vier sauber gerahmte klassische Dreiecksgiebel (Front, Chor, Links, Rechts)
    const addGableEnd = (gx: number, gz: number, ry: number, withMedallion: boolean) => {
      const gg = new THREE.Group();
      gg.position.set(gx, y0, gz);
      gg.rotation.y = ry;
      g.add(gg);

      const gHalf = opts.naveW * 0.5;
      const gDepth = 0.28 * sc;
      const tri = new THREE.Shape();
      tri.moveTo(-gHalf, 0);
      tri.lineTo(gHalf, 0);
      tri.lineTo(0, opts.h);
      tri.closePath();
      const tg = new THREE.ExtrudeGeometry(tri, { depth: gDepth, bevelEnabled: false });
      tg.translate(0, 0, -gDepth);
      applyTriplanarUV(tg, 1.8);
      this.place(gg, tg, gableMat, { baseDark: 0.88, topDark: 0.96 });

      // Profilierte Schräggesimse (Giebelrahmen) links & rechts
      const slopeLen = Math.hypot(hw + 0.08 * sc, opts.h + 0.08 * sc);
      const slopeAng = Math.atan2(opts.h, hw);
      for (const side of [-1, 1] as const) {
        const rake = new THREE.BoxGeometry(slopeLen, 0.22 * sc, 0.28 * sc);
        applyWorldBoxUV(rake, slopeLen, 0.22 * sc, 0.28 * sc, 1.8);
        this.place(gg, rake, trim, {
          x: side * (hw * 0.5),
          y: opts.h * 0.5 + thick * 0.45,
          z: 0.03 * sc,
          rz: -side * slopeAng,
          baseDark: 0.90,
          topDark: 1.0,
        });
      }

      // Kleines rundes Medaillon im Giebelfeld
      if (withMedallion) {
        const med = new THREE.TorusGeometry(0.24 * sc, 0.048 * sc, 6, 12);
        this.place(gg, med, trim, { y: opts.h * 0.42, z: 0.04 * sc, baseDark: 0.92 });
      }

      // Steinkreuz auf der Giebelspitze + kleine Eck-Urnen links/rechts
      if (opts.crosses !== false) {
        this.box(gg, 0.16 * sc, 0.18 * sc, 0.16 * sc, trim, { y: opts.h + thick * 0.7, z: 0.01 });
        this.box(gg, 0.085 * sc, 0.56 * sc, 0.085 * sc, trim, { y: opts.h + thick * 0.7 + 0.18 * sc, z: 0.01 });
        this.box(gg, 0.32 * sc, 0.08 * sc, 0.085 * sc, trim, { y: opts.h + thick * 0.7 + 0.50 * sc, z: 0.01 });
      }
      if (opts.finials !== false) {
        for (const side of [-1, 1] as const) {
          this.box(gg, 0.20 * sc, 0.22 * sc, 0.20 * sc, trim, { x: side * (gHalf + 0.08 * sc), y: 0.08 * sc, z: 0.02 * sc });
          this.cyl(gg, 0.045 * sc, 0.085 * sc, 0.30 * sc, 6, trim, { x: side * (gHalf + 0.08 * sc), y: 0.30 * sc, z: 0.02 * sc });
        }
      }
    };

    if (opts.frontGable !== false) addGableEnd(0, opts.naveFront, 0, true);
    if (opts.backGable !== false) addGableEnd(0, opts.naveBack, Math.PI, false);
    addGableEnd(opts.transRight, cz, Math.PI / 2, true);
    addGableEnd(opts.transLeft, cz, -Math.PI / 2, true);

    // Optionaler gotischer Metall-Firstkamm entlang der Dachfirste
    if (opts.ridgeCrest) {
      const crestH = 0.28 * sc;
      const step = 0.88 * sc;
      for (let z = opts.naveBack + 0.5; z <= opts.naveFront - 0.5; z += step) {
        if (Math.abs(z - cz) < 1.35) continue;
        this.cyl(g, 0.014, 0.045, crestH, 4, ridgeMat, { x: 0, y: topR + 0.10 * sc, z, baseDark: 0.84 });
      }
      for (let x = opts.transLeft + 0.5; x <= opts.transRight - 0.5; x += step) {
        if (Math.abs(x) < 1.35) continue;
        this.cyl(g, 0.014, 0.045, crestH, 4, ridgeMat, { x, y: topR + 0.10 * sc, z: cz, baseDark: 0.84 });
      }
    }

    // 4. Kleine Renaissance-Dachgauben sauber auf die Dachschrägen gesetzt
    if (opts.dormers) {
      const addDormer = (dx: number, dz: number, ry: number) => {
        const dg = new THREE.Group();
        dg.position.set(dx, y0 + opts.h * 0.45, dz);
        dg.rotation.y = ry;
        g.add(dg);
        this.box(dg, 0.44 * sc, 0.42 * sc, 0.54 * sc, trim, { y: -0.10 * sc, z: -0.10 * sc, uv: 1.4, baseDark: 0.86 });
        this.box(dg, 0.22 * sc, 0.24 * sc, 0.06 * sc, 'glassDom', { y: 0.03 * sc, z: 0.16 * sc, shadow: false });
        // Kleines Satteldächlein auf der Gaube
        for (const s of [-1, 1] as const) {
          const hood = new THREE.BoxGeometry(0.34 * sc, 0.065 * sc, 0.64 * sc);
          this.place(dg, hood, roofMat, { x: s * 0.14 * sc, y: 0.38 * sc, z: -0.06 * sc, rz: -s * 0.55, baseDark: 0.88 });
        }
      };

      const frontStart = cz + hw + 0.6 * sc;
      const frontSpanLen = Math.max(0.5, opts.naveFront - frontStart - 0.6 * sc);
      for (const side of [-1, 1] as const) {
        const xPos = side * (hw * 0.52);
        const ry = side > 0 ? Math.PI / 2 : -Math.PI / 2;
        addDormer(xPos, frontStart + frontSpanLen * 0.28, ry);
        addDormer(xPos, frontStart + frontSpanLen * 0.72, ry);
        // Eine Gaube je Querhaus-Arm (vordere & hintere Schräge)
        const trMid = (hw + opts.transRight) * 0.52;
        addDormer(side * trMid, cz + hw * 0.52, 0);
        addDormer(side * trMid, cz - hw * 0.52, Math.PI);
      }
    }

    return g;
  }

  /**
   * Sauberes Facetten-Zeltdach / Halbkegeldach für halbachteckige Apsiden und achteckige Turmhauben,
   * mit radial abwärts laufenden Ziegel-UVs je Facette und optionalen Gratziegeln.
   * Parameter: `radius`, `h` Dachhöhe, `y`/`x`/`z`/`ry`, `facets` (Standard 8), `arc` Winkelbogen (2*PI voll, PI halb),
   * `roofMat`, `ridgeMat`, `uv`.
   */
  hipEnd(
    parent: THREE.Object3D,
    opts: {
      radius: number;
      h: number;
      y: number;
      x?: number;
      z?: number;
      ry?: number;
      facets?: number;
      arc?: number;
      roofMat?: BauMatKey;
      ridgeMat?: BauMatKey;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const R = opts.radius;
    const h = opts.h;
    const facets = opts.facets ?? 8;
    const arc = opts.arc ?? Math.PI * 2;
    const startA = -arc * 0.5;
    const inv = 1 / Math.max(0.15, opts.uv ?? 1.45);
    const roofMat = opts.roofMat ?? 'terracottaTile';

    const pos: number[] = [];
    const nor: number[] = [];
    const uv: number[] = [];
    const apex = new THREE.Vector3(0, h, 0);
    const p0 = new THREE.Vector3();
    const p1 = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const eDir = new THREE.Vector3();
    const sDir = new THREE.Vector3();
    const nrm = new THREE.Vector3();
    const eA = new THREE.Vector3();
    const eB = new THREE.Vector3();

    for (let i = 0; i < facets; i++) {
      const a0 = startA + (i / facets) * arc;
      const a1 = startA + ((i + 1) / facets) * arc;
      p0.set(Math.sin(a0) * R, 0, Math.cos(a0) * R);
      p1.set(Math.sin(a1) * R, 0, Math.cos(a1) * R);
      mid.addVectors(p0, p1).multiplyScalar(0.5);

      eDir.subVectors(p1, p0).normalize();
      sDir.subVectors(apex, mid);
      const slopeLen = sDir.length();
      sDir.divideScalar(Math.max(0.001, slopeLen));

      eA.subVectors(p1, p0);
      eB.subVectors(apex, p0);
      nrm.crossVectors(eA, eB);
      if (nrm.y < 0) nrm.negate();
      nrm.normalize();

      const halfEdge = p0.distanceTo(p1) * 0.5;
      // Prüfe Ausrichtung nach außen (mid + y)
      const outDot = nrm.x * mid.x + nrm.z * mid.z;
      const triPts: Array<[THREE.Vector3, [number, number]]> = outDot >= 0
        ? [[p0, [-halfEdge * inv, 0]], [p1, [halfEdge * inv, 0]], [apex, [0, slopeLen * inv]]]
        : [[p1, [halfEdge * inv, 0]], [p0, [-halfEdge * inv, 0]], [apex, [0, slopeLen * inv]]];
      for (const [v, uvp] of triPts) {
        pos.push(v.x, v.y, v.z);
        nor.push(nrm.x, nrm.y, nrm.z);
        uv.push(uvp[0], uvp[1]);
      }

      // Feiner Gratziegel entlang der Facettenkante
      if (opts.ridgeMat) {
        const edgeLen = Math.hypot(R, h);
        const tilt = Math.atan2(R, h);
        const ridge = new THREE.CylinderGeometry(0.036, 0.044, edgeLen, 5);
        const rm = this.place(g, ridge, opts.ridgeMat, {
          x: Math.sin(a0) * R * 0.5,
          y: h * 0.5 + 0.02,
          z: Math.cos(a0) * R * 0.5,
          ry: a0,
          baseDark: 0.88,
        });
        rm.rotateX(-tilt);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    this.place(g, geo, roofMat, { baseDark: 0.86, topDark: 1.02 });

    return g;
  }

  /**
   * Filigranes Renaissance-Glockentürmchen mit Brüstung, 4 Bogenöffnungen, Bronzeglocke,
   * Gesims, achteckiger Ziegel-Kuppelhaube und schlanker Spitze (Dom-Fassade / Kirchen / Rathäuser).
   */
  renaissanceTurret(
    parent: THREE.Object3D,
    opts: {
      size: number;
      h: number;
      x: number;
      y: number;
      z: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      roofMat?: BauMatKey;
      bellMat?: BauMatKey;
      finialMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const sz = opts.size;
    const h = opts.h;
    const sc = Math.max(0.85, sz / 1.24);
    const wall = opts.wallMat ?? 'ashlar';
    const trim = opts.trimMat ?? 'limestoneTrim';
    const roof = opts.roofMat ?? 'terracottaTile';
    const bell = opts.bellMat ?? 'copperRib';
    const fin = opts.finialMat ?? 'gold';

    // 1. Sockel-Gesims & niedrige Balustrade (offene Baluster wie in der Vorlage!)
    const baseCornH = 0.18 * sc;
    this.cornice(g, { w: sz, d: sz, h: baseCornH, overhang: 0.12 * sc, y: 0, mat: trim, uv: 1.6 });
    const baseY = baseCornH;
    const railH = h * 0.22;
    const pierW = sz * 0.19;
    const off = sz * 0.5 - pierW * 0.5;
    this.box(g, sz * 0.94, 0.08 * sc, sz * 0.94, wall, { y: baseY, uv: 1.5, baseDark: 0.88 });
    this.box(g, sz * 1.00, 0.08 * sc, sz * 1.00, trim, { y: baseY + railH, uv: 1.5, baseDark: 0.94 });

    // 2. 4 schlanke Eckpfeiler der offenen Glockenstube + Baluster + hohe Bogenöffnungen auf allen 4 Seiten
    for (const sx of [-off, off]) {
      for (const szp of [-off, off]) {
        this.box(g, pierW, h, pierW, trim, { x: sx, y: baseY, z: szp, uv: 1.5, baseDark: 0.90, topDark: 1.0 });
      }
    }
    const clearW = sz - pierW * 2;
    const archR = clearW * 0.5;
    const archY = baseY + h - archR - 0.14 * sc;
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const ag = new THREE.Group();
      ag.rotation.y = a;
      g.add(ag);
      // 3 zierliche Baluster je Seite
      for (let b = -1; b <= 1; b++) {
        this.cyl(ag, 0.036 * sc, 0.044 * sc, railH, 5, trim, { x: b * (clearW * 0.28), y: baseY, z: off, baseDark: 0.86 });
      }
      this.box(ag, sz - pierW * 1.3, 0.14 * sc, pierW * 0.88, trim, { y: baseY + h - 0.14 * sc, z: off, uv: 1.4 });
      const arc = new THREE.TorusGeometry(archR, 0.062 * sc, 6, 8, Math.PI);
      this.place(ag, arc, trim, { y: archY, z: off, baseDark: 0.90 });
    }

    // 3. Kleine Bronzeglocke hängend in der offenen Glockenstube
    this.box(g, 0.08 * sc, 0.30 * sc, 0.08 * sc, 'timberDark', { y: baseY + h - 0.38 * sc });
    this.cyl(g, 0.10 * sc, 0.22 * sc, 0.34 * sc, 8, bell, { y: baseY + railH + (h - railH) * 0.32, baseDark: 0.78 });

    // 4. Oberes Gesims + achteckige Terrakotta-Haube mit abwärts laufenden Ziegeln + Spitze
    const topY = baseY + h;
    const topCornH = 0.22 * sc;
    this.cornice(g, { w: sz, d: sz, h: topCornH, overhang: 0.14 * sc, y: topY, mat: trim, uv: 1.6 });
    this.hipEnd(g, {
      radius: sz * 0.62,
      h: sz * 0.66,
      y: topY + topCornH,
      ry: Math.PI / 8,
      facets: 8,
      arc: Math.PI * 2,
      roofMat: roof,
      ridgeMat: trim,
      uv: 1.1,
    });
    const tipY = topY + topCornH + sz * 0.66;
    this.place(g, new THREE.SphereGeometry(0.075 * sc, 6, 6), fin, { y: tipY + 0.06 * sc });
    this.box(g, 0.042 * sc, 0.34 * sc, 0.042 * sc, fin, { y: tipY + 0.10 * sc });
    return g;
  }

  /** Achteckiger Tambour + gerippte Kupfer-Kuppel + Laterne (komfortabler Verbund aus `drum` + `dome`). */
  renaissanceDome(
    parent: THREE.Object3D,
    opts: { radius: number; drumHeight: number; domeHeight: number; y: number; x?: number; z?: number },
  ) {
    const { topY } = this.drum(parent, {
      radius: opts.radius,
      height: opts.drumHeight,
      y: opts.y,
      x: opts.x,
      z: opts.z,
      sides: 8,
      pairedColumns: true,
      withAttic: true,
      withFinials: true,
    });
    this.dome(parent, {
      radius: opts.radius * 0.98,
      height: opts.domeHeight,
      y: topY - 0.04,
      x: opts.x,
      z: opts.z,
      profile: 'ogival',
      ribs: 8,
      minorRibs: true,
      lantern: true,
      cross: true,
    });
  }

  /** Flankierender Glockenturm-Aufsatz (Standard-Wrapper für `renaissanceTurret`). */
  bellTurret(parent: THREE.Object3D, x: number, y: number, z: number, size: number, h: number) {
    this.renaissanceTurret(parent, { x, y, z, size, h });
  }

  /**
   * Geschwungene Renaissance-Volute / Konsol-Stütze (verbindet das höhere Mittelschiff
   * harmonisch mit den niedrigeren Seitenschiffen oder Glockenturm-Unterbauten).
   * Verläuft in lokalem +X (nach außen) und +Y (von 0 bis `h`). `side = 1` (+X) oder `-1` (-X).
   */
  volute(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      depth?: number;
      x: number;
      y: number;
      z: number;
      side?: 1 | -1;
      ry?: number;
      mat?: BauMatKey;
      trimMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const sx = opts.side ?? 1;
    const w = opts.w;
    const h = opts.h;
    const d = opts.depth ?? 0.36;
    const mat = opts.mat ?? 'ashlar';
    const trim = opts.trimMat ?? 'limestoneTrim';

    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(sx * w, 0);
    shape.lineTo(sx * w, h * 0.14);
    shape.bezierCurveTo(sx * w * 0.72, h * 0.16, sx * w * 0.56, h * 0.56, sx * w * 0.16, h * 0.88);
    shape.lineTo(0, h);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 8 });
    geo.translate(0, 0, -d * 0.5);
    applyTriplanarUV(geo, 1.5);
    this.place(g, geo, mat, { baseDark: 0.86, topDark: 0.98 });

    // Zier-Schnecke unten außen & Deckleiste oben
    const curl = new THREE.CylinderGeometry(h * 0.11, h * 0.11, d + 0.08, 10);
    curl.rotateX(Math.PI / 2);
    this.place(g, curl, trim, { x: sx * (w - h * 0.12), y: h * 0.12, baseDark: 0.92 });
    return g;
  }

  // ── Platz-Baukasten (Domplatz, Kathedrale, Tempel, Rathaus) ───────────────

  /**
   * Steinplatten-Terrasse / Vorplatz-Platte (abgefast) mit sauberer Welt-UV und optionaler
   * heller Randbordüre (`curb`).
   */
  plazaSlab(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      h: number;
      bevel?: number;
      x?: number;
      y?: number;
      z?: number;
      mat?: BauMatKey;
      curbMat?: BauMatKey;
      curb?: boolean;
      uv?: number;
      shadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    parent.add(g);

    const mat = opts.mat ?? 'stonePad';
    const bev = opts.bevel ?? 0.35;
    const uv = opts.uv ?? 2.6;
    if (opts.curb) {
      this.chamferBox(g, opts.w + 0.24, Math.max(0.06, opts.h - 0.02), opts.d + 0.24, bev + 0.08, opts.curbMat ?? 'limestoneTrim', {
        y: 0,
        uv: uv * 0.85,
        baseDark: 0.82,
        topDark: 0.96,
        shadow: opts.shadow,
      });
    }
    this.chamferBox(g, opts.w, opts.h, opts.d, bev, mat, {
      y: 0,
      uv,
      baseDark: 0.80,
      topDark: 1.02,
      shadow: opts.shadow,
    });
    return g;
  }

  /** Quadratischer Steinpfeiler mit auskragender Deckplatte (für Brüstungen, Treppen & Plätze). */
  plazaPier(
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    opts: { w?: number; h?: number; mat?: BauMatKey; capMat?: BauMatKey } = {},
  ) {
    const w = opts.w ?? 0.56;
    const h = opts.h ?? 0.72;
    const mat = opts.mat ?? 'limestoneTrim';
    const cap = opts.capMat ?? 'limestoneTrim';
    this.box(parent, w, h, w, mat, { x, y, z, uv: 1.5, baseDark: 0.84, topDark: 0.96 });
    this.box(parent, w + 0.12, 0.12, w + 0.12, cap, { x, y: y + h, z, uv: 1.5, baseDark: 0.94, topDark: 1.0 });
  }

  /**
   * Niedrige umlaufende Platz-Brüstungsmauer entlang einer Punktliste `[x, z]`
   * mit überstehender Stein-Abdeckplatte und optionalen Eckpfeilern.
   */
  plazaParapet(
    parent: THREE.Object3D,
    points: ReadonlyArray<[number, number]>,
    opts: {
      y: number;
      h?: number;
      thickness?: number;
      wallMat?: BauMatKey;
      capMat?: BauMatKey;
      piers?: boolean;
      pierHeight?: number;
      pierWidth?: number;
    },
  ) {
    const h = opts.h ?? 0.56;
    const th = opts.thickness ?? 0.34;
    const wall = opts.wallMat ?? 'ashlar';
    const cap = opts.capMat ?? 'limestoneTrim';
    const pierH = opts.pierHeight ?? h + 0.14;
    const pierW = opts.pierWidth ?? th + 0.22;

    for (let i = 0; i < points.length - 1; i++) {
      const [x1, z1] = points[i];
      const [x2, z2] = points[i + 1];
      const dx = x2 - x1;
      const dz = z2 - z1;
      const len = Math.hypot(dx, dz);
      if (len < 0.08) continue;
      const ry = Math.atan2(dx, dz);
      const mx = (x1 + x2) * 0.5;
      const mz = (z1 + z2) * 0.5;
      this.box(parent, th, h, len, wall, { x: mx, y: opts.y, z: mz, ry, uv: 1.8, baseDark: 0.82, topDark: 0.96 });
      this.box(parent, th + 0.12, 0.11, len + 0.10, cap, { x: mx, y: opts.y + h, z: mz, ry, uv: 1.8, baseDark: 0.94, topDark: 1.0 });
    }
    if (opts.piers !== false) {
      for (const [px, pz] of points) {
        this.plazaPier(parent, px, opts.y, pz, { w: pierW, h: pierH, mat: cap, capMat: cap });
      }
    }
  }

  /**
   * Monumentale Freitreppe vor einem Portal (+Z abwärts) mit optionalen abgestuften Treppenwangen
   * & Eingangspfeilern (für Dom, Kathedrale, Tempel, Rathaus).
   */
  grandStairs(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      depth: number;
      count: number;
      x?: number;
      y?: number;
      z: number;
      ry?: number;
      stepMat?: BauMatKey;
      cheekMat?: BauMatKey;
      spread?: number;
      cheeks?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const sm = opts.stepMat ?? 'limestoneTrim';
    const cm = opts.cheekMat ?? 'limestoneTrim';
    const sh = opts.h / opts.count;
    const sd = opts.depth / opts.count;
    const spread = opts.spread ?? 0.14;

    for (let i = 0; i < opts.count; i++) {
      const stepH = sh * (opts.count - i);
      const stepZ = i * sd;
      const stepW = opts.w + (opts.cheeks ? 0 : i * spread);
      this.box(g, stepW, stepH, sd + 0.04, sm, {
        y: 0,
        z: stepZ + sd * 0.5,
        uv: 1.8,
        baseDark: 0.84,
        topDark: 1.0,
      });
    }

    if (opts.cheeks) {
      const cw = 0.48;
      for (const sx of [-1, 1] as const) {
        const cx = sx * (opts.w * 0.5 + cw * 0.5);
        // Abgestufte Wangenmauer + Abschluss-Pfeiler am Fuß der Treppe
        this.box(g, cw, opts.h + 0.30, opts.depth * 0.52, cm, { x: cx, y: 0, z: opts.depth * 0.26, uv: 1.6, baseDark: 0.84 });
        this.box(g, cw + 0.10, 0.10, opts.depth * 0.56, cm, { x: cx, y: opts.h + 0.30, z: opts.depth * 0.26, uv: 1.6, baseDark: 0.94 });
        this.box(g, cw, opts.h * 0.55 + 0.24, opts.depth * 0.54, cm, { x: cx, y: 0, z: opts.depth * 0.74, uv: 1.6, baseDark: 0.84 });
        this.plazaPier(g, cx, 0, opts.depth - 0.16, { w: cw + 0.10, h: opts.h * 0.55 + 0.30, mat: cm, capMat: cm });
      }
    }
    return g;
  }

  /**
   * Klassische Hof- & Platzlaterne (Steinsockel, schlanker schmiedeeiserner Mast, verglaste Laterne
   * mit warmem Nachtlicht via `glassDom`, Kupfer-Haube). Teilt nur gemeinsame Materialien → 0 Extra-Drawcalls!
   */
  plazaLantern(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      h?: number;
      withPedestal?: boolean;
      pedMat?: BauMatKey;
      poleMat?: BauMatKey;
      capMat?: BauMatKey;
      finialMat?: BauMatKey;
      glassMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const pedMat = opts.pedMat ?? 'limestoneTrim';
    const poleMat = opts.poleMat ?? 'iron';
    const capMat = opts.capMat ?? 'copperRib';
    const finialMat = opts.finialMat ?? 'gold';
    const glassMat = opts.glassMat ?? 'glassDom';

    const totalH = opts.h ?? 2.75;
    let baseY = 0;
    if (opts.withPedestal !== false) {
      const pedH = 0.55;
      this.box(g, 0.42, pedH, 0.42, pedMat, { y: 0, uv: 1.2, baseDark: 0.82 });
      this.box(g, 0.48, 0.08, 0.48, pedMat, { y: pedH, uv: 1.2, baseDark: 0.92 });
      baseY = pedH + 0.08;
    }

    const poleH = Math.max(0.75, totalH - baseY - 0.50);
    this.cyl(g, 0.060, 0.085, 0.18, 6, poleMat, { y: baseY, baseDark: 0.80 });
    this.cyl(g, 0.038, 0.052, poleH, 6, poleMat, { y: baseY + 0.16, baseDark: 0.84 });
    const headY = baseY + 0.16 + poleH;
    // Laternen-Sockel, verglastes Gehäuse (leuchtet nachts warm), 4 Eckstreben & Haube
    this.cyl(g, 0.17, 0.08, 0.09, 6, poleMat, { y: headY, baseDark: 0.84 });
    this.cyl(g, 0.15, 0.12, 0.30, 6, glassMat, { y: headY + 0.09, shadow: false, baseDark: 1.0 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      this.box(g, 0.022, 0.32, 0.022, poleMat, { x: Math.sin(a) * 0.15, y: headY + 0.08, z: Math.cos(a) * 0.15, shadow: false });
    }
    this.cyl(g, 0.035, 0.21, 0.15, 6, capMat, { y: headY + 0.39, baseDark: 0.90 });
    this.place(g, new THREE.SphereGeometry(0.048, 6, 5), finialMat, { y: headY + 0.56, shadow: false });
    return g;
  }

  /** Klassischer steinerner Platz-Poller (Sockel, achteckiger Schaft, Kugelkopf). */
  plazaBollard(parent: THREE.Object3D, x: number, y: number, z: number, h = 0.86) {
    this.box(parent, 0.32, 0.14, 0.32, 'limestoneTrim', { x, y, z, uv: 1.0, baseDark: 0.80 });
    this.cyl(parent, 0.105, 0.13, h - 0.26, 8, 'limestoneTrim', { x, y: y + 0.14, z, uv: 1.0, baseDark: 0.86, topDark: 0.96 });
    this.cyl(parent, 0.13, 0.12, 0.06, 8, 'limestoneTrim', { x, y: y + h - 0.14, z, uv: 1.0, baseDark: 0.90 });
    this.place(parent, new THREE.SphereGeometry(0.115, 7, 6), 'limestoneTrim', { x, y: y + h - 0.02, z, baseDark: 0.92 });
  }

  /**
   * Klassischer achteckiger Renaissance-Platzbrunnen (gestufter Sockel, Steinbecken mit Rand,
   * ruhige Wasserfläche, Mittelsäule mit Brunnenschale & Spitze).
   */
  plazaFountain(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      radius?: number;
      baseMat?: BauMatKey;
      waterMat?: BauMatKey;
      waterTint?: number;
      waterShadow?: boolean;
      finialShadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const R = opts.radius ?? 1.45;
    const baseMat = opts.baseMat ?? 'stonePad';
    const wMat = opts.waterMat ?? 'water';
    const wShadow = opts.waterShadow ?? false;
    const fShadow = opts.finialShadow ?? false;
    // Gestufter Sockel
    this.cyl(g, R * 1.18, R * 1.24, 0.14, 8, baseMat, { y: 0, ry: Math.PI / 8, uv: 2.0, baseDark: 0.82 });
    // Becken-Außenwand (8 gerade Segmente um hohles Wasserbecken)
    const wallH = 0.56;
    const apothem = R * Math.cos(Math.PI / 8);
    const sideLen = 2 * R * Math.sin(Math.PI / 8) + 0.08;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.box(g, sideLen, wallH, 0.22, 'ashlar', {
        x: Math.sin(a) * apothem,
        y: 0.14,
        z: Math.cos(a) * apothem,
        ry: a,
        uv: 1.4,
        baseDark: 0.84,
      });
      this.box(g, sideLen + 0.08, 0.09, 0.30, 'limestoneTrim', {
        x: Math.sin(a) * apothem,
        y: 0.14 + wallH,
        z: Math.cos(a) * apothem,
        ry: a,
        uv: 1.4,
        baseDark: 0.94,
      });
    }
    // Wasserfläche im Becken
    const waterDisc = new THREE.CircleGeometry(R * 0.92, 8);
    waterDisc.rotateX(-Math.PI / 2);
    this.place(g, waterDisc, wMat, {
      y: 0.14 + wallH - 0.06,
      ry: Math.PI / 8,
      shadow: wShadow,
      baseDark: 0.96,
      tint: opts.waterTint,
    });

    // Mittlere Brunnensäule + geschwungene Schale + Spitze
    this.cyl(g, 0.24, 0.34, 0.92, 8, 'limestoneTrim', { y: 0.14, uv: 1.2, baseDark: 0.84 });
    this.cyl(g, R * 0.44, 0.20, 0.22, 8, 'limestoneTrim', { y: 1.04, uv: 1.2, baseDark: 0.90 });
    const topWater = new THREE.CircleGeometry(R * 0.38, 8);
    topWater.rotateX(-Math.PI / 2);
    this.place(g, topWater, wMat, { y: 1.27, shadow: wShadow, tint: opts.waterTint });
    this.cyl(g, 0.09, 0.16, 0.48, 8, 'limestoneTrim', { y: 1.24, uv: 1.0, baseDark: 0.90 });
    this.place(g, new THREE.SphereGeometry(0.11, 7, 6), 'gold', { y: 1.78, shadow: fShadow });
    return g;
  }

  // ── Moderne Fassaden- & Technik-Bauteile (Epoche 7–9) ─────────────────────

  /** Vertiefte Glas-Vorhangfassade mit 3D-Aluminium-Pfosten & Riegeln (Rechenzentrum / Moderne / Zukunft). */
  curtainWallBay(
    parent: THREE.Object3D,
    opts: { w: number; h: number; x: number; y: number; z: number; ry?: number; cols: number; rows: number },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    // Zurückgesetzte Glas-/Server-Ebene (saubere 0..1 UVs auf serverGlass)
    const pane = new THREE.PlaneGeometry(opts.w, opts.h);
    const uv = pane.getAttribute('uv');
    const repX = Math.max(0.5, opts.cols / 4);
    const repY = Math.max(0.5, opts.rows / 4);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * repX, uv.getY(i) * repY);
    pane.translate(0, opts.h * 0.5, 0.02);
    this.place(g, pane, 'serverGlass', { shadow: false, baseDark: 0.96 });

    // 3D-Pfosten und Riegel (schlank, damit die Server-Fassade dahinter voll zur Geltung kommt)
    for (let c = 0; c <= opts.cols; c++) {
      const mx = -opts.w * 0.5 + (c / opts.cols) * opts.w;
      this.box(g, 0.042, opts.h, 0.09, 'metalDark', { x: mx, y: 0, z: 0.05, uv: 1.0 });
    }
    for (let r = 0; r <= opts.rows; r++) {
      const my = (r / opts.rows) * opts.h;
      this.box(g, opts.w + 0.04, 0.042, 0.09, 'metalDark', { y: my - 0.02, z: 0.05, uv: 1.0 });
    }
  }

  /** Metall-Lamellen-Lüftungsgitter (Rechenzentrum / Fabriken / Kraftwerke). */
  louverPanel(
    parent: THREE.Object3D,
    w: number,
    h: number,
    slats: number,
    x: number,
    y: number,
    z: number,
    ry = 0,
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    this.box(g, w, h, 0.06, 'iron', { y: 0, z: 0.02, baseDark: 0.65 });
    for (let i = 0; i < slats; i++) {
      const sy = 0.06 + (i / Math.max(1, slats - 1)) * (h - 0.12);
      this.box(g, w - 0.08, 0.04, 0.09, 'metalDark', { y: sy, z: 0.06, rx: 0.35, uv: 0.8 });
    }
  }

  /** Genehmigte schräge Solarmodul-Reihe (Photovoltaik mit CC0 SolarPanel003). */
  solarArray(parent: THREE.Object3D, cols: number, rows: number, panelW: number, panelH: number, x: number, y: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);

    const gapX = panelW + 0.08;
    const gapZ = panelH * 1.08;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c - (cols - 1) * 0.5) * gapX;
        const pz = (r - (rows - 1) * 0.5) * gapZ;
        // Alu-Ständer
        this.box(g, panelW * 0.72, 0.22, 0.05, 'metalLight', { x: px, y: 0, z: pz - panelH * 0.25 });
        this.box(g, panelW * 0.72, 0.08, 0.05, 'metalLight', { x: px, y: 0, z: pz + panelH * 0.25 });
        // Rahmen + Solar-Oberfläche
        const frame = new THREE.BoxGeometry(panelW, 0.04, panelH);
        this.place(g, frame, 'metalLight', { x: px, y: 0.18, z: pz, rx: 0.34, baseDark: 0.90 });
        const face = new THREE.PlaneGeometry(panelW - 0.05, panelH - 0.05);
        face.rotateX(-Math.PI / 2);
        face.translate(0, 0.024, 0);
        this.place(g, face, 'solar', { x: px, y: 0.18, z: pz, rx: 0.34, shadow: false, baseDark: 0.96 });
      }
    }
  }

  /** Industrieller Dach-Wärmetauscher / Großlüfter (rundes Gehäuse, Schutzgitter, Rotorblätter). */
  hvacFanUnit(parent: THREE.Object3D, size: number, h: number, x: number, y: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);

    // Eckiger Sockelkasten
    this.chamferBox(g, size, h * 0.65, size, 0.08, 'metalLight', { y: 0, uv: 1.4, baseDark: 0.80 });
    // Dunkler Lüfterschacht
    const r = size * 0.42;
    this.cyl(g, r * 0.94, r * 0.94, h * 0.42, 16, 'iron', { y: h * 0.52, baseDark: 0.45 });
    // Äußerer zylindrischer Lüfterkragen
    const ring = new THREE.TorusGeometry(r, size * 0.055, 8, 20);
    ring.rotateX(Math.PI / 2);
    this.place(g, ring, 'metalLight', { y: h * 0.92, baseDark: 0.92 });
    // Rotor-Nabe & 5 Lüfterflügel
    this.cyl(g, r * 0.18, r * 0.18, 0.14, 8, 'metalDark', { y: h * 0.64 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const blade = new THREE.BoxGeometry(r * 0.84, 0.025, r * 0.22);
      blade.translate(r * 0.42, 0, 0);
      this.place(g, blade, 'metalDark', { y: h * 0.72, ry: a, rx: 0.28, shadow: false });
    }
    // Kreuz-Schutzstreben oben
    this.box(g, r * 1.92, 0.025, 0.035, 'metalLight', { y: h * 0.92 });
    this.box(g, 0.035, 0.025, r * 1.92, 'metalLight', { y: h * 0.92 });
  }

  /** Industrielle Rohrleitung entlang einer 3D-Punktliste (Kühlleitungen, Dampfrohre). */
  coolantPipe(parent: THREE.Object3D, points: Array<[number, number, number]>, radius: number, matKey: BauMatKey = 'metalLight') {
    const curvePts = points.map(([x, y, z]) => new THREE.Vector3(x, y, z));
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.15);
    const geo = new THREE.TubeGeometry(curve, Math.max(12, points.length * 6), radius, 8, false);
    this.place(parent, geo, matKey, { baseDark: 0.86, topDark: 1.0 });
  }

  /** Satellitenschüssel & Funkmast (Epoche 8–9). */
  satDish(parent: THREE.Object3D, radius: number, x: number, y: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    this.cyl(g, 0.07, 0.11, 0.42, 8, 'metalDark', { y: 0 });
    const dishPts: THREE.Vector2[] = [];
    for (let i = 0; i <= 6; i++) {
      const t = i / 6;
      dishPts.push(new THREE.Vector2(t * radius, t * t * radius * 0.38));
    }
    const dish = new THREE.LatheGeometry(dishPts, 14);
    dish.rotateX(0.75);
    this.place(g, dish, 'metalLight', { y: 0.48, baseDark: 0.90 });
    this.cyl(g, 0.025, 0.025, radius * 0.85, 6, 'metalDark', { y: 0.48, rx: 0.75 });
  }

  // ── Requisiten / Props (wiederverwendbar über alle Werkstätten & Lager) ────

  /** Pyramiden-Holzstapel aus Stämmen mit Rinde und hellen Schnittenden. */
  logStack(
    parent: THREE.Object3D,
    rows: number,
    baseCount: number,
    radius: number,
    length: number,
    x: number,
    y: number,
    z: number,
    ry = 0,
    seed = 1,
  ) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    for (let r = 0; r < rows; r++) {
      const n = Math.max(1, baseCount - r);
      const cy = radius + r * (radius * 1.72);
      for (let i = 0; i < n; i++) {
        const cx = (i - (n - 1) * 0.5) * (radius * 2.04);
        const s = seed * 37 + r * 11 + i * 5;
        const jz = (hash01(s) - 0.5) * 0.18;
        this.log(g, radius * (0.94 + hash01(s + 1) * 0.12), length * (0.94 + hash01(s + 2) * 0.12), {
          x: cx,
          y: cy,
          z: jz,
          rx: Math.PI / 2,
          seg: 8,
          brighten: 0.90 + hash01(s + 3) * 0.18,
        });
      }
    }
  }

  /** Gespaltenes Brennholz-Scheitstapel. */
  firewoodStack(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, seed = 1) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    const cols = Math.max(3, Math.round(w / 0.17));
    const rows = Math.max(2, Math.round(h / 0.15));
    const r = (w / cols) * 0.48;
    for (let row = 0; row < rows; row++) {
      const cnt = Math.max(2, cols - Math.floor(row * 0.6));
      for (let c = 0; c < cnt; c++) {
        const s = seed * 53 + row * 17 + c * 7;
        const cx = (c - (cnt - 1) * 0.5) * r * 2.02;
        const cy = r + row * r * 1.65;
        this.log(g, r * (0.85 + hash01(s) * 0.25), d * (0.9 + hash01(s + 1) * 0.18), {
          x: cx,
          y: cy,
          z: (hash01(s + 2) - 0.5) * 0.08,
          rx: Math.PI / 2,
          seg: 5,
          barkMat: 'timber',
          cutMat: 'woodCut',
          brighten: 0.88 + hash01(s + 3) * 0.22,
        });
      }
    }
  }

  /** Hackklotz (Baumstumpf) mit steckender Axt. */
  choppingBlock(parent: THREE.Object3D, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    this.log(g, 0.42, 0.68, { y: 0.34, seg: 10, taper: 0.86, baseDark: 0.66 });
    // Axtkopf in der Oberseite
    this.box(g, 0.06, 0.24, 0.26, 'iron', { x: 0.04, y: 0.64, z: 0, rx: 0.22 });
    // Axtstiel schräg nach hinten-oben
    this.cyl(g, 0.032, 0.038, 0.88, 6, 'timber', { x: 0.04, y: 0.72, z: -0.02, rx: -0.92, uv: 0.6 });
  }

  /** Holzbock / Sägebock mit aufgelegtem entrindetem Stamm. */
  sawhorse(parent: THREE.Object3D, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    // Zwei X-Beinpaare
    for (const bx of [-0.62, 0.62]) {
      for (const tilt of [-0.42, 0.42]) {
        this.box(g, 0.10, 0.96, 0.10, 'timber', { x: bx, y: 0, z: 0, rx: tilt, uv: 0.8, baseDark: 0.74 });
      }
      // Querstrebe
      this.box(g, 0.08, 0.08, 0.56, 'timber', { x: bx, y: 0.32, z: 0, uv: 0.8 });
    }
    // Längs-Verbindungsbalken
    this.box(g, 1.48, 0.11, 0.10, 'timberDark', { y: 0.58, z: 0, uv: 1.0 });
    // Aufgelegter entrindeter Baumstamm
    this.log(g, 0.20, 2.25, { y: 0.94, rz: Math.PI / 2, barkMat: 'timber', cutMat: 'woodCut', seg: 9, brighten: 1.05 });
  }

  /** Rustikaler 3-Latten-Holzzaun. */
  timberFence(parent: THREE.Object3D, x1: number, z1: number, x2: number, z2: number, posts = 4) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const g = new THREE.Group();
    g.position.set((x1 + x2) * 0.5, 0, (z1 + z2) * 0.5);
    g.rotation.y = ry;
    parent.add(g);

    for (let i = 0; i < posts; i++) {
      const pz = -len * 0.5 + (i / Math.max(1, posts - 1)) * len;
      this.cyl(g, 0.065, 0.078, 1.05, 6, 'bark', { z: pz, y: 0, baseDark: 0.72 });
    }
    for (const ryH of [0.28, 0.58, 0.88]) {
      this.box(g, 0.06, 0.08, len, 'timber', { x: 0.05, y: ryH, uv: 1.2, baseDark: 0.84 });
    }
  }

  /** Holzkiste mit Lattenrahmen. */
  crate(parent: THREE.Object3D, size: number, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    this.box(g, size, size * 0.86, size, 'timber', { y: 0, uv: 0.9, baseDark: 0.76 });
    const rim = size * 0.09;
    this.box(g, size + 0.04, rim, size + 0.04, 'timberDark', { y: size * 0.86 - rim });
    this.box(g, size + 0.04, rim, size + 0.04, 'timberDark', { y: 0 });
  }

  /** Geflochtener Korb. */
  basket(parent: THREE.Object3D, r: number, h: number, x: number, z: number) {
    this.cyl(parent, r, r * 0.72, h, 10, 'wicker', { x, y: 0, z, uv: 0.7, baseDark: 0.76 });
    const rim = new THREE.TorusGeometry(r, 0.035, 6, 12);
    rim.rotateX(Math.PI / 2);
    this.place(parent, rim, 'wicker', { x, y: h, z });
  }

  /** Holzfass mit Eisenreifen (Löschwasser-Tonne oder Vorratsfass). */
  barrel(parent: THREE.Object3D, r: number, h: number, x: number, z: number, withWater = false) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    parent.add(g);

    this.cyl(g, r * 0.92, r * 0.88, h, 10, 'timber', { y: 0, uv: 0.7, baseDark: 0.74 });
    for (const fy of [h * 0.22, h * 0.78]) {
      const hoop = new THREE.TorusGeometry(r * 0.94, 0.025, 5, 12);
      hoop.rotateX(Math.PI / 2);
      this.place(g, hoop, 'iron', { y: fy });
    }
    if (withWater) {
      const disc = new THREE.CircleGeometry(r * 0.84, 10);
      disc.rotateX(-Math.PI / 2);
      this.place(g, disc, 'water', { y: h - 0.04, shadow: false });
    }
  }

  /** Schwerer Schmiede-Amboss auf massivem Eichenstumpf mit Schmiedehammer. */
  anvilOnStump(parent: THREE.Object3D, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    // Eichenstumpf
    this.log(g, 0.34, 0.56, { y: 0.28, seg: 10, taper: 0.90, baseDark: 0.68 });
    // Amboss-Fuß, Taille (dunkles Gusseisen), polierte Schmiedebahn & Horn (geschmiedeter Stahl)
    this.taperedBox(g, 0.46, 0.30, 0.34, 0.22, 0.11, 'iron', { y: 0.56, uv: 0.45, baseDark: 0.84 });
    this.box(g, 0.26, 0.15, 0.18, 'iron', { y: 0.67, uv: 0.45, baseDark: 0.86 });
    this.box(g, 0.56, 0.14, 0.22, 'forgedSteel', { y: 0.82, uv: 0.45, baseDark: 0.92, brighten: 1.08 });
    const horn = new THREE.ConeGeometry(0.095, 0.34, 7);
    horn.rotateZ(-Math.PI / 2);
    applyTriplanarUV(horn, 0.45);
    this.place(g, horn, 'forgedSteel', { x: 0.42, y: 0.89, baseDark: 0.92, brighten: 1.08 });
    // Kleiner Schmiedehammer auf der Ambossbahn
    this.box(g, 0.075, 0.065, 0.15, 'iron', { x: -0.10, y: 0.96, z: 0.02, ry: 0.45, uv: 0.3 });
    this.cyl(g, 0.018, 0.022, 0.34, 6, 'timber', { x: -0.02, y: 0.98, z: -0.02, rx: Math.PI / 2, rz: -0.45, uv: 0.5 });
  }

  /** Plastischer Kohle-/Holzkohlehaufen aus facettierten Brocken mit Textur & Rauheit (keine schwarze Scheibe). */
  coalPile(parent: THREE.Object3D, r: number, h: number, x: number, z: number) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    parent.add(g);

    // Unregelmäßiger Kern-Hügel mit rauer Facetten-Oberfläche
    const base = new THREE.DodecahedronGeometry(r * 0.78, 1).toNonIndexed();
    const bPos = base.getAttribute('position');
    for (let i = 0; i < bPos.count; i++) {
      const vx = bPos.getX(i);
      const vy = bPos.getY(i);
      const vz = bPos.getZ(i);
      const scaleY = vy >= 0 ? h / (r * 0.82) : 0.06;
      const ny = Math.max(0, vy * scaleY);
      bPos.setXYZ(i, vx * 1.05, ny, vz * 1.02);
    }
    base.computeVertexNormals();
    applyTriplanarUV(base, 0.45);
    this.place(g, base, 'coal', { baseDark: 0.78, topDark: 1.05 });

    // 26 kantige, facettierte Kohlebrocken auf dem Haufen & 6 lose Brocken am Rand
    for (let i = 0; i < 32; i++) {
      const s = 41 + i * 19;
      const isLoose = i >= 26;
      const a = hash01(s) * Math.PI * 2;
      const rr = isLoose
        ? r * (0.86 + hash01(s + 1) * 0.34)
        : r * Math.sqrt(hash01(s + 1)) * 0.84;
      const moundY = isLoose ? 0 : Math.max(0.02, h * (1 - (rr / (r * 0.96)) ** 1.45));
      const cr = (isLoose ? 0.065 : 0.085) + hash01(s + 2) * 0.075;
      const lump = new THREE.DodecahedronGeometry(cr, 0).toNonIndexed();
      lump.scale(
        0.75 + hash01(s + 3) * 0.65,
        0.65 + hash01(s + 4) * 0.55,
        0.75 + hash01(s + 5) * 0.65,
      );
      lump.computeVertexNormals();
      applyTriplanarUV(lump, 0.32);
      this.place(g, lump, 'coal', {
        x: Math.cos(a) * rr,
        y: moundY + cr * 0.38,
        z: Math.sin(a) * rr,
        rx: hash01(s + 6) * Math.PI,
        ry: hash01(s + 7) * Math.PI,
        rz: hash01(s + 8) * Math.PI,
        baseDark: 0.82,
        brighten: 0.84 + hash01(s + 9) * 0.32,
        shadow: !isLoose,
      });
    }
  }

  /** Offenes Holzgestell mit gestapelten geschmiedeten Eisenbarren (trapezförmig, Metall-Material). */
  ingotRack(parent: THREE.Object3D, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    // 4 Holzbeine + Querverbindungen + 2 Längsholme mit sichtbarer Lücke (kein geschlossener Kasten)
    for (const sx of [-0.42, 0.42]) {
      for (const sz of [-0.20, 0.20]) {
        this.box(g, 0.08, 0.30, 0.08, 'timberDark', { x: sx, y: 0, z: sz, uv: 0.6, baseDark: 0.72 });
      }
      this.box(g, 0.07, 0.07, 0.48, 'timberDark', { x: sx, y: 0.20, uv: 0.6 });
    }
    for (const sz of [-0.14, 0.14]) {
      this.box(g, 1.04, 0.055, 0.09, 'timber', { y: 0.25, z: sz, uv: 0.7 });
    }
    // Untere Lage: 4 trapezförmige gegossene Eisenbarren
    for (let i = 0; i < 4; i++) {
      const matKey: BauMatKey = i % 2 === 0 ? 'forgedSteel' : 'iron';
      this.taperedBox(g, 0.16, 0.50, 0.11, 0.44, 0.085, matKey, {
        x: -0.30 + i * 0.20,
        y: 0.305,
        ry: (hash01(i * 17 + 3) - 0.5) * 0.08,
        uv: 0.42,
        baseDark: 0.88,
        brighten: 0.96 + hash01(i * 13 + 5) * 0.16,
      });
    }
    // Obere Lage: 3 gestapelte hellere Stahl-/Eisenbarren
    for (let i = 0; i < 3; i++) {
      this.taperedBox(g, 0.15, 0.48, 0.10, 0.42, 0.08, 'forgedSteel', {
        x: -0.20 + i * 0.20,
        y: 0.39,
        ry: (hash01(i * 23 + 9) - 0.5) * 0.10,
        uv: 0.42,
        baseDark: 0.90,
        brighten: 0.98 + hash01(i * 19 + 2) * 0.14,
      });
    }
  }

  /** Schleifstein auf Holzgestell. */
  grindstone(parent: THREE.Object3D, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry;
    parent.add(g);

    for (const sx of [-0.22, 0.22]) {
      this.box(g, 0.07, 0.58, 0.07, 'timberDark', { x: sx, y: 0, z: -0.18, rx: 0.18 });
      this.box(g, 0.07, 0.58, 0.07, 'timberDark', { x: sx, y: 0, z: 0.18, rx: -0.18 });
    }
    const wheel = new THREE.CylinderGeometry(0.28, 0.28, 0.14, 14);
    wheel.rotateZ(Math.PI / 2);
    this.place(g, wheel, 'limestone', { y: 0.56, baseDark: 0.85 });
  }

  /** Wagenrad an einer Wand lehnend. */
  cartWheel(parent: THREE.Object3D, r: number, x: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, r, z);
    g.rotation.set(0.18, ry, 0);
    parent.add(g);

    const rim = new THREE.TorusGeometry(r, 0.045, 6, 16);
    this.place(g, rim, 'timberDark', {});
    this.cyl(g, 0.08, 0.08, 0.14, 8, 'iron', { rx: Math.PI / 2, z: -0.07 });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const sp = new THREE.BoxGeometry(0.04, r * 1.88, 0.04);
      this.place(g, sp, 'timber', { rz: a });
    }
  }

  // ── Historische Baukasten-Teile (Phase 6.6: Hauptgebäude E1–6, Rathaus, Palast) ──

  /**
   * Parametrisches Langhaus / Herrenhaus (Urzeit, Jungsteinzeit, Bronzezeit):
   * Blockbau-, Flechtwerk- oder Fachwerkwände auf optionalem Steinsockel, steiles Satteldach mit Überstand
   * und Windlatten, vorgezogene Giebel-Vorhalle (Fellvorhang oder Holztor mit Bronzebeschlägen),
   * Nebeneingänge nach Ost/West/Nord und optionale Fenster mit Läden.
   */
  longhouse(
    parent: THREE.Object3D,
    opts: {
      w: number; // Breite entlang X (Firstrichtung)
      d: number; // Tiefe entlang Z
      wallH: number;
      roofH: number;
      x?: number;
      y?: number;
      z?: number;
      ry?: number;
      plinthH?: number;
      plinthMat?: BauMatKey;
      wallMat?: BauMatKey;
      postMat?: BauMatKey;
      roofMat?: BauMatKey;
      gableFillMat?: BauMatKey;
      thatchEdge?: boolean;
      furPatches?: boolean;
      porch?: {
        w: number;
        d: number;
        h: number;
        furCurtain?: boolean;
        antlers?: boolean;
        doorMat?: BauMatKey;
        bronzeStuds?: boolean;
        columns?: number;
      };
      sideDoors?: boolean;
      windows?: boolean;
      bronzeFinials?: boolean;
      windBattens?: number;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const plinthH = opts.plinthH ?? 0.36;
    const plinthMat = opts.plinthMat ?? 'fieldstone';
    const wallMat = opts.wallMat ?? 'bark';
    const postMat = opts.postMat ?? 'bark';
    const roofMat = opts.roofMat ?? 'shakes';
    const uv = opts.uv ?? 1.45;
    const halfW = opts.w * 0.5;
    const halfD = opts.d * 0.5;

    // 1. Sockel & Hauptwände
    if (plinthH > 0.02) {
      this.box(g, opts.w + 0.24, plinthH + 0.08, opts.d + 0.24, plinthMat, { y: -0.08, uv: 1.35, baseDark: 0.66 });
    }
    this.box(g, opts.w, opts.wallH, opts.d, wallMat, { y: plinthH, uv, baseDark: 0.78, topDark: 0.96 });

    // 2. Außenpfosten & horizontaler Rahmen (Stamm- oder Fachwerk-Gliederung)
    const postCountX = Math.max(3, Math.round(opts.w / 1.45) + 1);
    for (let i = 0; i < postCountX; i++) {
      const px = -halfW + (i / (postCountX - 1)) * opts.w;
      for (const sz of [-1, 1] as const) {
        this.cyl(g, 0.125, 0.145, opts.wallH + 0.10, 7, postMat, {
          x: px,
          y: plinthH,
          z: sz * (halfD + 0.02),
          baseDark: 0.72,
        });
      }
    }
    // Traufbalken & Giebel-Riegel
    for (const sz of [-1, 1] as const) {
      this.box(g, opts.w + 0.26, 0.14, 0.16, postMat, { y: plinthH + opts.wallH - 0.12, z: sz * (halfD + 0.04), uv: 1.2 });
    }
    for (const sx of [-1, 1] as const) {
      this.box(g, 0.16, 0.14, opts.d + 0.22, postMat, { x: sx * (halfW + 0.04), y: plinthH + opts.wallH - 0.12, uv: 1.2 });
      // Giebel-Fachwerkstreben an Ost- & Westgiebel
      const gableBaseY = plinthH + opts.wallH;
      this.box(g, 0.12, opts.roofH * 0.92, 0.12, postMat, { x: sx * (halfW + 0.02), y: gableBaseY, uv: 1.0 });
      for (const sz of [-1, 1] as const) {
        this.box(g, 0.10, opts.roofH * 0.62, 0.10, postMat, {
          x: sx * (halfW + 0.02),
          y: gableBaseY,
          z: sz * (halfD * 0.45),
          rx: -sz * 0.42,
          uv: 1.0,
        });
      }
    }

    // 3. Steiles Satteldach (First entlang X) mit Windlatten & optionalen Fell-Flicken (Urzeit)
    const eavesY = plinthH + opts.wallH;
    this.gableRoof(g, {
      w: opts.d,
      d: opts.w,
      h: opts.roofH,
      y: eavesY,
      ry: Math.PI / 2,
      roofMat,
      trimMat: postMat,
      ridgeMat: postMat,
      gableFillMat: opts.gableFillMat ?? wallMat,
      overhangX: 0.46,
      overhangZ: 0.48,
      thickness: 0.18,
      rafters: Math.max(6, Math.round(opts.w * 1.4)),
      windBattens: opts.windBattens ?? 4,
      thatchEdge: opts.thatchEdge,
      uv: 1.45,
    });

    // Optionale Tierfell-Flicken auf dem Urzeit-Dach (organisch geschichtet, warmes gegerbtes Lederbraun)
    if (opts.furPatches) {
      const slopeAng = Math.atan2(opts.roofH, halfD);
      const patchCoords: Array<[number, number, number, number, number]> = [
        [-opts.w * 0.25, 1, 0.96, 0.84, 0.16],
        [opts.w * 0.24, 1, 1.05, 0.88, -0.14],
        [0.10, -1, 1.15, 0.92, 0.12],
      ];
      for (const [px, side, pw, pd, rotY] of patchCoords) {
        const py = eavesY + opts.roofH * 0.54;
        const pz = side * (halfD * 0.50);
        this.box(g, pw, 0.045, pd, 'fur', {
          x: px,
          y: py,
          z: pz,
          rx: side * slopeAng,
          ry: rotY,
          uv: 1.0,
          baseDark: 0.92,
          topDark: 1.08,
          tint: 0xdcb486,
        });
      }
    }

    // Dekorative Firsthörner / Bronzeverzierungen (Bronzezeit)
    if (opts.bronzeFinials) {
      for (const sx of [-1, 1] as const) {
        const fx = sx * (halfW + 0.42);
        const fy = eavesY + opts.roofH + 0.08;
        this.cyl(g, 0.06, 0.09, 0.52, 6, 'timberDark', { x: fx, y: fy, rx: 0.35, rz: -sx * 0.25 });
        this.cyl(g, 0.06, 0.09, 0.52, 6, 'timberDark', { x: fx, y: fy, rx: -0.35, rz: -sx * 0.25 });
        this.cyl(g, 0.09, 0.09, 0.14, 8, 'bronze', { x: fx, y: fy + 0.46, rz: Math.PI / 2 });
      }
      // Bronze-Firstscheiben
      for (let i = -2; i <= 2; i++) {
        this.cyl(g, 0.10, 0.12, 0.16, 8, 'bronze', { x: i * (opts.w * 0.19), y: eavesY + opts.roofH + 0.12 });
      }
    }

    // 4. Vorgezogener Haupt-Eingang (+Z)
    if (opts.porch) {
      const p = opts.porch;
      const pZ = halfD;
      const porchRoofH = p.h * 0.52;

      // Vorhallen-Pfosten / Holzsäulen
      const cols = p.columns ?? 2;
      const colXs = cols >= 4
        ? [-p.w * 0.46, -p.w * 0.20, p.w * 0.20, p.w * 0.46]
        : [-p.w * 0.44, p.w * 0.44];
      for (const cx of colXs) {
        if (cols >= 4) {
          this.box(g, 0.36, 0.24, 0.36, plinthMat, { x: cx, y: plinthH, z: pZ + p.d - 0.14, uv: 1.0 });
          this.cyl(g, 0.125, 0.145, p.h - 0.24, 9, postMat, { x: cx, y: plinthH + 0.24, z: pZ + p.d - 0.14, baseDark: 0.78 });
          this.box(g, 0.34, 0.14, 0.34, postMat, { x: cx, y: plinthH + p.h - 0.10, z: pZ + p.d - 0.14, uv: 1.0 });
        } else {
          this.cyl(g, 0.13, 0.155, p.h, 7, postMat, { x: cx, y: plinthH, z: pZ + p.d - 0.12, baseDark: 0.72 });
        }
      }
      // Vorhallen-Sturz & kleines Giebeldach (First entlang Z)
      this.box(g, p.w + 0.24, 0.18, 0.22, postMat, { y: plinthH + p.h - 0.10, z: pZ + p.d - 0.12, uv: 1.2 });
      this.gableRoof(g, {
        w: p.w,
        d: p.d + 0.35,
        h: porchRoofH,
        y: plinthH + p.h,
        z: pZ + p.d * 0.5 - 0.12,
        roofMat,
        trimMat: postMat,
        ridgeMat: postMat,
        gableFillMat: p.columns && p.columns >= 4 ? 'timber' : wallMat,
        overhangX: 0.26,
        overhangZ: 0.24,
        thickness: 0.13,
        rafters: 4,
        windBattens: 0,
        thatchEdge: opts.thatchEdge,
        uv: 1.3,
      });

      // Warm leuchtender Eingang / Tür in der Hauptwand
      const doorW = Math.min(p.w * 0.62, 1.55);
      const doorH = Math.min(p.h * 0.86, opts.wallH * 0.90);
      this.box(g, doorW + 0.24, doorH + 0.14, 0.24, postMat, { y: plinthH, z: halfD + 0.04, uv: 1.0 });

      if (p.furCurtain) {
        // Warmer Innenraum-Schein (nachts hell) + geteilter schwerer Fellvorhang links/rechts
        this.box(g, doorW * 0.84, doorH * 0.90, 0.14, 'glassWarm', { y: plinthH + 0.04, z: halfD + 0.09, shadow: false });
        for (const sx of [-1, 1] as const) {
          this.box(g, doorW * 0.34, doorH * 0.94, 0.09, 'fur', {
            x: sx * (doorW * 0.30),
            y: plinthH + 0.02,
            z: halfD + 0.19,
            rz: -sx * 0.14,
            uv: 0.9,
            baseDark: 0.74,
          });
        }
        // Optionaler Geweih-Schmuck über dem Eingang
        if (p.antlers) {
          const ay = plinthH + doorH + 0.26;
          this.box(g, 0.26, 0.24, 0.16, 'limestoneTrim', { y: ay - 0.06, z: pZ + p.d + 0.05 });
          for (const sx of [-1, 1] as const) {
            this.cyl(g, 0.032, 0.052, 0.72, 6, 'woodCut', {
              x: sx * 0.36,
              y: ay + 0.14,
              z: pZ + p.d + 0.08,
              rz: -sx * 0.98,
            });
            this.cyl(g, 0.022, 0.034, 0.36, 5, 'woodCut', {
              x: sx * 0.56,
              y: ay + 0.36,
              z: pZ + p.d + 0.10,
              rz: -sx * 0.42,
            });
          }
        }
      } else {
        // Schweres zweiflügeliges Eichentor + optionale Bronzebeschläge
        const dMat = p.doorMat ?? 'timberDark';
        this.box(g, doorW, doorH, 0.18, dMat, { y: plinthH, z: halfD + 0.09, uv: 1.0, baseDark: 0.76 });
        // Feiner warmer Lichtspalt über der Türschwelle bei Nacht
        this.box(g, doorW * 0.82, 0.16, 0.10, 'glassWarm', { y: plinthH + doorH - 0.20, z: halfD + 0.14, shadow: false });
        if (p.bronzeStuds) {
          // Horizontale Bronzebänder + runde Schildbuckel & Nieten
          for (const fy of [0.22, 0.52, 0.78]) {
            this.box(g, doorW * 0.92, 0.08, 0.05, 'bronze', { y: plinthH + doorH * fy, z: halfD + 0.19 });
          }
          for (const sx of [-1, 1] as const) {
            const boss = new THREE.CylinderGeometry(0.14, 0.16, 0.06, 10);
            boss.rotateX(Math.PI / 2);
            this.place(g, boss, 'bronze', { x: sx * doorW * 0.24, y: plinthH + doorH * 0.54, z: halfD + 0.21 });
          }
        }
      }
    }

    // 5. Nebeneingänge nach Ost (+X), West (-X) und Nord (-Z) für 4-Straßen-Anschluss
    if (opts.sideDoors) {
      const sdW = Math.min(1.05, opts.d * 0.28);
      const sdH = Math.min(1.62, opts.wallH * 0.78);
      for (const sx of [-1, 1] as const) {
        this.box(g, 0.18, sdH + 0.12, sdW + 0.22, postMat, { x: sx * (halfW + 0.04), y: plinthH, uv: 1.0 });
        this.box(g, 0.14, sdH, sdW, 'timberDark', { x: sx * (halfW + 0.08), y: plinthH, uv: 1.0, baseDark: 0.74 });
        this.box(g, 0.10, 0.14, sdW * 0.74, 'glassWarm', { x: sx * (halfW + 0.11), y: plinthH + sdH - 0.22, shadow: false });
      }
      // Nord-Nebeneingang (-Z)
      this.box(g, sdW + 0.22, sdH + 0.12, 0.18, postMat, { y: plinthH, z: -(halfD + 0.04), uv: 1.0 });
      this.box(g, sdW, sdH, 0.14, 'timberDark', { y: plinthH, z: -(halfD + 0.08), uv: 1.0, baseDark: 0.74 });
    }

    // 6. Fenster mit Holzläden (leuchten nachts warm!)
    if (opts.windows) {
      const winY = plinthH + opts.wallH * 0.36;
      const winOffX = opts.w * 0.33;
      for (const sx of [-1, 1] as const) {
        this.mullionedWindow(g, { w: 0.62, h: 0.68, x: sx * winOffX, y: winY, z: halfD, shutters: true });
        this.mullionedWindow(g, { w: 0.62, h: 0.68, x: sx * winOffX, y: winY, z: -halfD, ry: Math.PI, shutters: true });
      }
    }

    return g;
  }

  /** Geschnitzter Urzeit-/Jungsteinzeit-Totempfahl mit stilisierten Gesichtern und ausgebreiteten Flügeln. */
  totemPole(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; h?: number; ry?: number; wings?: boolean },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const h = opts.h ?? 2.35;
    const r = h * 0.105;

    // Basis-Stamm mit Schnitzringen (heller, damit die geschnitzten Gesichter im Hof klar lesbar bleiben)
    this.cyl(g, r * 0.92, r * 1.08, h, 9, 'timber', { y: 0, uv: 0.9, baseDark: 0.78, topDark: 1.04, brighten: 1.08 });
    for (const frac of [0.24, 0.56, 0.86]) {
      const ring = new THREE.TorusGeometry(r * 1.02, r * 0.16, 5, 10);
      ring.rotateX(Math.PI / 2);
      this.place(g, ring, 'timberDark', { y: h * frac });
    }
    // Geschnitzte Brauen, Augen & Schnabel/Nase an den 2 oberen Abschnitten
    for (const frac of [0.42, 0.74]) {
      const fy = h * frac;
      this.box(g, r * 1.45, r * 0.24, r * 0.55, 'timberDark', { y: fy + r * 0.35, z: r * 0.72 });
      this.box(g, r * 0.36, r * 0.65, r * 0.55, 'woodCut', { y: fy - r * 0.10, z: r * 0.78, brighten: 1.06 });
      for (const sx of [-1, 1] as const) {
        this.box(g, r * 0.32, r * 0.26, r * 0.30, 'woodCut', { x: sx * r * 0.42, y: fy + r * 0.08, z: r * 0.84, brighten: 1.06 });
      }
    }
    // Geschnitzte ausgebreitete Holzflügel
    if (opts.wings !== false) {
      const wy = h * 0.66;
      for (const sx of [-1, 1] as const) {
        this.box(g, r * 2.55, r * 0.72, r * 0.28, 'timber', {
          x: sx * (r * 1.95),
          y: wy,
          rz: sx * 0.22,
          uv: 0.8,
          baseDark: 0.88,
          brighten: 1.06,
        });
        this.box(g, r * 1.80, r * 0.46, r * 0.22, 'woodCut', {
          x: sx * (r * 2.05),
          y: wy - r * 0.42,
          rz: sx * 0.16,
          uv: 0.8,
          baseDark: 0.84,
        });
      }
    }
    return g;
  }

  /** Steinring-Feuerstelle mit gekreuzten Holzscheiten und Glutbett (kombiniert mit `addFlickeringFire` oder `addCampfireFlames`). */
  firePit(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      radius?: number;
      raised?: boolean;
      /** Optionale Skalierung des Glutkerns (Standard 1.0 = unveränderter Look für fertige Gebäude). */
      emberScale?: number;
      /** Optionale Aufhellung der Feldsteine (Standard 1.0). */
      stoneBright?: number;
      /** Optionales breiteres Aschebett, leicht hellerer Steinring & kräftigere Scheite (Standard false). */
      natural?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const r = opts.radius ?? 0.88;
    const baseY = opts.raised ? 0.16 : 0;
    const nat = opts.natural === true;
    const embSc = opts.emberScale ?? 1.0;
    const stB = opts.stoneBright ?? 1.0;
    if (opts.raised) {
      this.cyl(g, r * 1.05, r * 1.12, 0.18, 12, 'fieldstone', { y: 0, uv: 1.0, baseDark: 0.74 });
    }
    // Dunkles Asche- & Glutbett (Standardwerte exakt unverändert für Hauptgebäude)
    if (nat) {
      this.cyl(g, r * 0.82, r * 0.88, 0.08, 10, 'coal', { y: baseY, baseDark: 0.52, topDark: 0.74 });
      if (embSc > 0.05) {
        this.cyl(g, r * 0.46 * embSc, r * 0.52 * embSc, 0.11, 8, 'forgeGlow', { y: baseY + 0.03, shadow: false });
      }
    } else {
      this.cyl(g, r * 0.76, r * 0.82, 0.09, 10, 'coal', { y: baseY, baseDark: 0.55 });
      if (embSc > 0.05) {
        this.cyl(g, r * 0.46 * embSc, r * 0.52 * embSc, 0.12, 8, 'forgeGlow', { y: baseY + 0.04, shadow: false });
      }
    }

    // 11 unregelmäßige Feldsteine als Steinring
    const stones = 11;
    for (let i = 0; i < stones; i++) {
      const a = (i / stones) * Math.PI * 2;
      const s = 17 + i * 29;
      const sr = 0.17 + hash01(s) * 0.08;
      const rock = new THREE.DodecahedronGeometry(sr, 0);
      rock.scale(1.15, 0.68 + hash01(s + 1) * 0.26, 0.95);
      applyTriplanarUV(rock, 0.65);
      this.place(g, rock, 'fieldstone', {
        x: Math.cos(a) * r,
        y: baseY + sr * 0.48,
        z: Math.sin(a) * r,
        ry: hash01(s + 2) * Math.PI,
        baseDark: nat ? 0.76 : 0.72,
        brighten: (0.88 + hash01(s + 3) * 0.24) * stB,
      });
    }
    // 5 gekreuzte verkohlte Holzscheite
    const logR = nat ? 0.068 : 0.065;
    const logLen = nat ? r * 1.08 : r * 1.05;
    const logOff = nat ? 0.20 : 0.18;
    const logY = nat ? 0.17 : 0.15;
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.2;
      this.log(g, logR, logLen, {
        x: Math.cos(a) * r * logOff,
        y: baseY + logY,
        z: Math.sin(a) * r * logOff,
        ry: a,
        rz: Math.PI / 2 - 0.34,
        seg: 6,
      });
    }
    return g;
  }

  /** Antike/mittelalterliche Feuerschale (Dreibein-Bronze oder Steinsockel; kombiniert mit `addFlickeringFire`). */
  brazier(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      scale?: number;
      style?: 'tripod' | 'pedestal';
      mat?: BauMatKey;
      tint?: number;
      ember?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const sc = opts.scale ?? 1.0;
    const style = opts.style ?? 'tripod';
    const bMat = opts.mat ?? 'bronze';
    const tint = opts.tint;
    const withEmber = opts.ember !== false;

    if (style === 'pedestal') {
      this.box(g, 0.62 * sc, 0.18 * sc, 0.62 * sc, 'limestoneTrim', { y: 0, uv: 1.0, baseDark: 0.76 });
      this.box(g, 0.48 * sc, 0.34 * sc, 0.48 * sc, 'ashlar', { y: 0.18 * sc, uv: 1.0, baseDark: 0.84 });
      this.cyl(g, 0.36 * sc, 0.20 * sc, 0.24 * sc, 10, bMat, { y: 0.50 * sc, tint });
      if (withEmber) this.cyl(g, 0.30 * sc, 0.26 * sc, 0.06 * sc, 8, 'forgeGlow', { y: 0.69 * sc, shadow: false });
    } else {
      // 3 geschwungene Bronze-Dreibein-Beine + Mittelring + ausladende Schale
      const legH = 0.72 * sc;
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        this.cyl(g, 0.032 * sc, 0.042 * sc, legH, 6, bMat, {
          x: Math.cos(a) * 0.26 * sc,
          y: 0,
          z: Math.sin(a) * 0.26 * sc,
          rx: Math.sin(a) * 0.16,
          rz: -Math.cos(a) * 0.16,
          tint,
        });
      }
      const brace = new THREE.TorusGeometry(0.24 * sc, 0.025 * sc, 5, 12);
      brace.rotateX(Math.PI / 2);
      this.place(g, brace, bMat, { y: 0.34 * sc, tint });
      this.cyl(g, 0.42 * sc, 0.19 * sc, 0.26 * sc, 12, bMat, { y: 0.62 * sc, baseDark: 0.78, tint });
      const rim = new THREE.TorusGeometry(0.41 * sc, 0.038 * sc, 6, 14);
      rim.rotateX(Math.PI / 2);
      this.place(g, rim, bMat, { y: 0.87 * sc, tint });
      if (withEmber) this.cyl(g, 0.33 * sc, 0.24 * sc, 0.07 * sc, 10, 'forgeGlow', { y: 0.82 * sc, shadow: false });
    }
    return g;
  }

  /** Jungsteinzeit-Vorratsgrube mit Stein-/Flechtrand, optionalem kegelförmigem Deckel & Tonkrügen. */
  storagePit(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; radius?: number; covered?: boolean; jars?: boolean },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const r = opts.radius ?? 0.56;
    // Steinrand & dunkle Grubenöffnung
    this.cyl(g, r * 1.05, r * 1.12, 0.14, 10, 'fieldstone', { y: 0, uv: 0.8, baseDark: 0.72 });
    this.cyl(g, r * 0.84, r * 0.84, 0.15, 10, 'coal', { y: 0.01, baseDark: 0.35, shadow: false });
    if (opts.covered !== false) {
      // Konischer geflochtener Deckel
      this.cyl(g, r * 0.12, r * 0.96, 0.28, 12, 'wicker', { y: 0.14, uv: 0.8, baseDark: 0.80 });
      this.cyl(g, 0.07, 0.08, 0.09, 6, 'timberDark', { y: 0.41 });
    }
    if (opts.jars) {
      // Zwei Tonkrüge neben der Vorratsgrube
      this.cyl(g, 0.13, 0.19, 0.36, 9, 'terracotta', { x: r + 0.26, y: 0, z: 0.14, uv: 0.6, baseDark: 0.78 });
      this.cyl(g, 0.10, 0.15, 0.26, 8, 'terracotta', { x: r + 0.52, y: 0, z: -0.06, uv: 0.6, baseDark: 0.76 });
    }
    return g;
  }

  /** Rustikaler geflochtener Hofzaun (Jungsteinzeit) zwischen (x1,z1) und (x2,z2). */
  wickerFence(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    opts: { h?: number; y?: number } = {},
  ): THREE.Group {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const h = opts.h ?? 0.92;
    const g = new THREE.Group();
    g.position.set((x1 + x2) * 0.5, opts.y ?? 0, (z1 + z2) * 0.5);
    g.rotation.y = ry;
    parent.add(g);

    // Geflochtene Wandfläche + senkrechte Holzpflöcke
    this.box(g, 0.11, h * 0.88, len, 'wicker', { y: 0.02, uv: 0.9, baseDark: 0.72, topDark: 0.96 });
    const posts = Math.max(2, Math.round(len / 0.85) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = -len * 0.5 + (i / (posts - 1)) * len;
      this.cyl(g, 0.052, 0.065, h + 0.14, 6, 'bark', { z: pz, y: 0, baseDark: 0.70 });
    }
    return g;
  }

  /** Zugespitzte Holz-Palisade (Bronzezeit / Verteidigung) mit Querbalken und optionalem innerem Laufgang. */
  palisadeSegment(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    opts: { h?: number; y?: number; walkway?: boolean; innerSign?: 1 | -1 } = {},
  ): THREE.Group {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const h = opts.h ?? 1.85;
    const g = new THREE.Group();
    g.position.set((x1 + x2) * 0.5, opts.y ?? 0, (z1 + z2) * 0.5);
    g.rotation.y = ry;
    parent.add(g);

    // Dichte zugespitzte Palisaden-Stämme (warmes verwittertes Holz, nicht zu dunkel)
    const step = 0.26;
    const count = Math.max(2, Math.round(len / step));
    const actualStep = len / count;
    for (let i = 0; i <= count; i++) {
      const pz = -len * 0.5 + i * actualStep;
      const s = Math.round((x1 + z1 + i * 7) * 19);
      const ph = h * (0.94 + hash01(s) * 0.12);
      this.cyl(g, 0.095, 0.115, ph - 0.24, 6, 'timber', { z: pz, y: 0, baseDark: 0.76, topDark: 0.98 });
      this.cyl(g, 0.012, 0.095, 0.26, 6, 'woodCut', { z: pz, y: ph - 0.24, baseDark: 0.88 });
    }
    // Zwei horizontale Verbindungsriegel
    const inS = opts.innerSign ?? 1;
    for (const ryH of [h * 0.28, h * 0.68]) {
      this.box(g, 0.10, 0.11, len, 'timberDark', { x: inS * 0.12, y: ryH, uv: 1.2 });
    }
    // Optionaler innerer Holz-Laufgang auf Stützen
    if (opts.walkway) {
      const wy = h * 0.50;
      this.box(g, 0.58, 0.10, len - 0.12, 'timber', { x: inS * 0.42, y: wy, uv: 1.2, baseDark: 0.84 });
      const props = Math.max(2, Math.round(len / 1.8) + 1);
      for (let i = 0; i < props; i++) {
        const pz = -len * 0.44 + (i / Math.max(1, props - 1)) * (len * 0.88);
        this.box(g, 0.11, wy, 0.11, 'timberDark', { x: inS * 0.64, y: 0, z: pz, uv: 0.9 });
      }
    }
    return g;
  }

  /** Zweistöckiges Holz-Palisaden-Torhaus (Bronzezeit) mit geöffneten bronzebeschlagenen Torflügeln & Wehrgang. */
  palisadeGatehouse(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; ry?: number; w?: number; d?: number; h?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 3.1;
    const d = opts.d ?? 1.55;
    const passH = opts.h ?? 2.05;
    const upperH = 1.25;
    const halfW = w * 0.5;
    const halfD = d * 0.5;

    // Steinsockel & 4 massive Eckpfosten (warmes Eichenholz wie in der Vorlage)
    for (const sx of [-1, 1] as const) {
      this.box(g, 0.68, 0.42, d + 0.16, 'fieldstone', { x: sx * (halfW - 0.24), y: 0, uv: 1.0, baseDark: 0.76 });
      for (const sz of [-1, 1] as const) {
        this.box(g, 0.20, passH + upperH, 0.20, 'timber', {
          x: sx * (halfW - 0.24),
          y: 0.40,
          z: sz * (halfD - 0.14),
          uv: 1.0,
          baseDark: 0.82,
        });
      }
      // Seitliche Torwände im Erdgeschoss
      this.box(g, 0.46, passH - 0.40, d - 0.16, 'timber', { x: sx * (halfW - 0.24), y: 0.40, uv: 1.1, baseDark: 0.84, topDark: 1.0 });
    }
    // Obergeschoss-Wehrgang (leicht vorkragend mit Brüstung & Ausguck-Öffnungen)
    this.box(g, w + 0.34, 0.18, d + 0.28, 'timberDark', { y: passH, uv: 1.2 });
    this.box(g, w + 0.24, upperH * 0.56, d + 0.18, 'timber', { y: passH + 0.18, uv: 1.2, baseDark: 0.86, topDark: 1.0 });
    for (const sx of [-1, 0, 1]) {
      for (const sz of [-1, 1] as const) {
        this.box(g, 0.14, upperH * 0.56, 0.14, 'timberDark', {
          x: sx * (halfW - 0.18),
          y: passH + 0.18 + upperH * 0.52,
          z: sz * (halfD + 0.02),
          uv: 0.9,
        });
      }
    }
    // Satteldach über dem Torhaus
    this.gableRoof(g, {
      w: d + 0.24,
      d: w + 0.32,
      h: 1.15,
      y: passH + upperH + 0.12,
      ry: Math.PI / 2,
      roofMat: 'shakes',
      trimMat: 'timberDark',
      ridgeMat: 'timberDark',
      gableFillMat: 'timber',
      overhangX: 0.30,
      overhangZ: 0.30,
      thickness: 0.12,
      rafters: 5,
      uv: 1.25,
    });
    // Zwei leicht nach innen geöffnete Eichen-Torflügel mit Bronzebeschlägen
    for (const sx of [-1, 1] as const) {
      const leaf = new THREE.Group();
      leaf.position.set(sx * (halfW - 0.50), 0.06, -0.05);
      leaf.rotation.y = sx * 0.95;
      g.add(leaf);
      this.box(leaf, 0.92, passH - 0.22, 0.10, 'timberDark', { x: -sx * 0.46, y: 0, uv: 0.9, baseDark: 0.76 });
      for (const fy of [0.25, 0.72]) {
        this.box(leaf, 0.86, 0.06, 0.13, 'bronze', { x: -sx * 0.46, y: (passH - 0.22) * fy });
      }
    }
    return g;
  }

  /** Klassische Stein-Statue auf profiliertem Sockel (Antike & Renaissance). */
  statuePedestal(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; ry?: number; scale?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const sc = opts.scale ?? 1.0;
    // Gestufter Sockel
    this.box(g, 0.86 * sc, 0.20 * sc, 0.86 * sc, 'limestoneTrim', { y: 0, uv: 1.2, baseDark: 0.78 });
    this.box(g, 0.66 * sc, 0.68 * sc, 0.66 * sc, 'ashlar', { y: 0.20 * sc, uv: 1.2, baseDark: 0.84 });
    this.box(g, 0.80 * sc, 0.14 * sc, 0.80 * sc, 'limestoneTrim', { y: 0.88 * sc, uv: 1.2, baseDark: 0.90 });

    // Stilisierte klassische Gewand-Figur (Sockelplatte, Gewand-Standbein, Oberkörper, Umhang, Kopf)
    const sy = 1.02 * sc;
    this.cyl(g, 0.23 * sc, 0.26 * sc, 0.10 * sc, 10, 'limestoneTrim', { y: sy });
    this.cyl(g, 0.19 * sc, 0.23 * sc, 0.66 * sc, 10, 'limestoneTrim', { y: sy + 0.10 * sc, baseDark: 0.88, topDark: 0.98 });
    this.cyl(g, 0.22 * sc, 0.17 * sc, 0.48 * sc, 10, 'limestoneTrim', { y: sy + 0.74 * sc, baseDark: 0.92, topDark: 1.0 });
    // Schulter-Umhang & Kopf
    this.box(g, 0.46 * sc, 0.18 * sc, 0.24 * sc, 'limestoneTrim', { y: sy + 1.08 * sc, ry: 0.12 });
    const head = new THREE.IcosahedronGeometry(0.14 * sc, 1);
    this.place(g, head, 'limestoneTrim', { y: sy + 1.38 * sc, baseDark: 0.94, topDark: 1.0 });
    return g;
  }

  /**
   * Mittelalterlicher Bergfried / Wehrturm (Turm/Bergfried für Pfalz, Burg, Wehrtürme):
   * geböschter Sockel, Quaderschaft mit Eckquadern, Gesimse, Rundbogenfenster, Konsolen-Maschikulis,
   * Zinnenkranz, optionale 4 Ecktürmchen (Scharwachttürme) und steiles Zeltdach.
   */
  keepTower(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x?: number;
      y?: number;
      z?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      roofMat?: BauMatKey;
      glassMat?: BauMatKey;
      mullionMat?: BauMatKey;
      mullionTint?: number;
      mullionShadow?: boolean;
      crenels?: boolean;
      bartizans?: boolean;
      spireH?: number;
      uv?: number;
    },
  ): { group: THREE.Group; topY: number; spireTipY: number } {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const wallMat = opts.wallMat ?? 'ashlar';
    const trimMat = opts.trimMat ?? 'limestoneTrim';
    const roofMat = opts.roofMat ?? 'terracottaTile';
    const glassMat = opts.glassMat ?? 'glassWarm';
    const uv = opts.uv ?? 1.8;

    // 1. Geböschter Sockel + Haupt-Turmschaft
    const baseH = Math.min(1.4, h * 0.15);
    this.taperedBox(g, w + 0.44, w + 0.44, w + 0.08, w + 0.08, baseH, trimMat, { y: 0, uv, baseDark: 0.72 });
    this.box(g, w, h - baseH, w, wallMat, { y: baseH, uv, baseDark: 0.82, topDark: 0.97 });

    // Eckquader (Quoins) & zwei Umlaufgesimse
    const quoinCount = Math.max(6, Math.round((h - baseH) / 0.72));
    const qStep = (h - baseH - 0.4) / quoinCount;
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        for (let q = 0; q < quoinCount; q++) {
          const longX = q % 2 === 0;
          this.box(g, longX ? 0.36 : 0.22, qStep * 0.86, longX ? 0.22 : 0.36, trimMat, {
            x: sx * (w * 0.5 - (longX ? 0.14 : 0.07)),
            y: baseH + 0.14 + q * qStep,
            z: sz * (w * 0.5 - (longX ? 0.07 : 0.14)),
            uv: 1.4,
            baseDark: 0.84,
          });
        }
      }
    }
    this.cornice(g, { w, d: w, h: 0.22, overhang: 0.14, y: h * 0.56, mat: trimMat, stepped: false, uv });
    this.cornice(g, { w, d: w, h: 0.28, overhang: 0.22, y: h - 0.55, mat: trimMat, stepped: true, uv });

    // Doppel-Rundbogenfenster an allen 4 Seiten im oberen Drittel
    const winY = h * 0.66;
    const winH = Math.min(1.15, h * 0.15);
    const winW = Math.min(0.62, w * 0.18);
    for (let side = 0; side < 4; side++) {
      const ry = side * (Math.PI / 2);
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      const tx = Math.cos(ry);
      const tz = -Math.sin(ry);
      for (const off of [-w * 0.19, w * 0.19]) {
        this.deepArchedWindow(g, {
          w: winW,
          h: winH,
          x: nx * (w * 0.5) + tx * off,
          y: winY,
          z: nz * (w * 0.5) + tz * off,
          ry,
          depth: 0.18,
          trimMat,
          glassMat,
          mullionMat: opts.mullionMat,
          mullionTint: opts.mullionTint,
          mullionShadow: opts.mullionShadow,
        });
      }
    }

    // 2. Vorkragender Wehrgang / Maschikuli-Konsolen + Zinnenkranz
    let topY = h;
    if (opts.crenels !== false) {
      const crownW = w + 0.52;
      this.box(g, crownW, 0.36, crownW, trimMat, { y: h - 0.26, uv, baseDark: 0.84 });
      // Konsolen unter dem Überhang
      for (let side = 0; side < 4; side++) {
        const ry = side * (Math.PI / 2);
        const nx = Math.sin(ry);
        const nz = Math.cos(ry);
        const tx = Math.cos(ry);
        const tz = -Math.sin(ry);
        for (let k = -2; k <= 2; k++) {
          this.box(g, 0.18, 0.34, 0.26, trimMat, {
            x: nx * (w * 0.5 + 0.10) + tx * (k * w * 0.19),
            y: h - 0.56,
            z: nz * (w * 0.5 + 0.10) + tz * (k * w * 0.19),
            ry,
          });
        }
        // Zinnen (4 Zinnen je Seite)
        for (let k = 0; k < 4; k++) {
          const pos = -crownW * 0.38 + (k / 3) * crownW * 0.76;
          this.box(g, crownW * 0.16, 0.54, 0.26, trimMat, {
            x: nx * (crownW * 0.5 - 0.13) + tx * pos,
            y: h + 0.10,
            z: nz * (crownW * 0.5 - 0.13) + tz * pos,
            ry,
            baseDark: 0.88,
          });
        }
      }
      topY = h + 0.58;

      // 4 kleine mittelalterliche Ecktürmchen (Scharwachttürme)
      if (opts.bartizans) {
        const bW = Math.max(0.68, w * 0.22);
        const bH = 0.82;
        for (const sx of [-1, 1] as const) {
          for (const sz of [-1, 1] as const) {
            const bx = sx * (crownW * 0.5 - bW * 0.34);
            const bz = sz * (crownW * 0.5 - bW * 0.34);
            this.box(g, bW, bH, bW, wallMat, { x: bx, y: h - 0.08, z: bz, uv: 1.3, baseDark: 0.85 });
            this.hipEnd(g, {
              radius: bW * 0.82,
              h: bW * 1.15,
              y: h + bH - 0.10,
              x: bx,
              z: bz,
              ry: Math.PI / 4,
              facets: 4,
              arc: Math.PI * 2,
              roofMat,
              ridgeMat: trimMat,
              uv: 1.4,
            });
          }
        }
      }
    }

    // 3. Steiles Zeltdach / Pyramiden-Turmhelm
    let spireTipY = topY;
    if (opts.spireH && opts.spireH > 0.2) {
      this.hipEnd(g, {
        radius: (w + 0.24) * 0.72,
        h: opts.spireH,
        y: topY - 0.38,
        ry: Math.PI / 4,
        facets: 4,
        arc: Math.PI * 2,
        roofMat,
        ridgeMat: trimMat,
        uv: 1.65,
      });
      spireTipY = topY - 0.38 + opts.spireH;
      this.cyl(g, 0.06, 0.11, 0.24, 8, 'gold', { y: spireTipY - 0.06 });
    }

    return { group: g, topY: (opts.y ?? 0) + topY, spireTipY: (opts.y ?? 0) + spireTipY };
  }

  /** Überdachter mittelalterlicher Wehrgang auf Stein-Ringmauer (für Pfalz, Burg, Stadtmauer). */
  battlementWalkway(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    opts: { wallH?: number; thickness?: number; y?: number; roofMat?: BauMatKey; outwardSign?: 1 | -1 } = {},
  ): THREE.Group {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const wallH = opts.wallH ?? 1.85;
    const th = opts.thickness ?? 0.68;
    const outS = opts.outwardSign ?? 1;
    const g = new THREE.Group();
    g.position.set((x1 + x2) * 0.5, opts.y ?? 0, (z1 + z2) * 0.5);
    g.rotation.y = ry;
    parent.add(g);

    // Massiver Stein-Mauersockel + Gesims
    this.box(g, th + 0.12, 0.28, len + 0.08, 'limestoneTrim', { y: -0.06, uv: 1.5, baseDark: 0.72 });
    this.box(g, th, wallH - 0.20, len, 'ashlar', { y: 0.22, uv: 1.65, baseDark: 0.80, topDark: 0.96 });
    this.box(g, th + 0.16, 0.14, len + 0.06, 'limestoneTrim', { y: wallH - 0.04, uv: 1.5, baseDark: 0.88 });

    // Überdachter dunkler Holz-Wehrgang (Brüstung, Ständer, Pultdach nach außen abfallend)
    const galH = 1.02;
    const galY = wallH + 0.10;
    this.box(g, 0.12, galH * 0.58, len, 'timberDark', { x: outS * (th * 0.5 + 0.04), y: galY, uv: 1.1, baseDark: 0.78 });
    this.box(g, th + 0.22, 0.10, len, 'timber', { y: galY - 0.02, uv: 1.1 });

    const posts = Math.max(2, Math.round(len / 1.15) + 1);
    for (let i = 0; i < posts; i++) {
      const pz = -len * 0.46 + (i / (posts - 1)) * (len * 0.92);
      this.box(g, 0.10, galH, 0.10, 'timberDark', { x: outS * (th * 0.5 + 0.04), y: galY, z: pz, uv: 0.8 });
      this.box(g, 0.10, galH, 0.10, 'timberDark', { x: -outS * (th * 0.42), y: galY, z: pz, uv: 0.8 });
      // Holz-Konsole außen
      this.box(g, 0.24, 0.14, 0.12, 'timberDark', { x: outS * (th * 0.5 + 0.02), y: wallH - 0.16, z: pz });
    }
    // Abgeschrägtes Terrakotta-Wehrgangdach
    this.slopedRoofSlab(g, {
      w: th + 0.54,
      d: len + 0.12,
      hBack: galY + galH + 0.34,
      hFront: galY + galH - 0.06,
      ry: outS > 0 ? 0 : Math.PI,
      roofMat: opts.roofMat ?? 'terracottaTile',
      trimMat: 'timberDark',
      thickness: 0.11,
      overhangFront: 0.18,
      endCaps: false,
      uv: 1.45,
    });

    return g;
  }

  /** Mittelalterliches Stein-Torhaus (Haupttor mit Zinnengiebel & Fallgatter ODER schlichteres Nebentor). */
  gatehouse(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      ry?: number;
      w?: number;
      d?: number;
      h?: number;
      fortified?: boolean;
      roofMat?: BauMatKey;
      mullionMat?: BauMatKey;
      mullionTint?: number;
      mullionShadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const fortified = opts.fortified !== false;
    const w = opts.w ?? (fortified ? 3.8 : 2.6);
    const d = opts.d ?? (fortified ? 1.85 : 1.15);
    const h = opts.h ?? (fortified ? 4.35 : 2.95);
    const archW = w * (fortified ? 0.44 : 0.54);
    const archH = Math.min(h * 0.58, fortified ? 2.45 : 2.15);
    const pierW = (w - archW) * 0.5;

    // 1. Zwei seitliche Torpfeiler + Bogen-Sturzwand (extrudierter Bogen-Durchgang, offen!)
    const sh = new THREE.Shape();
    sh.moveTo(-w * 0.5, 0);
    sh.lineTo(-archW * 0.5, 0);
    const archR = archW * 0.5;
    const springY = Math.max(0.4, archH - archR);
    sh.lineTo(-archW * 0.5, springY);
    sh.absarc(0, springY, archR, Math.PI, 0, true);
    sh.lineTo(archW * 0.5, 0);
    sh.lineTo(w * 0.5, 0);
    sh.lineTo(w * 0.5, h);
    sh.lineTo(-w * 0.5, h);
    sh.closePath();

    const body = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 12 });
    body.translate(0, 0, -d * 0.5);
    applyTriplanarUV(body, 1.75);
    this.place(g, body, 'ashlar', { baseDark: 0.78, topDark: 0.97 });

    // Sockel & Gesims
    for (const sx of [-1, 1] as const) {
      this.box(g, pierW + 0.16, 0.36, d + 0.18, 'limestoneTrim', {
        x: sx * (archW * 0.5 + pierW * 0.5),
        y: -0.06,
        uv: 1.4,
        baseDark: 0.72,
      });
    }
    this.cornice(g, { w, d, h: 0.24, overhang: 0.16, y: h - 0.20, stepped: true, uv: 1.6 });

    if (fortified) {
      // Flankierende Eck-Strebepfeiler, Fallgatter, oberes Bogenfenster & Zinnen-Treppengiebel
      for (const sx of [-1, 1] as const) {
        this.box(g, 0.42, h + 0.45, d + 0.32, 'limestoneTrim', {
          x: sx * (w * 0.5 - 0.14),
          y: 0,
          uv: 1.5,
          baseDark: 0.80,
        });
      }
      // Eisen-Fallgatter halb heruntergelassen im Bogen
      for (let i = -2; i <= 2; i++) {
        this.box(g, 0.05, archR * 1.05, 0.05, 'iron', { x: i * (archW * 0.18), y: springY - 0.08, z: d * 0.30 });
      }
      this.box(g, archW * 0.90, 0.06, 0.06, 'iron', { y: springY + 0.16, z: d * 0.30 });
      this.box(g, archW * 0.90, 0.06, 0.06, 'iron', { y: springY + 0.46, z: d * 0.30 });

      // Oberes kleines Bogenfenster
      this.deepArchedWindow(g, {
        w: 0.52,
        h: 0.90,
        x: 0,
        y: archH + 0.42,
        z: d * 0.5,
        depth: 0.16,
        mullionMat: opts.mullionMat,
        mullionTint: opts.mullionTint,
        mullionShadow: opts.mullionShadow,
      });

      // Zinnenkranz vorn & hinten + Satteldach dazwischen
      for (const sz of [-1, 1] as const) {
        for (let k = -2; k <= 2; k++) {
          this.box(g, 0.42, 0.46, 0.22, 'limestoneTrim', {
            x: k * (w * 0.20),
            y: h + 0.04,
            z: sz * (d * 0.5 - 0.08),
          });
        }
      }
      this.gableRoof(g, {
        w: d - 0.18,
        d: w - 0.44,
        h: 0.95,
        y: h + 0.02,
        ry: Math.PI / 2,
        roofMat: opts.roofMat ?? 'terracottaTile',
        trimMat: 'limestoneTrim',
        ridgeMat: 'limestoneTrim',
        gableFillMat: 'ashlar',
        overhangX: 0.14,
        overhangZ: 0.12,
        thickness: 0.14,
        rafters: 0,
        uv: 1.5,
      });
    } else {
      // Schlichteres Nebentor-Satteldach
      this.gableRoof(g, {
        w: d + 0.10,
        d: w + 0.16,
        h: 0.72,
        y: h + 0.02,
        ry: Math.PI / 2,
        roofMat: opts.roofMat ?? 'terracottaTile',
        trimMat: 'limestoneTrim',
        ridgeMat: 'limestoneTrim',
        gableFillMat: 'ashlar',
        overhangX: 0.20,
        overhangZ: 0.20,
        thickness: 0.13,
        rafters: 0,
        uv: 1.5,
      });
    }
    return g;
  }

  /**
   * Klassische Renaissance-/Antike-Arkadenreihe (für Arkadenhof, Palazzo, Rathaus, Forum):
   * `bays` offene Rundbögen entlang X auf profilierten Steinsäulen mit Basen, Kapitellen,
   * Schlusssteinen und durchlaufendem Gebälk/Gesims.
   */
  arcadeRow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      depth?: number;
      bays: number;
      x?: number;
      y?: number;
      z?: number;
      ry?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      uv?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const depth = opts.depth ?? 0.42;
    const bays = Math.max(1, opts.bays);
    const wallMat = opts.wallMat ?? 'ashlar';
    const trimMat = opts.trimMat ?? 'limestoneTrim';
    const uv = opts.uv ?? 1.8;

    const bayW = w / bays;
    const pierW = Math.min(0.36, bayW * 0.24);
    const openW = bayW - pierW;
    const archR = openW * 0.5;
    const entH = Math.min(0.42, h * 0.16);
    const springY = Math.max(h * 0.35, h - entH - archR - 0.12);

    // 1. Säulen / Pfeiler zwischen & an den Enden der Bögen
    const colR = Math.min(0.145, pierW * 0.44);
    for (let i = 0; i <= bays; i++) {
      const cx = -w * 0.5 + i * bayW;
      const isEnd = i === 0 || i === bays;
      if (isEnd) {
        this.box(g, pierW, springY, depth, trimMat, { x: cx, y: 0, uv: 1.4, baseDark: 0.80 });
      } else {
        // Basis-Plinthe + verjüngte Säule + Kapitell-Kämpfer
        this.box(g, colR * 2.5, 0.22, colR * 2.5, trimMat, { x: cx, y: 0, uv: 1.2, baseDark: 0.78 });
        this.cyl(g, colR * 0.90, colR * 1.02, Math.max(0.4, springY - 0.40), 10, trimMat, {
          x: cx,
          y: 0.22,
          uv: 1.4,
          baseDark: 0.86,
          topDark: 0.98,
        });
        this.box(g, colR * 2.6, 0.18, colR * 2.6, trimMat, { x: cx, y: springY - 0.18, uv: 1.2, baseDark: 0.92 });
      }
    }

    // 2. Extrudierte Bogen-Zwickelwand (alle Bögen in einer sauberen Geometrie!)
    const spandrelH = h - springY;
    const sp = new THREE.Shape();
    sp.moveTo(-w * 0.5, 0);
    for (let i = 0; i < bays; i++) {
      const bx0 = -w * 0.5 + i * bayW + pierW * 0.5;
      const bxC = bx0 + archR;
      sp.lineTo(bx0, 0);
      sp.absarc(bxC, 0, archR, Math.PI, 0, true);
    }
    sp.lineTo(w * 0.5, 0);
    sp.lineTo(w * 0.5, spandrelH);
    sp.lineTo(-w * 0.5, spandrelH);
    sp.closePath();

    const spGeo = new THREE.ExtrudeGeometry(sp, { depth, bevelEnabled: false, curveSegments: 10 });
    spGeo.translate(0, springY, -depth * 0.5);
    applyTriplanarUV(spGeo, uv);
    this.place(g, spGeo, wallMat, { baseDark: 0.86, topDark: 0.98 });

    // Schlusssteine über jedem Bogen + durchlaufendes Abschlussgesims
    for (let i = 0; i < bays; i++) {
      const bxC = -w * 0.5 + (i + 0.5) * bayW;
      this.box(g, 0.18, 0.24, depth + 0.10, trimMat, { x: bxC, y: springY + archR - 0.04, uv: 1.2 });
    }
    this.cornice(g, { w: w + 0.14, d: depth + 0.10, h: 0.20, overhang: 0.14, y: h - 0.18, mat: trimMat, stepped: false, uv });

    return g;
  }

  /** Vorkragender Renaissance-Balkon mit Konsolen, Stein-Balustrade und optionaler Balkontür samt Giebel. */
  balcony(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      x?: number;
      y: number;
      z: number;
      ry?: number;
      withDoor?: boolean;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      mullionMat?: BauMatKey;
      mullionTint?: number;
      mullionShadow?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const d = opts.d;
    const trimMat = opts.trimMat ?? 'limestoneTrim';

    // Konsolen unter der Balkonplatte
    const corbels = Math.max(3, Math.round(w / 0.85) + 1);
    for (let i = 0; i < corbels; i++) {
      const cx = -w * 0.44 + (i / (corbels - 1)) * w * 0.88;
      this.taperedBox(g, 0.18, d * 0.55, 0.22, d * 0.92, 0.34, trimMat, {
        x: cx,
        y: -0.34,
        z: d * 0.42,
        uv: 1.2,
        baseDark: 0.80,
      });
    }
    // Auskragende Balkon-Bodenplatte
    this.box(g, w + 0.16, 0.18, d + 0.10, trimMat, { y: 0, z: d * 0.5, uv: 1.5, baseDark: 0.86 });

    // Stein-Balustrade (Eckpfeiler, Handlauf, gedrechselte Docken)
    const railH = 0.82;
    const railY = 0.18;
    for (const sx of [-1, 1] as const) {
      this.box(g, 0.22, railH + 0.08, 0.22, trimMat, { x: sx * (w * 0.5 - 0.08), y: railY, z: d - 0.08, uv: 1.2 });
      this.box(g, 0.14, 0.10, d, trimMat, { x: sx * (w * 0.5 - 0.08), y: railY + railH - 0.06, z: d * 0.5 });
      const sideBal = Math.max(2, Math.round(d / 0.32));
      for (let j = 1; j < sideBal; j++) {
        this.cyl(g, 0.045, 0.055, railH - 0.12, 6, trimMat, {
          x: sx * (w * 0.5 - 0.08),
          y: railY + 0.04,
          z: (j / sideBal) * (d - 0.12),
        });
      }
    }
    this.box(g, w + 0.10, 0.11, 0.16, trimMat, { y: railY + railH - 0.06, z: d - 0.08 });
    const frontBal = Math.max(4, Math.round((w - 0.4) / 0.28));
    for (let i = 0; i < frontBal; i++) {
      const bx = -(w * 0.5 - 0.30) + (i / Math.max(1, frontBal - 1)) * (w - 0.60);
      this.cyl(g, 0.045, 0.058, railH - 0.12, 6, trimMat, { x: bx, y: railY + 0.04, z: d - 0.08 });
    }

    // Optionale Balkon-Flügeltür mit Dreiecksgiebel an der Fassade
    if (opts.withDoor !== false) {
      const dw = Math.min(1.38, w * 0.44);
      const dh = 2.15;
      this.deepArchedWindow(g, {
        w: dw,
        h: dh,
        x: 0,
        y: railY,
        z: 0.02,
        depth: 0.22,
        trimMat,
        glassMat: opts.glassMat ?? 'glassDom',
        mullionMat: opts.mullionMat,
        mullionTint: opts.mullionTint,
        mullionShadow: opts.mullionShadow,
      });
      this.box(g, dw + 0.54, 0.14, 0.28, trimMat, { y: railY + dh + 0.16, z: 0.12 });
      const ped = new THREE.Shape();
      ped.moveTo(-(dw * 0.5 + 0.26), 0);
      ped.lineTo(dw * 0.5 + 0.26, 0);
      ped.lineTo(0, 0.48);
      ped.closePath();
      const pedGeo = new THREE.ExtrudeGeometry(ped, { depth: 0.22, bevelEnabled: false });
      this.place(g, pedGeo, trimMat, { y: railY + dh + 0.30, z: 0.02, baseDark: 0.90 });
    }
    return g;
  }

  /**
   * Renaissance-Uhrturm-Aufsatz mit gepaarten Eckpilastern, gestuftem Gebälk, optionalem offenen
   * Doppelbogen-Glockengeschoss über der Uhr (`withBelfry`), Balustrade, achteckiger Kuppel-Laterne
   * aus patiniertem Kupfer & Goldspitze.
   * Gibt die 4 Zifferblatt-Positionen für `addClockTowerHands` aus `effekte.ts` zurück.
   */
  clockTowerCrown(
    parent: THREE.Object3D,
    opts: {
      w: number;
      stageH: number;
      x?: number;
      y: number;
      z?: number;
      withBelfry?: boolean;
      belfryH?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      ribMat?: BauMatKey;
    },
  ): {
    clockFaces: Array<{ x: number; y: number; z: number; ry: number; radius: number }>;
    finialY: number;
  } {
    const ox = opts.x ?? 0;
    const oy = opts.y;
    const oz = opts.z ?? 0;
    const w = opts.w;
    const stageH = opts.stageH;
    const withBelfry = opts.withBelfry === true;
    const belfryH = withBelfry ? (opts.belfryH ?? 2.15) : 0;
    const wallMat = opts.wallMat ?? 'ashlar';
    const trimMat = opts.trimMat ?? 'limestoneTrim';
    const glassMat = opts.glassMat ?? 'glassDom';

    const g = new THREE.Group();
    g.position.set(ox, oy, oz);
    parent.add(g);

    // 1. Uhrgeschoss mit gepaarten Eckpilastern & starkem Renaissance-Kranzgesims
    this.box(g, w, stageH, w, wallMat, { y: 0, uv: 1.9, baseDark: 0.86, topDark: 0.99 });
    for (let side = 0; side < 4; side++) {
      const ry = side * (Math.PI / 2);
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      this.pilasterRow(g, {
        count: 2,
        span: w - 0.38,
        h: stageH - 0.28,
        y: 0.06,
        x: nx * (w * 0.5),
        z: nz * (w * 0.5),
        ry,
        width: 0.28,
        depth: 0.16,
        mat: trimMat,
      });
    }
    this.cornice(g, { w, d: w, h: 0.30, overhang: 0.24, y: stageH - 0.20, mat: trimMat, stepped: true, uv: 1.8 });

    // 1b. Optionales offenes Doppelbogen-Glockengeschoss (Belfry) über der Uhr (wie in Renaissance-Palazzo-Vorlage!)
    const crownTopY = stageH + belfryH;
    const topW = withBelfry ? w - 0.06 : w;
    if (withBelfry) {
      const bfY = stageH + 0.06;
      const bfNetH = belfryH - 0.06;
      const pierS = 0.36;
      const openSpan = topW - pierS * 1.15;
      // 4 kräftige Eckpfeiler mit feinen Pilaster-Kanten
      for (const sx of [-1, 1] as const) {
        for (const sz of [-1, 1] as const) {
          this.box(g, pierS, bfNetH, pierS, wallMat, {
            x: sx * (topW * 0.5 - pierS * 0.5),
            y: bfY,
            z: sz * (topW * 0.5 - pierS * 0.5),
            uv: 1.6,
            baseDark: 0.84,
            topDark: 0.98,
          });
        }
      }
      // Tief zurückgesetzte dunkle Glockenkammer + Bronzeglocke + Decke oben
      const coreW = topW * 0.28;
      this.box(g, coreW, bfNetH - 0.42, coreW, wallMat, {
        y: bfY + 0.16,
        tint: 0x1d1813,
        baseDark: 0.48,
        topDark: 0.58,
      });
      this.box(g, topW - 0.20, 0.16, topW - 0.20, wallMat, {
        y: crownTopY - 0.26,
        tint: 0x26201a,
        baseDark: 0.55,
      });
      this.cyl(g, 0.19, 0.36, 0.58, 8, 'gold', { y: bfY + bfNetH * 0.42, tint: 0xb68a44, baseDark: 0.78 });
      // Alle 4 Seiten: 2 hohe, luftige offene Rundbögen mit schlanker Mittelsäule + steinerne Brüstungs-Balustrade
      for (let side = 0; side < 4; side++) {
        const ry = side * (Math.PI / 2);
        const nx = Math.sin(ry);
        const nz = Math.cos(ry);
        const tx = Math.cos(ry);
        const tz = -Math.sin(ry);
        const faceDist = topW * 0.5 - 0.16;
        this.arcadeRow(g, {
          w: openSpan,
          h: bfNetH - 0.08,
          depth: 0.32,
          bays: 2,
          x: nx * faceDist,
          y: bfY,
          z: nz * faceDist,
          ry,
          wallMat,
          trimMat,
          uv: 1.6,
        });
        // Markanter Mittelpfeiler mit Kapitell zwischen den beiden Glockengeschoss-Bögen (tagsüber klar als Doppelbogen lesbar!)
        this.box(g, 0.24, bfNetH - 0.42, 0.34, trimMat, {
          x: nx * faceDist,
          y: bfY,
          z: nz * faceDist,
          ry,
          uv: 1.4,
          baseDark: 0.88,
          topDark: 0.99,
        });
        // Kleine Stein-Balustrade unten in beiden Bogenöffnungen
        const sillY = bfY + 0.34;
        this.box(g, openSpan - 0.14, 0.07, 0.15, trimMat, {
          x: nx * faceDist,
          y: sillY,
          z: nz * faceDist,
          ry,
        });
        for (const bx of [-0.74, -0.48, 0.48, 0.74]) {
          this.cyl(g, 0.034, 0.042, 0.32, 5, trimMat, {
            x: nx * faceDist + tx * bx,
            y: bfY + 0.02,
            z: nz * faceDist + tz * bx,
          });
        }
      }
      // Kräftiges Kranzgesims über dem Glockengeschoss
      this.cornice(g, { w: topW, d: topW, h: 0.36, overhang: 0.32, y: crownTopY - 0.26, mat: trimMat, stepped: true, uv: 1.8 });
    }

    // 2. Umlaufende Dach-Balustrade mit 4 Eckpfeilern
    const balY = crownTopY + 0.10;
    const balW = topW + (withBelfry ? 0.36 : 0.30);
    for (const sx of [-1, 1] as const) {
      for (const sz of [-1, 1] as const) {
        const px = sx * (balW * 0.5 - 0.14);
        const pz = sz * (balW * 0.5 - 0.14);
        this.box(g, 0.28, 0.64, 0.28, trimMat, { x: px, y: balY, z: pz, uv: 1.2 });
        if (withBelfry) {
          this.box(g, 0.34, 0.09, 0.34, trimMat, { x: px, y: balY + 0.64, z: pz, uv: 1.2 });
        } else {
          this.cyl(g, 0.04, 0.12, 0.34, 8, trimMat, { x: px, y: balY + 0.62, z: pz });
        }
      }
    }
    for (let side = 0; side < 4; side++) {
      const ry = side * (Math.PI / 2);
      const nx = Math.sin(ry);
      const nz = Math.cos(ry);
      const tx = Math.cos(ry);
      const tz = -Math.sin(ry);
      this.box(g, balW - 0.24, 0.10, 0.14, trimMat, {
        x: nx * (balW * 0.5 - 0.12),
        y: balY + 0.52,
        z: nz * (balW * 0.5 - 0.12),
        ry,
      });
      for (let k = -2; k <= 2; k++) {
        this.cyl(g, 0.042, 0.052, 0.50, 6, trimMat, {
          x: nx * (balW * 0.5 - 0.12) + tx * (k * balW * 0.16),
          y: balY + 0.02,
          z: nz * (balW * 0.5 - 0.12) + tz * (k * balW * 0.16),
        });
      }
    }

    // 3. Achteckige Renaissance-Laterne (Tambour + offene Säulen/Bogenfenster + Kupfer-Kuppel + Goldspitze)
    const lanR = topW * 0.37;
    const lanH = withBelfry ? 1.42 : 1.65;
    this.cyl(g, lanR + 0.20, lanR + 0.28, 0.30, 8, trimMat, { y: balY, ry: Math.PI / 8, uv: 1.5 });
    const lanBaseY = balY + 0.30;
    this.cyl(g, lanR * (withBelfry ? 0.62 : 0.76), lanR * (withBelfry ? 0.62 : 0.76), lanH, 8, glassMat, {
      y: lanBaseY,
      ry: Math.PI / 8,
      shadow: false,
    });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      this.cyl(g, withBelfry ? 0.115 : 0.095, withBelfry ? 0.13 : 0.115, lanH, 8, trimMat, {
        x: Math.cos(a) * lanR,
        y: lanBaseY,
        z: Math.sin(a) * lanR,
      });
    }
    if (withBelfry) {
      // Steinerne Bogen-Friese & kleine Brüstungen an der Laterne (wie helle Stein-Laterne in der Vorlage)
      this.cyl(g, lanR + 0.12, lanR + 0.12, 0.32, 8, wallMat, { y: lanBaseY + lanH - 0.32, ry: Math.PI / 8, uv: 1.5 });
      this.cyl(g, lanR + 0.08, lanR + 0.08, 0.24, 8, trimMat, { y: lanBaseY, ry: Math.PI / 8, uv: 1.5 });
    }
    this.cyl(g, lanR + 0.26, lanR + 0.16, 0.24, 8, trimMat, { y: lanBaseY + lanH - 0.04, ry: Math.PI / 8, uv: 1.5 });

    // Patinierte Kupfer-Kuppel + kleine obere Spitze & vergoldete Kugelspitze
    const domeY = lanBaseY + lanH + 0.18;
    const domeH = withBelfry ? topW * 0.42 : topW * 0.50;
    this.dome(g, {
      radius: lanR + (withBelfry ? 0.13 : 0.08),
      height: domeH,
      y: domeY,
      profile: withBelfry ? 'hemisphere' : 'ogival',
      ribs: 8,
      minorRibs: false,
      oculi: false,
      seg: 20,
      mat: 'copper',
      ribMat: opts.ribMat ?? 'copper',
      trimMat,
      glassMat,
      finialMat: 'gold',
      lantern: false,
      cross: false,
    });
    const finialBaseY = domeY + domeH - 0.04;
    this.cyl(g, 0.11, 0.22, 0.28, 8, 'copper', { y: finialBaseY });
    const orb = new THREE.SphereGeometry(0.15, 10, 8);
    this.place(g, orb, 'gold', { y: finialBaseY + 0.38 });
    this.cyl(g, 0.025, 0.045, 0.92, 6, 'gold', { y: finialBaseY + 0.46 });

    // 4 Zifferblatt-Koordinaten im Eltern-Koordinatensystem
    const clockR = Math.min(w * 0.33, stageH * 0.36);
    const clockY = oy + stageH * 0.50;
    const clockFaces = [0, 1, 2, 3].map((side) => {
      const ry = side * (Math.PI / 2);
      return {
        x: ox + Math.sin(ry) * (w * 0.5 + 0.02),
        y: clockY,
        z: oz + Math.cos(ry) * (w * 0.5 + 0.02),
        ry,
        radius: clockR,
      };
    });

    return { clockFaces, finialY: oy + finialBaseY + 1.35 };
  }

  /** Statischer Fahnenmast oder T-Bannerständer (kombiniert mit `addWavingBanner` aus `effekte.ts`). */
  bannerPole(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      h: number;
      ry?: number;
      crossbarW?: number;
      mat?: BauMatKey;
      finialMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const poleMat = opts.mat ?? 'timberDark';
    const finMat = opts.finialMat ?? 'gold';
    this.cyl(g, 0.045, 0.068, opts.h, 7, poleMat, { y: 0, baseDark: 0.74 });
    this.cyl(g, 0.015, 0.065, 0.22, 6, finMat, { y: opts.h });
    if (opts.crossbarW) {
      this.cyl(g, 0.032, 0.032, opts.crossbarW, 6, poleMat, { y: opts.h - 0.14, rz: Math.PI / 2 });
    }
    return g;
  }

  // ── Gotischer Baukasten (Epoche 5 Kathedrale, Kloster; Epoche 10 Sanktum) ──

  /** Hilfsfunktion: erzeugt die 2D-Kontur eines echten gotischen Spitzbogens (Basis y=0, Spitze y=h). */
  private pointedArchPath(w: number, h: number, archH: number, segs = 5): Array<[number, number]> {
    const hw = w * 0.5;
    const ah = Math.min(h * 0.92, Math.max(hw * 0.65, archH));
    const springY = h - ah;
    // Bogenradius R so dass Kreis um (cx, springY) durch (hw, springY) und (0, h) geht:
    // (hw - cx)^2 = cx^2 + ah^2  ⇒  cx = (hw^2 - ah^2) / (2 * hw) (negativ für spitzen Bogen)
    const cx = (hw * hw - ah * ah) / Math.max(0.001, 2 * hw);
    const R = hw - cx;
    const endAng = Math.atan2(ah, -cx);

    const pts: Array<[number, number]> = [[-hw, 0], [hw, 0]];
    if (springY > 0.005) pts.push([hw, springY]);
    // Rechte Bogenflanke von (hw, springY) nach (0, h)
    for (let i = 1; i <= segs; i++) {
      const a = (i / segs) * endAng;
      pts.push([cx + Math.cos(a) * R, springY + Math.sin(a) * R]);
    }
    // Linke Bogenflanke von (0, h) nach (-hw, springY)
    for (let i = segs - 1; i >= 0; i--) {
      const a = (i / segs) * endAng;
      pts.push([-(cx + Math.cos(a) * R), springY + Math.sin(a) * R]);
    }
    return pts;
  }

  /** Erzeugt eine extrudierte Spitzbogen-Rahmenleiste (Archivolte / Gewände) mit innerer Spitzbogen-Öffnung. */
  private pointedArchFrameGeo(
    innerW: number,
    innerH: number,
    archH: number,
    border: number,
    depth: number,
    segs = 4,
  ): THREE.BufferGeometry {
    const outerPts = this.pointedArchPath(innerW + border * 2, innerH + border * 1.25, archH + border * 1.15, segs);
    const shape = new THREE.Shape();
    outerPts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();

    const innerPts = this.pointedArchPath(innerW, innerH, archH, segs);
    const hole = new THREE.Path();
    innerPts.forEach(([x, y], i) => (i === 0 ? hole.moveTo(x, y) : hole.lineTo(x, y)));
    hole.closePath();
    shape.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
    applyTriplanarUV(geo, 1.5);
    return geo;
  }

  /**
   * Erzeugt eine flache Spitzbogen-Füllplatte (z. B. Buntglas, Tympanon oder dunkler Laibungs-Hintergrund).
   * Bei `depth <= 0.05` (Glas/Hintergrund): hocheffiziente flache Fan-Scheibe (6–9 Dreiecke) mit exakten 0..1-UVs
   * für saubere Buntglas-Abbildung; bei `depth > 0.05` (Tympanon): plastisch extrudiert.
   */
  private pointedArchPlateGeo(w: number, h: number, archH: number, depth = 0.04, segs = 4): THREE.BufferGeometry {
    const pts = this.pointedArchPath(w, h, archH, segs);
    if (depth <= 0.055) {
      const hw = Math.max(0.001, w * 0.5);
      const invW = 1 / Math.max(0.001, w);
      const invH = 1 / Math.max(0.001, h);
      const pos: number[] = [];
      const nor: number[] = [];
      const uv: number[] = [];
      const p0 = pts[0];
      for (let i = 1; i < pts.length - 1; i++) {
        const p1 = pts[i];
        const p2 = pts[i + 1];
        for (const p of [p0, p1, p2]) {
          pos.push(p[0], p[1], depth);
          nor.push(0, 0, 1);
          uv.push(THREE.MathUtils.clamp((p[0] + hw) * invW, 0, 1), THREE.MathUtils.clamp(p[1] * invH, 0, 1));
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      return geo;
    }
    const shape = new THREE.Shape();
    pts.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
    applyTriplanarUV(geo, 1.6);
    return geo;
  }

  /**
   * Gotische Fiale mit Kreuzblume (`pinnacle`):
   * Quadratischer/achteckiger Schaft, Gesims, spitzer Pyramidenhelm mit optionalen Krabben und Kreuzblume.
   * Wiederverwendbar für Türme, Giebel, Strebepfeiler (Abschnitt B), Kloster & Sanktum.
   */
  pinnacle(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      w?: number;
      shaftH?: number;
      spireH?: number;
      ry?: number;
      crockets?: boolean;
      compact?: boolean;
      mat?: BauMatKey;
      shaftMat?: BauMatKey;
      octagonal?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 0.44;
    const shaftH = opts.shaftH ?? 1.40;
    const spireH = opts.spireH ?? 1.65;
    const mat = opts.mat ?? 'limestoneTrim';
    const shaftMat = opts.shaftMat ?? 'ashlar';
    const seg = opts.octagonal ? 8 : 4;
    const rotY = opts.octagonal ? Math.PI / 8 : Math.PI / 4;

    // Sockel & Schaft
    let capY = shaftH;
    if (opts.compact && !opts.octagonal) {
      this.box(g, w, shaftH + w * 0.30, w, shaftMat, { y: 0, uv: 1.5, baseDark: 0.80, topDark: 0.98 });
      capY = shaftH + w * 0.30;
    } else {
      this.box(g, w * 1.14, w * 0.34, w * 1.14, mat, { y: 0, uv: 1.4, baseDark: 0.80 });
      if (opts.octagonal) {
        this.cyl(g, w * 0.54, w * 0.58, shaftH, 8, shaftMat, { y: w * 0.32, ry: Math.PI / 8, uv: 1.5, baseDark: 0.86 });
      } else {
        this.box(g, w, shaftH, w, shaftMat, { y: w * 0.32, uv: 1.5, baseDark: 0.86, topDark: 0.98 });
      }
      capY = w * 0.32 + shaftH;
    }
    this.box(g, w * 1.24, w * 0.24, w * 1.24, mat, { y: capY - 0.02, uv: 1.4, baseDark: 0.88 });

    // Spitzer Fialen-Helm
    const helmY = capY + w * 0.20;
    const helmR = opts.octagonal ? w * 0.55 : w * 0.68;
    const cone = new THREE.CylinderGeometry(w * 0.06, helmR, spireH, seg);
    cone.translate(0, spireH * 0.5, 0);
    applyTriplanarUV(cone, 1.4);
    this.place(g, cone, mat, { y: helmY, ry: rotY, baseDark: 0.88, topDark: 1.02 });

    // Krabben entlang der 4 Kanten des Fialen-Helms
    if (opts.crockets !== false && spireH >= 1.0) {
      const tiers = Math.min(3, Math.max(2, Math.round(spireH / 0.72)));
      for (let t = 0; t < tiers; t++) {
        const frac = (t + 0.55) / (tiers + 0.55);
        const cy = helmY + spireH * frac;
        const cr = helmR * (1 - frac * 0.88) + w * 0.08;
        const cSz = Math.max(0.06, w * (0.22 - frac * 0.08));
        for (let k = 0; k < 4; k++) {
          const a = k * (Math.PI / 2) + (opts.octagonal ? 0 : Math.PI / 4);
          this.box(g, cSz, cSz * 1.15, cSz, mat, {
            x: Math.sin(a) * cr,
            y: cy,
            z: Math.cos(a) * cr,
            ry: a,
            rx: -0.35,
            baseDark: 0.92,
          });
        }
      }
    }

    // Kreuzblume (Finial) an der Spitze (optional kompakt für Strebepfeiler-Reihen)
    const finY = helmY + spireH - 0.02;
    const finH = Math.max(0.24, w * 0.82);
    this.box(g, w * 0.54, w * 0.14, w * 0.14, mat, { y: finY + finH * 0.34, baseDark: 0.96 });
    this.box(g, w * 0.14, w * 0.14, w * 0.54, mat, { y: finY + finH * 0.34, baseDark: 0.96 });
    this.cyl(g, w * 0.02, w * 0.13, finH * 0.92, opts.compact ? 3 : 4, mat, { y: finY, ry: Math.PI / 4, baseDark: 0.94, topDark: 0.99 });

    return g;
  }

  /**
   * Gotischer Spitzbogen (`pointedArch`):
   * Parametrische Spitzbogen-Öffnung mit Stufen-Archivolten, optionalem Maßwerk (einfach/doppelt mit Dreipass-Okulus),
   * Füllung (Glas, Schallläden für Glockentürme, Stein oder offen) und optionalem Wimperg-Giebel mit Krabben.
   */
  pointedArch(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      archH?: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      depth?: number;
      orders?: number;
      fill?: 'glass' | 'louver' | 'stone' | 'none';
      tracery?: 'none' | 'lancet' | 'double';
      gable?: boolean;
      gableH?: number;
      crockets?: boolean;
      slats?: number;
      /** Anteil der Öffnungshöhe mit Schallläden (Standard 1.0; z. B. 0.48 lässt den oberen Bogen für schwingende Glocken offen). */
      louverMaxFrac?: number;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
      louverMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const archH = opts.archH ?? Math.min(h * 0.36, w * 0.72);
    const depth = opts.depth ?? 0.28;
    const orders = Math.max(1, Math.min(3, opts.orders ?? 2));
    const tm = opts.trimMat ?? 'limestoneTrim';
    const gm = opts.glassMat ?? 'glassDom';
    const lm = opts.louverMat ?? 'slateLead';
    const fill = opts.fill ?? 'glass';

    // Gestufte Spitzbogen-Archivolten von außen nach innen (bei 1-stufiger Schallarkade ultrakompakt aus 4 Profil-Balken)
    const archSegs = w <= 1.25 ? 3 : 4;
    const stepB = Math.max(0.07, w * 0.085);
    const stepD = depth / orders;
    let curW = w;
    let curH = h;
    let curArch = archH;
    if (orders === 1 && fill === 'louver') {
      const springY0 = Math.max(0.2, h - archH);
      const jamb = stepB * 1.15;
      for (const sx of [-1, 1] as const) {
        this.box(g, jamb, springY0 + 0.04, depth, tm, { x: sx * (w * 0.5 + jamb * 0.45), y: 0, z: depth * 0.48, baseDark: 0.82, topDark: 0.96 });
      }
      const hwA = w * 0.5 + jamb * 0.95;
      const apexY = h + jamb * 0.75;
      const slLen = Math.hypot(hwA, apexY - springY0);
      const slAng = Math.atan2(apexY - springY0, hwA);
      for (const sx of [-1, 1] as const) {
        this.place(g, new THREE.BoxGeometry(slLen + jamb * 0.3, jamb * 1.05, depth), tm, {
          x: sx * (hwA * 0.5),
          y: (springY0 + apexY) * 0.5,
          z: depth * 0.48,
          rz: -sx * slAng,
          baseDark: 0.84,
          topDark: 0.98,
        });
      }
      curW = Math.max(0.18, w - stepB * 0.4);
      curH = Math.max(0.32, h - stepB * 0.3);
      curArch = Math.max(0.16, archH - stepB * 0.25);
    } else {
      for (let o = 0; o < orders; o++) {
        const zBack = depth - (o + 1) * stepD - 0.04;
        const fGeo = this.pointedArchFrameGeo(curW, curH, curArch, stepB * (o === 0 ? 1.15 : 0.92), stepD + 0.05, archSegs);
        this.place(g, fGeo, tm, { z: zBack, baseDark: 0.82 + o * 0.04, topDark: 0.98 });
        curW = Math.max(0.18, curW - stepB * 1.45);
        curH = Math.max(0.32, curH - stepB * 0.85);
        curArch = Math.max(0.16, curArch - stepB * 0.65);
      }
    }

    // Sohlbank
    this.box(g, w + stepB * 2.8, 0.10, depth + 0.12, tm, { y: -0.06, z: depth * 0.45, uv: 1.4, baseDark: 0.84 });

    // Füllung im zurückgesetzten Bogenfeld
    if (fill === 'glass' || fill === 'stone') {
      const pGeo = this.pointedArchPlateGeo(curW + 0.06, curH + 0.04, curArch, 0.04, archSegs);
      this.place(g, pGeo, fill === 'glass' ? gm : 'ashlar', { z: 0.01, shadow: false, baseDark: 0.86 });
    } else if (fill === 'louver') {
      // Tiefer dunkler Schatten-Hintergrund + geneigte Schallläden (typisch für gotische Glockentürme!)
      const bg = this.pointedArchPlateGeo(curW + 0.06, curH + 0.04, curArch, 0.04, archSegs);
      this.place(g, bg, 'iron', { z: 0.01, shadow: false, baseDark: 0.24, topDark: 0.32 });
      const springY = curH - curArch;
      const slats = opts.slats ?? Math.max(4, Math.min(5, Math.round(curH / 0.62)));
      const maxSpan = (curH - 0.38) * (opts.louverMaxFrac ?? 1.0);
      for (let i = 0; i < slats; i++) {
        const sy = 0.28 + (i / slats) * maxSpan;
        let sw = curW - 0.04;
        if (sy > springY) {
          const t = (sy - springY) / Math.max(0.05, curArch);
          sw *= Math.max(0.18, Math.sqrt(Math.max(0, 1 - t * t)));
        }
        if (sw < 0.14) continue;
        this.box(g, sw, 0.085, 0.19, lm, { y: sy, z: 0.15, rx: 0.38, shadow: false, baseDark: 0.86, topDark: 0.98 });
      }
    }

    // Maßwerk-Füllung (einfacher Mittelpfosten oder gotisches Zweibahn-Maßwerk mit Okulus)
    const springY = curH - curArch;
    if (opts.tracery === 'double' && curW > 0.42) {
      const mulW = Math.max(0.055, curW * 0.075);
      // Mittelpfosten
      this.box(g, mulW, springY + curArch * 0.22, 0.10, tm, { y: 0, z: 0.08, baseDark: 0.88 });
      // Zwei innere Spitzbogen-Lanzetten + oberer Maßwerk-Ring (Okulus/Dreipass)
      const subW = curW * 0.46;
      for (const sx of [-1, 1] as const) {
        const subArch = this.pointedArchFrameGeo(subW - mulW * 0.4, springY + curArch * 0.30, curArch * 0.42, mulW * 0.85, 0.09, 4);
        this.place(g, subArch, tm, { x: sx * (curW * 0.25), z: 0.05, baseDark: 0.90 });
      }
      const ocuR = Math.min(curW * 0.22, curArch * 0.26);
      const ocu = new THREE.TorusGeometry(ocuR, mulW * 0.55, 4, 10);
      this.place(g, ocu, tm, { y: springY + curArch * 0.58, z: 0.09, baseDark: 0.92 });
    } else if (opts.tracery === 'lancet' && curW > 0.28) {
      const mulW = Math.max(0.045, curW * 0.08);
      this.box(g, mulW, curH - 0.14, 0.07, tm, { y: 0.04, z: 0.07, baseDark: 0.88 });
      this.box(g, curW - 0.06, mulW * 0.85, 0.07, tm, { y: springY * 0.56, z: 0.07, baseDark: 0.88 });
    }

    // Optionaler steiler Wimperg (gotischer Ziergiebel über dem Spitzbogen)
    if (opts.gable) {
      const gw = w + stepB * 2.6;
      const gh = opts.gableH ?? Math.max(0.85, archH * 1.15);
      const baseY = h - archH * 0.72;
      const slopeLen = Math.hypot(gw * 0.5, gh);
      const slopeAng = Math.atan2(gh, gw * 0.5);
      for (const sx of [-1, 1] as const) {
        const rake = new THREE.BoxGeometry(slopeLen + 0.08, 0.13, depth * 0.55 + 0.08);
        applyWorldBoxUV(rake, slopeLen, 0.13, depth * 0.55, 1.4);
        this.place(g, rake, tm, {
          x: sx * (gw * 0.25),
          y: baseY + gh * 0.5,
          z: depth * 0.58,
          rz: -sx * slopeAng,
          baseDark: 0.92,
        });
        if (opts.crockets !== false) {
          for (let c = 1; c <= 3; c++) {
            const frac = c / 4;
            this.box(g, 0.09, 0.11, 0.09, tm, {
              x: sx * (gw * 0.5 * (1 - frac)),
              y: baseY + gh * frac + 0.10,
              z: depth * 0.62,
              rz: -sx * 0.35,
              baseDark: 0.95,
            });
          }
        }
      }
      // Kleine Kreuzblume auf der Wimperg-Spitze
      this.cyl(g, 0.025, 0.07, 0.28, 5, tm, { y: baseY + gh + 0.04, z: depth * 0.60, baseDark: 0.96 });
      this.box(g, 0.22, 0.06, 0.07, tm, { y: baseY + gh + 0.20, z: depth * 0.60, baseDark: 0.96 });
    }

    return g;
  }

  /**
   * Monumentales gotisches Spitzbogenportal (`pointedPortal`):
   * Tief gestuftes Gewände (3–4 Archivolten), Figurengewände (Statuen auf Sockeln in den Laibungen),
   * Tympanon-Relief, Einzel- oder Doppel-Holztür mit Trumeau-Mittelpfeiler und steilem Wimperg mit Krabben & Kreuzblume.
   */
  pointedPortal(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      depth?: number;
      orders?: number;
      doubleDoor?: boolean;
      jambStatues?: number;
      gableH?: number;
      trimMat?: BauMatKey;
      wallMat?: BauMatKey;
      doorMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const depth = opts.depth ?? 1.05;
    const orders = Math.max(2, Math.min(4, opts.orders ?? 3));
    const archH = Math.min(h * 0.48, w * 0.68);
    const tm = opts.trimMat ?? 'limestoneTrim';
    const wm = opts.wallMat ?? 'ashlar';
    const dm = opts.doorMat ?? 'timberDark';
    const jambCount = opts.jambStatues ?? 3;

    // Vorbau-Rahmen (Portal-Risalit) rund um die äußerste Archivolte
    const outerPad = 0.28;
    const outerArch = this.pointedArchFrameGeo(w, h, archH, outerPad, depth * 0.34, 3);
    this.place(g, outerArch, tm, { z: depth * 0.66, baseDark: 0.82, topDark: 0.98 });

    // Tief nach innen gestufte Spitzbogen-Archivolten (echtes offenes Trichterportal mit starker Tiefenschattierung!)
    let curW = w;
    let curH = h;
    let curArch = archH;
    const stepZ = (depth * 0.66) / orders;
    const stepShrink = (w * 0.36) / orders;
    for (let o = 0; o < orders; o++) {
      const z0 = depth * 0.66 - (o + 1) * stepZ;
      const border = stepShrink * 0.68;
      curW = Math.max(0.65, curW - stepShrink);
      curH = Math.max(1.20, curH - stepShrink * 0.62);
      curArch = Math.max(0.45, curArch - stepShrink * 0.45);
      const archGeo = this.pointedArchFrameGeo(curW, curH, curArch, border, stepZ + 0.04, 3);
      const shade = 0.48 + (orders - 1 - o) * 0.13;
      this.place(g, archGeo, tm, { z: z0, baseDark: shade * 0.86, topDark: Math.min(0.95, shade + 0.14) });
    }

    // Figurengewände (Statuen auf Sockeln mit kleinen Baldachinen in beiden schrägen Portallaibungen)
    const doorH = Math.max(1.55, curH - curArch + 0.08);
    const pedH = Math.min(0.60, doorH * 0.28);
    const statH = Math.min(1.02, doorH * 0.48);
    for (const sx of [-1, 1] as const) {
      for (let i = 0; i < jambCount; i++) {
        const frac = (i + 0.5) / jambCount;
        const jx = sx * THREE.MathUtils.lerp(curW * 0.5 + 0.12, w * 0.5 - 0.10, frac);
        const jz = THREE.MathUtils.lerp(0.24, depth * 0.78, frac);
        this.box(g, 0.18, pedH + statH * 0.82, 0.18, tm, { x: jx, y: 0, z: jz, baseDark: 0.64, topDark: 0.94 });
        this.cyl(g, 0.02, 0.12, 0.28, 4, tm, { x: jx, y: pedH + statH * 0.84, z: jz, ry: Math.PI / 4, baseDark: 0.88, topDark: 0.98 });
      }
    }

    // Tief zurückgesetztes, schattiertes Tympanon-Relief über dem Türsturz + dunkle Eichenholz-Türflügel
    const tympGeo = this.pointedArchPlateGeo(curW + 0.08, curH + 0.04, curArch, 0.10, 4);
    this.place(g, tympGeo, wm, { z: 0.02, baseDark: 0.42, topDark: 0.58 });
    this.box(g, curW * 0.92, 0.14, 0.12, tm, { y: doorH, z: 0.10, baseDark: 0.72 });
    this.box(g, curW * 0.62, 0.10, 0.10, tm, { y: doorH + curArch * 0.36, z: 0.11, baseDark: 0.78 });

    // Türöffnung + Holzflügel
    this.box(g, curW * 0.94, doorH, 0.14, dm, { y: 0, z: 0.06, uv: 1.2, baseDark: 0.54, topDark: 0.76 });
    if (opts.doubleDoor) {
      this.box(g, 0.24, doorH + 0.06, 0.22, tm, { x: 0, y: 0, z: 0.14, baseDark: 0.76 });
      this.cyl(g, 0.075, 0.095, statH * 0.70, 5, tm, { x: 0, y: pedH * 0.85, z: 0.24, baseDark: 0.86 });
      this.cyl(g, 0.045, 0.065, 0.14, 5, tm, { x: 0, y: pedH * 0.85 + statH * 0.70, z: 0.24, baseDark: 0.92 });
      for (const sx of [-1, 1] as const) {
        this.box(g, curW * 0.34, doorH - 0.14, 0.06, 'timber', { x: sx * (curW * 0.26), y: 0.06, z: 0.13, uv: 1.1, baseDark: 0.58 });
      }
    } else {
      this.box(g, curW * 0.72, doorH - 0.14, 0.06, 'timber', { x: 0, y: 0.06, z: 0.13, uv: 1.1, baseDark: 0.58 });
    }

    // Steiler gotischer Wimperg (Dreiecksgiebel) über dem Portal:
    // Giebelschrägen + Zwickel-Füllung NUR oberhalb des Spitzbogens (lässt das Trichterportal komplett offen!)
    const gw = w + outerPad * 2.2;
    const gh = opts.gableH ?? Math.max(1.55, w * 0.78);
    const gBaseY = h - archH * 0.58;
    const spandrelBaseY = h + outerPad * 0.65;
    if (gBaseY + gh > spandrelBaseY + 0.15) {
      const fracSpan = (spandrelBaseY - gBaseY) / gh;
      const spanHalfW = gw * 0.5 * (1 - fracSpan);
      const spTri = new THREE.Shape();
      spTri.moveTo(-spanHalfW, 0);
      spTri.lineTo(spanHalfW, 0);
      spTri.lineTo(0, (gBaseY + gh) - spandrelBaseY);
      spTri.closePath();
      const spGeo = new THREE.ExtrudeGeometry(spTri, { depth: 0.16, bevelEnabled: false });
      applyTriplanarUV(spGeo, 1.5);
      this.place(g, spGeo, wm, { y: spandrelBaseY, z: depth * 0.74, baseDark: 0.82, topDark: 0.94 });
    }

    // Kräftige Giebelschrägen + Krabben + Zier-Okulus + Kreuzblume
    const slopeLen = Math.hypot(gw * 0.5, gh);
    const slopeAng = Math.atan2(gh, gw * 0.5);
    for (const sx of [-1, 1] as const) {
      const rake = new THREE.BoxGeometry(slopeLen + 0.14, 0.18, 0.28);
      applyWorldBoxUV(rake, slopeLen, 0.18, 0.28, 1.5);
      this.place(g, rake, tm, {
        x: sx * (gw * 0.25),
        y: gBaseY + gh * 0.5 + 0.04,
        z: depth * 0.86,
        rz: -sx * slopeAng,
        baseDark: 0.92,
      });
      for (let c = 1; c <= 3; c++) {
        const frac = c / 4;
        this.box(g, 0.11, 0.13, 0.11, tm, {
          x: sx * (gw * 0.5 * (1 - frac)),
          y: gBaseY + gh * frac + 0.14,
          z: depth * 0.88,
          rz: -sx * 0.36,
          baseDark: 0.96,
        });
      }
    }
    const ocuY = Math.max(h + outerPad * 0.92, gBaseY + gh * 0.65);
    if (ocuY < gBaseY + gh - 0.30) {
      const ocuR = Math.min(0.24, (gBaseY + gh - ocuY) * 0.42);
      this.place(g, new THREE.TorusGeometry(ocuR, 0.044, 4, 8), tm, { y: ocuY, z: depth * 0.90, baseDark: 0.94 });
    }
    this.cyl(g, 0.03, 0.085, 0.36, 5, tm, { y: gBaseY + gh + 0.04, z: depth * 0.86, baseDark: 0.96 });
    this.box(g, 0.28, 0.08, 0.08, tm, { y: gBaseY + gh + 0.26, z: depth * 0.86, baseDark: 0.98 });

    return g;
  }

  /**
   * Gotische Maßwerk-Rosette (`gothicRoseWindow`):
   * Tiefes rundes Maßwerkfenster mit 12 radialen Speichen, Innen-/Mittel-/Außenring,
   * 12 umlaufenden Maßwerk-Blüten/Dreipass-Ringen, Glasfläche (`glassMat`, in Abschnitt B auf Buntglas umstellbar)
   * und optionalem äußerem Spitzbogen-Rahmen.
   */
  gothicRoseWindow(
    parent: THREE.Object3D,
    opts: {
      radius: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      spokes?: number;
      pointedHood?: boolean;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const R = opts.radius;
    const spokes = opts.spokes ?? 12;
    const tm = opts.trimMat ?? 'limestoneTrim';
    const gm = opts.glassMat ?? 'glassDom';

    // Zurückgesetzte Glasscheibe
    this.place(g, new THREE.CircleGeometry(R * 0.96, 16), gm, { z: 0.02, shadow: false, baseDark: 0.94 });

    // Kräftige tief gestufte Steinringe (Gewände)
    this.place(g, new THREE.TorusGeometry(R * 1.04, R * 0.11, 4, 14), tm, { z: 0.18, baseDark: 0.82, topDark: 0.98 });
    this.place(g, new THREE.TorusGeometry(R * 0.93, R * 0.065, 3, 14), tm, { z: 0.11, baseDark: 0.88 });
    this.place(g, new THREE.TorusGeometry(R * 0.58, R * 0.036, 3, 12), tm, { z: 0.09, baseDark: 0.92 });
    this.place(g, new THREE.TorusGeometry(R * 0.24, R * 0.044, 3, 8), tm, { z: 0.10, baseDark: 0.94 });

    // Radiale Maßwerk-Speichen (je Paar über den Durchmesser)
    const spokeW = Math.max(0.036, R * 0.036);
    const halfSpokes = Math.max(4, Math.floor(spokes / 2));
    for (let i = 0; i < halfSpokes; i++) {
      const a = (i / halfSpokes) * Math.PI;
      const spoke = new THREE.BoxGeometry(spokeW, R * 1.84, 0.075);
      this.place(g, spoke, tm, { z: 0.08, rz: a, baseDark: 0.92 });
    }

    // Äußerer Kranz aus Maßwerk-Medaillons (Blattbögen / Vierpässe zwischen den Speichen)
    const petalR = R * 0.115;
    const petalDist = R * 0.76;
    for (let i = 0; i < spokes; i++) {
      const a = ((i + 0.5) / spokes) * Math.PI * 2;
      this.place(g, new THREE.TorusGeometry(petalR, R * 0.024, 3, 5), tm, {
        x: Math.cos(a) * petalDist,
        y: Math.sin(a) * petalDist,
        z: 0.09,
        baseDark: 0.93,
      });
    }

    // Optionaler gotischer Spitzbogen-Überfangbogen über der Rosette (typisch für Reims / Westfassaden)
    if (opts.pointedHood) {
      const hoodGeo = this.pointedArchFrameGeo(R * 2.16, R * 2.55, R * 1.25, R * 0.12, 0.24, 3);
      this.place(g, hoodGeo, tm, { y: -R * 1.08, z: 0.06, baseDark: 0.86, topDark: 0.98 });
    }

    return g;
  }

  /**
   * Gotische Königsgalerie (`kingGallery`):
   * Waagerechte Reihe schlanker Spitzbogen-Nischen mit Säulchen, kleinen Wimperg-Giebeln,
   * stilisierten Königsstatuen und optionaler Maßwerk-Balustrade darüber.
   */
  kingGallery(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      count: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      depth?: number;
      withBalustrade?: boolean;
      trimMat?: BauMatKey;
      backMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const count = Math.max(2, opts.count);
    const d = opts.depth ?? 0.34;
    const tm = opts.trimMat ?? 'limestoneTrim';
    const bm = opts.backMat ?? 'ashlar';

    // Unteres Sohlgesims + tief schattierter Nischen-Hintergrund (starke plastische Tiefenwirkung!)
    this.box(g, w + 0.16, 0.16, d + 0.18, tm, { y: 0, z: d * 0.45, uv: 1.5, baseDark: 0.78 });
    this.box(g, w, h, 0.08, bm, { y: 0.14, z: 0.04, uv: 1.6, baseDark: 0.36, topDark: 0.48 });

    const bayW = w / count;
    const colH = h * 0.72;
    const statH = h * 0.56;

    // Trennsäulchen + Nischen-Bögen + Königsstatuen
    for (let i = 0; i <= count; i++) {
      const cx = -w * 0.5 + i * bayW;
      this.box(g, 0.095, colH, 0.11, tm, { x: cx, y: 0.14, z: d * 0.80, baseDark: 0.86, topDark: 0.98 });
      this.cyl(g, 0.015, 0.055, h * 0.30, 4, tm, { x: cx, y: 0.14 + colH, z: d * 0.82, ry: Math.PI / 4, baseDark: 0.94 });
    }

    for (let i = 0; i < count; i++) {
      const bx = -w * 0.5 + (i + 0.5) * bayW;
      const gableW = bayW * 0.94;
      const gableH = h * 0.28;
      const slopeLen = Math.hypot(gableW * 0.5, gableH);
      const slopeAng = Math.atan2(gableH, gableW * 0.5);
      for (const sx of [-1, 1] as const) {
        this.place(g, new THREE.BoxGeometry(slopeLen, 0.065, 0.12), tm, {
          x: bx + sx * gableW * 0.25,
          y: 0.14 + colH + gableH * 0.45,
          z: d * 0.82,
          rz: -sx * slopeAng,
          baseDark: 0.92,
        });
      }
      // Stilisierte Königsstatue in der Nische (hell vor dunklem Hintergrund)
      this.box(g, Math.min(0.16, bayW * 0.36), statH * 0.86, 0.15, tm, { x: bx, y: 0.14, z: d * 0.46, baseDark: 0.84, topDark: 0.96 });
      this.box(g, 0.10, 0.13, 0.10, tm, { x: bx, y: 0.14 + statH * 0.86, z: d * 0.48, baseDark: 0.96 });
    }

    // Oberes Kranzgesims + optionale durchbrochene Maßwerk-Balustrade
    this.box(g, w + 0.20, 0.16, d + 0.22, tm, { y: 0.14 + h, z: d * 0.50, uv: 1.5, baseDark: 0.88, topDark: 1.0 });
    if (opts.withBalustrade) {
      this.gothicBalustrade(g, { w: w + 0.08, h: 0.48, x: 0, y: 0.30 + h, z: d * 0.78, trimMat: tm });
    }

    return g;
  }

  /** Durchbrochene gotische Maßwerk-Balustrade (für Türme, Traufen, Königsgalerie). */
  gothicBalustrade(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h?: number;
      x?: number;
      y: number;
      z?: number;
      ry?: number;
      step?: number;
      trimMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h ?? 0.50;
    const tm = opts.trimMat ?? 'limestoneTrim';

    // Fuß- und Handlauf-Leiste
    this.box(g, w, 0.08, 0.16, tm, { y: 0, baseDark: 0.86 });
    this.box(g, w + 0.04, 0.09, 0.20, tm, { y: h - 0.09, baseDark: 0.94 });

    // Rhythmische schlanke Maßwerk-Stäbe
    const count = Math.max(3, Math.round(w / (opts.step ?? 0.50)));
    const step = w / count;
    for (let i = 0; i <= count; i++) {
      const px = -w * 0.5 + i * step;
      const isEnd = i === 0 || i === count;
      this.box(g, isEnd ? 0.12 : 0.055, h - 0.14, isEnd ? 0.18 : 0.11, tm, { x: px, y: 0.07, baseDark: 0.88, topDark: 0.96 });
    }
    return g;
  }

  /**
   * Durchbrochener gotischer Maßwerkhelm (`tracerySpire`):
   * Achteckiger Übergangs-Tambour mit 8 Spitzbogen-Öffnungen & Wimpergen, 4 schlanke Ecktürmchen (Fialen),
   * hoher durchbrochener 8-eckiger Stein-Maßwerkhelm (8 schräge Eckrippen, Horizontal-Ringe, offenes Rauten-Maßwerk,
   * Krabben entlang aller 8 Rippen) und gotische Kreuzblume an der Spitze.
   * Voll parametrisch & austauschbar für spätere Epochenstufen!
   */
  tracerySpire(
    parent: THREE.Object3D,
    opts: {
      baseSize: number;
      drumH?: number;
      spireH: number;
      x: number;
      y: number;
      z: number;
      tiers?: number;
      cornerPinnacles?: boolean;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const sz = opts.baseSize;
    const drumH = opts.drumH ?? sz * 0.72;
    const spireH = opts.spireH;
    const tiers = Math.max(3, Math.min(6, opts.tiers ?? 5));
    const wm = opts.wallMat ?? 'ashlar';
    const tm = opts.trimMat ?? 'limestoneTrim';

    const octR = sz * 0.47;

    // 1. Achteckiger Übergangs-Tambour mit 8 durchbrochenen Spitzbogen-Fenstern, Eckpfeilern & Wimpergen
    const faceW = 2 * octR * Math.sin(Math.PI / 8);
    const apothem = octR * Math.cos(Math.PI / 8);

    // 8 kräftige achteckige Eckpfeiler
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      this.box(g, 0.24, drumH + 0.24, 0.24, tm, {
        x: Math.sin(a) * octR,
        y: 0,
        z: Math.cos(a) * octR,
        ry: a,
        uv: 1.5,
        baseDark: 0.84,
        topDark: 0.98,
      });
    }
    // 8 schlanke offene Spitzbogen-Wimperge an den 8 Tambour-Flächen (dreieckssparend & luftig durchbrochen!)
    const gblH = drumH * 0.55;
    const gSlopeLen = Math.hypot(faceW * 0.52, gblH);
    const gSlopeAng = Math.atan2(gblH, faceW * 0.52);
    for (let i = 0; i < 8; i++) {
      const a = i * (Math.PI / 4);
      const fg = new THREE.Group();
      fg.position.set(Math.sin(a) * apothem, 0, Math.cos(a) * apothem);
      fg.rotation.y = a;
      g.add(fg);
      // Mittelpfosten + Querriegel (Maßwerk-Lanzette)
      this.box(fg, 0.085, drumH * 0.86, 0.10, tm, { y: 0.12, z: 0.02, baseDark: 0.86 });
      // Steiler offener Wimperg-Giebel über jeder Achteckseite + kleine Kreuzblume
      for (const sx of [-1, 1] as const) {
        this.place(fg, new THREE.BoxGeometry(gSlopeLen, 0.13, 0.16), tm, {
          x: sx * faceW * 0.26,
          y: drumH * 0.62 + gblH * 0.5,
          z: 0.08,
          rz: -sx * gSlopeAng,
          baseDark: 0.92,
        });
      }
      this.cyl(fg, 0.02, 0.065, 0.42, 4, tm, { y: drumH * 0.62 + gblH, z: 0.08, ry: Math.PI / 4, baseDark: 0.96 });
    }
    // Unterer & oberer achteckiger Gesimsring des Tambours
    this.cyl(g, octR + 0.14, octR + 0.16, 0.20, 8, tm, { y: 0, ry: Math.PI / 8, uv: 1.6, baseDark: 0.84 });
    this.cyl(g, octR + 0.18, octR + 0.10, 0.24, 8, tm, { y: drumH - 0.04, ry: Math.PI / 8, uv: 1.6, baseDark: 0.88 });

    // 2. Vier hohe schlanke Ecktürmchen (Fialen) auf den 4 quadratischen Turmecken rund um das Achteck
    if (opts.cornerPinnacles !== false) {
      const cOff = sz * 0.44;
      for (const sx of [-1, 1] as const) {
        for (const szDir of [-1, 1] as const) {
          this.pinnacle(g, {
            x: sx * cOff,
            y: 0,
            z: szDir * cOff,
            w: sz * 0.18,
            shaftH: drumH * 0.92,
            spireH: drumH * 1.15,
            crockets: false,
            mat: tm,
            shaftMat: wm,
          });
        }
      }
    }

    // 3. Durchbrochener 8-eckiger Maßwerkhelm (8 schräge Rippen + Horizontal-Ringe + offenes Maßwerk-Gitter + Krabben)
    const spireY0 = drumH + 0.16;
    const rBot = octR * 0.96;
    const rTop = 0.14;
    const ribVec = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);

    // 8 durchgehende schräge Eckrippen vom Tambour bis zur Spitze
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      const p0 = new THREE.Vector3(Math.sin(a) * rBot, spireY0, Math.cos(a) * rBot);
      const p1 = new THREE.Vector3(Math.sin(a) * rTop, spireY0 + spireH, Math.cos(a) * rTop);
      ribVec.subVectors(p1, p0);
      const len = ribVec.length();
      const ribGeo = new THREE.CylinderGeometry(0.062, 0.145, len, 4);
      ribGeo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, ribVec.clone().normalize()));
      applyTriplanarUV(ribGeo, 1.4);
      this.place(g, ribGeo, tm, {
        x: (p0.x + p1.x) * 0.5,
        y: (p0.y + p1.y) * 0.5,
        z: (p0.z + p1.z) * 0.5,
        baseDark: 0.82,
        topDark: 1.0,
      });

      // Krabben entlang jeder der 8 Rippen
      const crockCount = Math.max(3, Math.round(spireH / 2.90));
      for (let c = 1; c <= crockCount; c++) {
        const t = c / (crockCount + 0.8);
        const cx = THREE.MathUtils.lerp(p0.x, p1.x, t);
        const cy = THREE.MathUtils.lerp(p0.y, p1.y, t);
        const cz = THREE.MathUtils.lerp(p0.z, p1.z, t);
        const cSz = THREE.MathUtils.lerp(0.14, 0.065, t);
        this.box(g, cSz, cSz * 1.1, cSz, tm, {
          x: cx + Math.sin(a) * (cSz * 0.72),
          y: cy,
          z: cz + Math.cos(a) * (cSz * 0.72),
          ry: a,
          rx: -0.35,
          baseDark: 0.94,
        });
      }
    }

    // Horizontal-Ringe & echtes offenes X-/Rauten-Maßwerk zwischen benachbarten Rippen (jede Ebene 8 Felder)
    for (let t = 0; t < tiers; t++) {
      const f0 = t / tiers;
      const f1 = (t + 1) / tiers;
      const y0 = spireY0 + spireH * f0;
      const y1 = spireY0 + spireH * f1;
      const r0 = THREE.MathUtils.lerp(rBot, rTop, f0);
      const r1 = THREE.MathUtils.lerp(rBot, rTop, f1);

      // Profilierter achteckiger Ring auf Höhe y1 (außer ganz an der Spitze)
      if (t < tiers - 1) {
        const ringGeo = new THREE.TorusGeometry(r1 * 0.96, THREE.MathUtils.lerp(0.085, 0.045, f1), 3, 8);
        ringGeo.rotateX(Math.PI / 2);
        ringGeo.rotateY(Math.PI / 8);
        this.place(g, ringGeo, tm, { y: y1, baseDark: 0.86, topDark: 0.98 });
      }

      // Offene diagonale Maßwerk-Streben (Rauten-/Spitzbogen-Gitter) in allen 8 Feldern (nicht im winzigen Spitzenfeld)
      if (t === tiers - 1) continue;
      const strutR = THREE.MathUtils.lerp(0.055, 0.028, (f0 + f1) * 0.5);
      for (let i = 0; i < 8; i++) {
        const a0 = (i + 0.5) * (Math.PI / 4);
        const a1 = (i + 1.5) * (Math.PI / 4);
        const aMid = (a0 + a1) * 0.5;
        const botL = new THREE.Vector3(Math.sin(a0) * r0, y0, Math.cos(a0) * r0);
        const botR = new THREE.Vector3(Math.sin(a1) * r0, y0, Math.cos(a1) * r0);
        const topL = new THREE.Vector3(Math.sin(a0) * r1, y1, Math.cos(a0) * r1);
        const topR = new THREE.Vector3(Math.sin(a1) * r1, y1, Math.cos(a1) * r1);

        for (const [pa, pb] of [[botL, topR], [botR, topL]] as const) {
          ribVec.subVectors(pb, pa);
          const len = ribVec.length();
          if (len < 0.14) continue;
          const sGeo = new THREE.BoxGeometry(strutR * 1.65, len, strutR * 1.65);
          sGeo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, ribVec.clone().normalize()));
          this.place(g, sGeo, tm, {
            x: (pa.x + pb.x) * 0.5,
            y: (pa.y + pb.y) * 0.5,
            z: (pa.z + pb.z) * 0.5,
            baseDark: 0.88,
          });
        }

        // Maßwerk-Vierpass-Ring in der untersten, größten Ebene (plastisch & dreieckssparend)
        if (t === 0) {
          const midR = (r0 + r1) * 0.5 * Math.cos(Math.PI / 8);
          const midY = (y0 + y1) * 0.5;
          const ringRad = Math.max(0.09, (r0 + r1) * 0.135);
          const slopeTilt = Math.atan2(rBot - rTop, spireH);
          const quat = new THREE.TorusGeometry(ringRad, strutR * 0.85, 3, 5);
          const m = this.place(g, quat, tm, {
            x: Math.sin(aMid) * midR,
            y: midY,
            z: Math.cos(aMid) * midR,
            ry: aMid,
            baseDark: 0.90,
          });
          m.rotateX(-slopeTilt);
        }
      }
    }

    // 4. Gotische Kreuzblume (Finial) an der Spitze des Maßwerkhelms
    const apexY = spireY0 + spireH;
    const finH = Math.max(0.75, sz * 0.28);
    this.cyl(g, 0.05, 0.16, finH * 0.34, 6, tm, { y: apexY - 0.04, baseDark: 0.92 });
    this.box(g, finH * 0.58, finH * 0.14, finH * 0.14, tm, { y: apexY + finH * 0.30, baseDark: 0.96 });
    this.box(g, finH * 0.14, finH * 0.14, finH * 0.58, tm, { y: apexY + finH * 0.30, baseDark: 0.96 });
    this.cyl(g, 0.025, 0.11, finH * 0.60, 6, tm, { y: apexY + finH * 0.36, baseDark: 1.0 });
    this.box(g, finH * 0.36, finH * 0.10, finH * 0.10, tm, { y: apexY + finH * 0.66, baseDark: 1.0 });
    this.box(g, finH * 0.10, finH * 0.10, finH * 0.36, tm, { y: apexY + finH * 0.66, baseDark: 1.0 });

    return g;
  }

  /**
   * Gotischer Vierungs-Dachreiter (`fleche`):
   * Schlanker achteckiger Blei-/Schiefer-Dachreiter über dem Dachkreuz mit offenem Glockengeschoss,
   * 8 winzigen Eck-Fialen/Wimpergen, nadelschlanker Spitze und schlankem Kreuz.
   * Separat aufrufbar & austauschbar für spätere Epochenstufen!
   */
  fleche(
    parent: THREE.Object3D,
    opts: {
      radius?: number;
      baseH?: number;
      lanternH?: number;
      spireH?: number;
      x: number;
      y: number;
      z: number;
      mat?: BauMatKey;
      roofMat?: BauMatKey;
      crossMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const R = opts.radius ?? 0.98;
    const baseH = opts.baseH ?? 1.55;
    const lanternH = opts.lanternH ?? 2.55;
    const spireH = opts.spireH ?? 6.80;
    const lm = opts.mat ?? 'slateLead';
    const rm = opts.roofMat ?? 'slate';
    const cm = opts.crossMat ?? 'slateLead';

    // 1. Achteckiger Blei-Unterbau (schlank & wasserdicht in der Dachkreuzung)
    this.cyl(g, R * 0.94, R * 1.06, baseH, 8, lm, { y: -0.55, ry: Math.PI / 8, uv: 1.5, baseDark: 0.78, topDark: 0.96 });
    const deckY = baseH - 0.55;
    this.cyl(g, R * 1.06, R * 0.96, 0.20, 8, lm, { y: deckY - 0.04, ry: Math.PI / 8, baseDark: 0.92 });

    // 2. Offene achteckige Laterne (8 schlanke Pfeiler + dunkler Innenkern + 8 Mini-Wimperge & Ecktürmchen)
    const lanR = R * 0.86;
    this.cyl(g, lanR * 0.52, lanR * 0.52, lanternH * 0.92, 8, 'iron', { y: deckY + 0.14, ry: Math.PI / 8, baseDark: 0.26 });
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) * (Math.PI / 4);
      this.cyl(g, 0.068, 0.082, lanternH + 0.22, 6, lm, {
        x: Math.sin(a) * lanR,
        y: deckY + 0.12,
        z: Math.cos(a) * lanR,
        baseDark: 0.90,
        topDark: 1.02,
      });
      // Schlanke Eck-Fiale am Rand der Laterne (gotische Krone um den Helmfuß)
      const pinR = lanR * 1.12;
      this.cyl(g, 0.014, 0.092, 1.55, 4, lm, {
        x: Math.sin(a) * pinR,
        y: deckY + lanternH * 0.76,
        z: Math.cos(a) * pinR,
        ry: a,
        baseDark: 0.94,
      });
    }
    const crownY = deckY + lanternH + 0.14;
    this.cyl(g, lanR * 1.16, lanR * 0.96, 0.26, 8, lm, { y: crownY - 0.06, ry: Math.PI / 8, baseDark: 0.90 });

    // 8 kleine steile Ziergiebelchen am Fuß der Nadelspitze
    for (let i = 0; i < 8; i++) {
      const a = i * (Math.PI / 4);
      const gx = Math.sin(a) * (lanR * 0.92);
      const gz = Math.cos(a) * (lanR * 0.92);
      this.cyl(g, 0.018, 0.22, 1.05, 4, lm, { x: gx, y: crownY + 0.14, z: gz, ry: a, baseDark: 0.92 });
    }

    // 3. Nadelschlanke achteckige Schiefer-/Bleispitze + feine Rippen
    const cone = new THREE.CylinderGeometry(0.055, lanR * 0.86, spireH, 8);
    cone.translate(0, spireH * 0.5, 0);
    applyTriplanarUV(cone, 1.6);
    this.place(g, cone, rm, { y: crownY + 0.16, ry: Math.PI / 8, baseDark: 0.84, topDark: 1.02 });
    // Zweite feine Blei-Rippen-Kontur + Knauf + hohes dünnes Kreuz
    const tipY = crownY + 0.16 + spireH;
    this.place(g, new THREE.SphereGeometry(0.13, 8, 6), cm, { y: tipY + 0.06, baseDark: 0.96 });
    this.cyl(g, 0.022, 0.036, 1.25, 6, cm, { y: tipY + 0.12, baseDark: 0.96 });
    this.box(g, 0.56, 0.055, 0.055, cm, { y: tipY + 0.96, baseDark: 0.98 });

    return g;
  }

  /**
   * Gotischer Chorabschluss mit Chorumgang und Kapellenkranz (`chevet`):
   * Hoher polygonaler Chor (bis `eavesY`) mit steilem Facettendach bis `ridgeY`,
   * niedriger Chorumgang (`aisleH`) mit radialem Schiefer-Pultdach und `chapelCount` strahlenförmig
   * angesetzte polygonale Kranzkapellen mit steilen Facettendächern & Mini-Fialen.
   * Orientierung: öffnet sich Richtung `-Z` (hinter `choirEndZ`).
   */
  chevet(
    parent: THREE.Object3D,
    opts: {
      choirW: number;
      choirEndZ: number;
      terraceH: number;
      plinthH: number;
      eavesY: number;
      ridgeY: number;
      aisleH: number;
      aisleRoofTopY: number;
      chapelCount?: number;
      ambW?: number;
      chapelR?: number;
      chapelRoofH?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
      roofMat?: BauMatKey;
      ridgeMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    parent.add(g);

    const wm = opts.wallMat ?? 'ashlar';
    const tm = opts.trimMat ?? 'limestoneTrim';
    const rm = opts.roofMat ?? 'slate';
    const rdm = opts.ridgeMat ?? 'slateLead';
    const wallBaseY = opts.terraceH + opts.plinthH;
    const naveH = opts.eavesY - wallBaseY;
    const cz = opts.choirEndZ;

    // 1. Hoher polygonaler Chor (Achteck-Radius exakt auf halbe Chorbreite abgestimmt)
    const apseR = (opts.choirW * 0.5) / Math.cos(Math.PI / 8);
    this.cyl(g, apseR + 0.16, apseR + 0.22, wallBaseY, 8, tm, { y: 0, z: cz, ry: Math.PI / 8, uv: 2.0, baseDark: 0.74 });
    this.cyl(g, apseR, apseR, naveH, 8, wm, { y: wallBaseY, z: cz, ry: Math.PI / 8, uv: 2.0, baseDark: 0.84, topDark: 0.98 });
    // Mittel- & Traufgesims der hohen Chorapsis
    this.cyl(g, apseR + 0.18, apseR + 0.12, 0.24, 8, tm, { y: opts.aisleRoofTopY, z: cz, ry: Math.PI / 8, uv: 2.0 });
    this.cyl(g, apseR + 0.28, apseR + 0.18, 0.34, 8, tm, { y: opts.eavesY - 0.30, z: cz, ry: Math.PI / 8, uv: 2.0 });

    // Eck-Lisenen an den 4 sichtbaren Kanten der Chorapsis (Richtung -Z)
    for (const cOff of [-3 * Math.PI / 8, -Math.PI / 8, Math.PI / 8, 3 * Math.PI / 8]) {
      const ca = Math.PI + cOff;
      this.box(g, 0.28, naveH, 0.26, tm, {
        x: Math.sin(ca) * (apseR + 0.04),
        y: wallBaseY,
        z: cz + Math.cos(ca) * (apseR + 0.04),
        ry: ca,
        uv: 1.8,
        baseDark: 0.84,
      });
    }

    // Steiles Facetten-Halbkegeldach der hohen Chorapsis (schließt exakt bündig an First `ridgeY` an!)
    this.hipEnd(g, {
      radius: apseR + 0.34,
      h: opts.ridgeY - opts.eavesY + 0.20,
      y: opts.eavesY,
      x: 0,
      z: cz,
      ry: Math.PI,
      facets: 4,
      arc: Math.PI,
      roofMat: rm,
      ridgeMat: rdm,
      uv: 2.2,
    });
    // Kleines Abschluss-Kreuz am Chor-Firstpunkt
    this.cyl(g, 0.025, 0.055, 0.72, 5, rdm, { y: opts.ridgeY + 0.18, z: cz, baseDark: 0.92 });
    this.box(g, 0.34, 0.055, 0.055, rdm, { y: opts.ridgeY + 0.68, z: cz, baseDark: 0.94 });

    // 2. Niedriger Chorumgang (Ambulatory) um die Apsis
    const ambR = apseR + (opts.ambW ?? 1.52);
    this.cyl(g, ambR + 0.16, ambR + 0.22, wallBaseY, 10, tm, { y: 0, z: cz, ry: Math.PI / 10, uv: 2.0, baseDark: 0.74 });
    this.cyl(g, ambR, ambR, opts.aisleH, 10, wm, { y: wallBaseY, z: cz, ry: Math.PI / 10, uv: 2.0, baseDark: 0.84, topDark: 0.96 });
    this.cyl(g, ambR + 0.22, ambR + 0.14, 0.24, 10, tm, { y: wallBaseY + opts.aisleH - 0.18, z: cz, ry: Math.PI / 10, uv: 2.0 });
    // Radial abfallendes Chorumgangs-Dach
    this.hipEnd(g, {
      radius: ambR + 0.28,
      h: (opts.aisleRoofTopY - (wallBaseY + opts.aisleH)) + 1.05,
      y: wallBaseY + opts.aisleH + 0.02,
      x: 0,
      z: cz,
      ry: Math.PI,
      facets: 6,
      arc: Math.PI * 1.15,
      roofMat: rm,
      ridgeMat: rdm,
      uv: 2.2,
    });

    // 3. Strahlenförmiger Kapellenkranz (5 polygonale Kranzkapellen mit steilen Facettendächern)
    const count = opts.chapelCount ?? 5;
    const chapelR = opts.chapelR ?? 1.34;
    const chapelH = opts.aisleH * 0.86;
    const ringR = ambR + chapelR * 0.42;
    for (let i = 0; i < count; i++) {
      const frac = count > 1 ? (i / (count - 1)) - 0.5 : 0;
      const ang = Math.PI + frac * (Math.PI * 0.86); // -77° .. +77° rund um -Z
      const cx = Math.sin(ang) * ringR;
      const czPos = cz + Math.cos(ang) * ringR;

      this.cyl(g, chapelR + 0.14, chapelR + 0.18, wallBaseY, 6, tm, { x: cx, y: 0, z: czPos, ry: ang, uv: 1.8, baseDark: 0.74 });
      this.cyl(g, chapelR, chapelR, chapelH, 6, wm, { x: cx, y: wallBaseY, z: czPos, ry: ang, uv: 1.8, baseDark: 0.84, topDark: 0.96 });
      this.cyl(g, chapelR + 0.18, chapelR + 0.10, 0.20, 6, tm, { x: cx, y: wallBaseY + chapelH - 0.14, z: czPos, ry: ang, uv: 1.8 });

      // Steiles 6-eckiges Schiefer-Zeltdach auf jeder Kranzkapelle + kleine Spitze
      const roofH = opts.chapelRoofH ?? 1.95;
      this.hipEnd(g, {
        radius: chapelR + 0.24,
        h: roofH,
        y: wallBaseY + chapelH + 0.04,
        x: cx,
        z: czPos,
        ry: ang,
        facets: 6,
        arc: Math.PI * 2,
        roofMat: rm,
        ridgeMat: rdm,
        uv: 2.0,
      });
      this.cyl(g, 0.02, 0.055, 0.45, 5, rdm, { x: cx, y: wallBaseY + chapelH + roofH, z: czPos, baseDark: 0.94 });

      // Schlanke Eck-Lisenen an den 3 äußeren Kanten der Kapelle
      for (const off of [-Math.PI / 3, 0, Math.PI / 3]) {
        const ba = ang + off;
        this.box(g, 0.20, chapelH + 0.12, 0.22, tm, {
          x: cx + Math.sin(ba) * (chapelR + 0.04),
          y: wallBaseY,
          z: czPos + Math.cos(ba) * (chapelR + 0.04),
          ry: ba,
          uv: 1.6,
          baseDark: 0.84,
        });
      }
    }

    return g;
  }

  /**
   * Gotisches Lanzettfenster mit Maßwerk (`lancetWindow`):
   * Hoch schlankes Spitzbogenfenster mit profiliertem Gewände, abgeschrägter Sohlbank,
   * feinem 1-, 2- oder 3-bahnigem Steinmaßwerk samt Okulus in der Bogenspitze und
   * exakter 0..1-UV-Buntglasfläche (extrem dreieckssparsam: ~90–130 Dreiecke je Fenster).
   * Wiederverwendbar für Kathedrale, Kloster (E5) & Sanktum (E10).
   */
  lancetWindow(
    parent: THREE.Object3D,
    opts: {
      w: number;
      h: number;
      x: number;
      y: number;
      z: number;
      ry?: number;
      archH?: number;
      depth?: number;
      bays?: 1 | 2 | 3;
      hood?: boolean;
      sill?: boolean;
      trimMat?: BauMatKey;
      glassMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w;
    const h = opts.h;
    const archH = opts.archH ?? Math.min(h * 0.34, w * 0.72);
    const depth = opts.depth ?? 0.22;
    const bays = opts.bays ?? 2;
    const tm = opts.trimMat ?? 'gothicTrim';
    const gm = opts.glassMat ?? 'stainedGlass';
    const springY = Math.max(0.25, h - archH);
    const jambW = Math.max(0.075, w * 0.095);

    // 1. Spitzbogen-Buntglasscheibe (flach mit 0..1-UVs → 6 Dreiecke!)
    const glassGeo = this.pointedArchPlateGeo(w, h, archH, 0.035, 3);
    this.place(g, glassGeo, gm, { z: 0.01, shadow: false, baseDark: 0.94, topDark: 1.0 });

    // 2. Sohlbank & seitliche Profil-Gewände bis zum Bogenansatz (mit leichtem Regen-AO unter der Sohlbank)
    if (opts.sill !== false) {
      this.box(g, w + jambW * 2.5, 0.10, depth + 0.10, tm, { y: -0.07, z: depth * 0.45, uv: 1.4, baseDark: 0.74, topDark: 0.94 });
    }
    for (const sx of [-1, 1] as const) {
      this.box(g, jambW, springY + 0.04, depth, tm, {
        x: sx * (w * 0.5 + jambW * 0.42),
        y: 0,
        z: depth * 0.48,
        uv: 1.4,
        baseDark: 0.80,
        topDark: 0.96,
      });
    }

    // 3. Kräftige gotische Spitzbogen-Archivolte & Verdachung (2 klare spitz zulaufende Profil-Schenkel = 24 Dreiecke!)
    const hwArch = w * 0.5 + jambW * 0.90;
    const apexY = h + jambW * 0.72;
    const archStartY = springY - jambW * 0.15;
    const slLen = Math.hypot(hwArch, apexY - archStartY);
    const slAng = Math.atan2(apexY - archStartY, hwArch);
    const hoodBoost = opts.hood !== false ? 0.06 : 0;
    for (const sx of [-1, 1] as const) {
      this.place(g, new THREE.BoxGeometry(slLen + jambW * 0.35, jambW * 1.15, depth + hoodBoost), tm, {
        x: sx * (hwArch * 0.5),
        y: (archStartY + apexY) * 0.5,
        z: depth * 0.48 + hoodBoost * 0.4,
        rz: -sx * slAng,
        baseDark: 0.84,
        topDark: 0.98,
      });
    }

    // 4. Inneres gotisches Stein-Maßwerk (Pfosten, Lanzett-Gabelung & plastische Maßwerk-Raute im Bogenfeld = ~48 Dreiecke)
    const mulW = Math.max(0.044, w * 0.055);
    const mulD = 0.085;
    if (bays === 1) {
      this.box(g, w * 0.92, mulW * 0.88, mulD * 0.8, tm, { y: springY * 0.54, z: 0.06, baseDark: 0.88 });
      this.box(g, mulW * 0.9, h * 0.92, mulD * 0.8, tm, { y: 0.04, z: 0.06, baseDark: 0.88 });
    } else {
      for (let b = 1; b < bays; b++) {
        const mx = -w * 0.5 + (b / bays) * w;
        const mH = springY + archH * (bays === 2 ? 0.34 : 0.26);
        this.box(g, mulW, mH, mulD, tm, { x: mx, y: 0, z: 0.07, baseDark: 0.86, topDark: 0.96 });
      }
      // Y-förmiges Maßwerk in der Spitzbogen-Krone (2 schräge Lanzett-Zungen + rautenförmiges Maßwerk-Auge)
      const forkY0 = springY + archH * 0.05;
      const forkY1 = springY + archH * 0.52;
      const forkX = w * 0.38;
      const forkLen = Math.hypot(forkX, forkY1 - forkY0);
      const forkAng = Math.atan2(forkY1 - forkY0, forkX);
      for (const sx of [-1, 1] as const) {
        this.place(g, new THREE.BoxGeometry(forkLen, mulW * 0.85, mulD * 0.85), tm, {
          x: sx * (forkX * 0.5),
          y: (forkY0 + forkY1) * 0.5,
          z: 0.07,
          rz: sx * forkAng,
          baseDark: 0.90,
        });
      }
      // Plastisches rautenförmiges Maßwerk-Auge (Vierpass-Rahmen) in der Spitze
      const eyeSz = Math.min(w * 0.24, archH * 0.30);
      if (eyeSz >= 0.11) {
        this.place(g, new THREE.BoxGeometry(eyeSz, eyeSz, mulD), tm, {
          y: springY + archH * 0.56,
          z: 0.075,
          rz: Math.PI / 4,
          baseDark: 0.92,
        });
      }
    }

    return g;
  }

  /**
   * Gotischer Wasserspeier (`gargoyle`):
   * Kompakte auskragende steinerne Konsole mit vorgestreckter Speierrinne & Flügelkontur (~36 Dreiecke).
   * Zeigt lokal nach `+Z`.
   */
  gargoyle(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      ry?: number;
      scale?: number;
      mat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    const sc = opts.scale ?? 1.0;
    if (sc !== 1) g.scale.setScalar(sc);
    parent.add(g);

    const m = opts.mat ?? 'gothicTrim';
    // Wandkonsole
    this.box(g, 0.20, 0.20, 0.22, m, { y: -0.15, z: 0.09, baseDark: 0.70, topDark: 0.90 });
    // Gestreckter Chimären-Leib / Speierrinne (kompakt & leicht abwärts geneigt)
    this.place(g, new THREE.BoxGeometry(0.13, 0.12, 0.62), m, { y: -0.02, z: 0.34, rx: 0.16, baseDark: 0.78, topDark: 0.96 });
    // Quer-Flügelprofil oben auf dem Rücken
    this.place(g, new THREE.BoxGeometry(0.32, 0.16, 0.16), m, { y: 0.07, z: 0.28, rx: -0.28, baseDark: 0.84, topDark: 0.98 });
    return g;
  }

  /**
   * Gotisches Strebewerk-Joch (`flyingButtress`):
   * Zweistufig abgetreppter äußerer Strebepfeiler mit Wasserschlägen, hohe Fiale mit Kreuzblume,
   * 1 oder 2 offene geschwungene Strebebögen hinauf zum Obergaden (inkl. schräger Abdeckrinne & optionalen
   * Maßwerk-Stützen) sowie optionaler Wasserspeier am Pfeilerkopf.
   *
   * Lokale Achsen: `z = 0` = Obergadenwand, `+Z` zeigt nach außen; `z = span` = Innenseite des äußeren Strebepfeilers.
   */
  flyingButtress(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      ry?: number;
      /** Freie Spannweite zwischen Obergadenwand (z=0) und innerer Kante des äußeren Strebepfeilers. */
      span: number;
      pierW?: number;
      pierD?: number;
      pierH: number;
      /** Ansatzhöhe des oberen Strebebogens außen am Pfeiler (relativ zu `y`). */
      archLowY: number;
      /** Anschlusshöhe des oberen Strebebogens innen am Obergaden (relativ zu `y`). */
      archHighY: number;
      /** Doppelte Strebebögen übereinander (Hochgotik, wie in der Vorlage). */
      doubleTier?: boolean;
      tierDrop?: number;
      pinnacle?: boolean;
      pinnacleShaftH?: number;
      pinnacleSpireH?: number;
      gargoyle?: boolean;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const span = opts.span;
    const pierW = opts.pierW ?? 0.56;
    const pierD = opts.pierD ?? 1.12;
    const pierH = opts.pierH;
    const wm = opts.wallMat ?? 'gothicStone';
    const tm = opts.trimMat ?? 'gothicTrim';
    const pierCenterZ = span + pierD * 0.5;

    // 1. Zweistufig abgetreppter äußerer Strebepfeiler (kräftiger Fuß → Wasserschlag → schlanker oberer Schaft)
    const lowerH = Math.min(pierH * 0.56, opts.archLowY - 0.55);
    const upperH = Math.max(1.2, pierH - lowerH);
    const upperD = pierD * 0.72;
    const upperCenterZ = span + upperD * 0.5;

    // Fundament-Sockel + unterer breiter Pfeiler
    this.box(g, pierW + 0.16, 0.52, pierD + 0.16, tm, { y: -0.42, z: pierCenterZ, uv: 1.6, baseDark: 0.68 });
    this.box(g, pierW, lowerH, pierD, wm, { y: 0, z: pierCenterZ, uv: 1.8, baseDark: 0.72, topDark: 0.88 });
    // Gesims & abgeschrägter Wasserschlag (Pultkappe) an der Abtreppung
    this.box(g, pierW + 0.14, 0.14, pierD + 0.12, tm, { y: lowerH - 0.06, z: pierCenterZ, uv: 1.5, baseDark: 0.76, topDark: 0.94 });
    const stepD = pierD - upperD;
    if (stepD > 0.08) {
      const capLen = Math.hypot(stepD + 0.06, 0.42);
      const capAng = Math.atan2(0.42, stepD + 0.06);
      this.place(g, new THREE.BoxGeometry(pierW + 0.06, 0.12, capLen), tm, {
        y: lowerH + 0.22,
        z: span + upperD + stepD * 0.5,
        rx: capAng,
        baseDark: 0.82,
        topDark: 0.96,
      });
    }
    // Oberer schlankerer Strebepfeiler (ragt hoch über das Seitenschiffdach hinaus)
    this.box(g, pierW * 0.90, upperH, upperD, wm, {
      y: lowerH,
      z: upperCenterZ,
      uv: 1.8,
      baseDark: 0.78,
      topDark: 0.90,
    });
    // Auskragendes Pfeilerkopf-Gesims
    this.box(g, pierW + 0.14, 0.18, upperD + 0.16, tm, {
      y: pierH - 0.12,
      z: upperCenterZ,
      uv: 1.5,
      baseDark: 0.84,
      topDark: 0.98,
    });

    // 2. Hohe gotische Fiale mit Kreuzblume auf dem Pfeilerkopf
    if (opts.pinnacle !== false) {
      this.pinnacle(g, {
        x: 0,
        y: pierH + 0.04,
        z: upperCenterZ,
        w: Math.min(pierW * 0.76, upperD * 0.64),
        shaftH: opts.pinnacleShaftH ?? 1.45,
        spireH: opts.pinnacleSpireH ?? 2.35,
        crockets: false,
        compact: true,
        mat: tm,
        shaftMat: wm,
      });
    }

    // 3. Kräftige Wandvorlage (Widerlager) innen am Obergaden (z = 0)
    const abutmentY0 = Math.max(0, (opts.doubleTier ? opts.archLowY - (opts.tierDrop ?? 1.40) : opts.archLowY) - 0.8);
    const abutmentH = Math.max(1.2, opts.archHighY - abutmentY0 + 0.45);
    this.box(g, pierW * 0.66, abutmentH, 0.26, tm, { y: abutmentY0, z: 0.08, uv: 1.6, baseDark: 0.80, topDark: 0.96 });

    // 4. Hilfsfunktion für einen geschwungenen, offenen Strebebogen (2–3 Bogen-Segmente + gerade Abdeckrinne)
    const addArchTier = (yOuter: number, yInner: number, thick: number, withCap: boolean, segs = 3) => {
      const zOut = span + 0.08;
      const zIn = 0.02;
      const archLift = Math.min(0.46, span * 0.20);
      const pts: Array<[number, number]> = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs; // 0 = innen (Obergaden), 1 = außen (Strebepfeiler)
        const pz = THREE.MathUtils.lerp(zIn, zOut, t);
        // Echte leichte gotische Bogenwölbung (höher in der Bogenmitte!)
        const py = THREE.MathUtils.lerp(yInner, yOuter, t) + Math.sin(t * Math.PI) * archLift;
        pts.push([pz, py]);
      }
      const archW = pierW * 0.56;
      for (let i = 0; i < segs; i++) {
        const [z0, y0] = pts[i];
        const [z1, y1] = pts[i + 1];
        const dz = z1 - z0;
        const dy = y1 - y0;
        const len = Math.hypot(dz, dy);
        const ang = Math.atan2(-dy, dz); // Rotation um X: +Z nach unten kippen wenn dy < 0
        this.place(g, new THREE.BoxGeometry(archW, thick, len + 0.06), tm, {
          y: (y0 + y1) * 0.5,
          z: (z0 + z1) * 0.5,
          rx: ang,
          baseDark: 0.76,
          topDark: 0.96,
        });
      }
      // Gerade schräge Abdeck-Wasserrinne oben auf dem Schwibbogen (leitet Regenwasser nach außen zum Wasserspeier!)
      if (withCap) {
        const capYIn = yInner + thick * 0.72 + archLift * 0.45;
        const capYOut = yOuter + thick * 0.65;
        const capDz = zOut - zIn;
        const capDy = capYOut - capYIn;
        const capLen = Math.hypot(capDz, capDy);
        const capAng = Math.atan2(-capDy, capDz);
        this.place(g, new THREE.BoxGeometry(archW + 0.08, 0.13, capLen + 0.10), tm, {
          y: (capYIn + capYOut) * 0.5,
          z: (zIn + zOut) * 0.5,
          rx: capAng,
          baseDark: 0.86,
          topDark: 0.98,
        });
      }
    };

    // Oberer Haupt-Strebebogen (mit schräger Abdeckrinne)
    addArchTier(opts.archLowY, opts.archHighY, 0.24, true, 3);

    // Optional zweiter Strebebogen darunter + 2 schlanke vertikale Maßwerk-Säulchen dazwischen (Hochgotik!)
    if (opts.doubleTier) {
      const drop = opts.tierDrop ?? 1.38;
      const lowOutY = opts.archLowY - drop;
      const lowInY = opts.archHighY - drop;
      addArchTier(lowOutY, lowInY, 0.20, false, 2);

      // Schlanke mittlere Maßwerk-Stütze zwischen unterem und oberem Schwibbogen (offenes Spandrel)
      const archLift = Math.min(0.46, span * 0.20);
      const t = 0.50;
      const sz = THREE.MathUtils.lerp(0.02, span + 0.08, t);
      const lift = Math.sin(t * Math.PI) * archLift;
      const yBot = THREE.MathUtils.lerp(lowInY, lowOutY, t) + lift;
      const yTop = THREE.MathUtils.lerp(opts.archHighY, opts.archLowY, t) + lift;
      this.box(g, 0.13, Math.max(0.4, yTop - yBot), 0.13, tm, {
        y: yBot,
        z: sz,
        baseDark: 0.82,
        topDark: 0.96,
      });
    }

    // 5. Optionaler gotischer Wasserspeier außen am Pfeilerkopf (Entwässerung der Strebebogen-Rinne)
    if (opts.gargoyle) {
      this.gargoyle(g, {
        x: 0,
        y: pierH - 0.18,
        z: span + upperD - 0.02,
        scale: 0.78,
        mat: tm,
      });
    }

    return g;
  }

  /**
   * Gotisches Marktkreuz / Tabernakel-Hochkreuz (`gothicMarketCross`):
   * Gestufter achteckiger Steinsockel, gotisches Nischen-Postament mit 4 Eck-Strebepfeilern & Fialen,
   * schlanker Maßwerk-Turmhelm und krönendes Steinkreuz (wiederverwendbar für Kathedralplatz, Kloster & Marktplatz).
   */
  gothicMarketCross(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y: number;
      z: number;
      scale?: number;
      wallMat?: BauMatKey;
      trimMat?: BauMatKey;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    const sc = opts.scale ?? 1.0;
    if (sc !== 1) g.scale.setScalar(sc);
    parent.add(g);

    const wm = opts.wallMat ?? 'gothicStone';
    const tm = opts.trimMat ?? 'gothicTrim';

    // 1. Dreistufiger achteckiger Stufen-Sockel (mit deutlicher Stufen-Schattierung wie in der Kathedral-Vorlage)
    this.cyl(g, 1.18, 1.24, 0.16, 8, tm, { y: 0, ry: Math.PI / 8, uv: 1.8, baseDark: 0.68, topDark: 0.94 });
    this.cyl(g, 0.92, 0.96, 0.18, 8, wm, { y: 0.16, ry: Math.PI / 8, uv: 1.8, baseDark: 0.72, topDark: 0.94 });
    this.cyl(g, 0.64, 0.68, 0.22, 8, tm, { y: 0.34, ry: Math.PI / 8, uv: 1.6, baseDark: 0.74, topDark: 0.96 });

    // 2. Gotischer Schaft & offener Tabernakel-Aufbau mit 4 Eck-Strebepfeilern & kleinen Fialen
    const pedY = 0.56;
    this.cyl(g, 0.38, 0.44, 0.92, 8, wm, { y: pedY, ry: Math.PI / 8, uv: 1.5, baseDark: 0.72, topDark: 0.94 });
    this.cyl(g, 0.48, 0.44, 0.12, 8, tm, { y: pedY + 0.90, ry: Math.PI / 8, uv: 1.4, baseDark: 0.84, topDark: 0.98 });

    const tabY = pedY + 1.02;
    const tabH = 1.12;
    // Dunkel schattierter Tabernakel-Kern + 4 helle Eckpfeilerchen mit Mini-Fialen (starkes Tiefenrelief!)
    this.cyl(g, 0.19, 0.22, tabH, 6, wm, { y: tabY, uv: 1.4, baseDark: 0.52, topDark: 0.66 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const px = Math.sin(a) * 0.34;
      const pz = Math.cos(a) * 0.34;
      this.box(g, 0.11, tabH + 0.14, 0.11, tm, { x: px, y: tabY, z: pz, ry: a, baseDark: 0.82, topDark: 0.98 });
      this.cyl(g, 0.014, 0.075, 0.44, 4, tm, { x: px, y: tabY + tabH + 0.14, z: pz, ry: a, baseDark: 0.90, topDark: 1.0 });
    }
    // Tabernakel-Kranzgesims & 4 steile Wimperg-Giebelchen
    const crownY = tabY + tabH;
    this.cyl(g, 0.42, 0.38, 0.12, 8, tm, { y: crownY, ry: Math.PI / 8, baseDark: 0.86, topDark: 0.98 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      this.cyl(g, 0.015, 0.18, 0.48, 3, tm, {
        x: Math.sin(a) * 0.28,
        y: crownY + 0.08,
        z: Math.cos(a) * 0.28,
        ry: a,
        baseDark: 0.86,
        topDark: 0.98,
      });
    }

    // 3. Schlanke gotische Fialenspitze & krönendes Steinkreuz
    const spireY = crownY + 0.10;
    this.cyl(g, 0.032, 0.30, 1.78, 6, tm, { y: spireY, uv: 1.4, baseDark: 0.84, topDark: 1.0 });
    const crossY = spireY + 1.74;
    this.box(g, 0.068, 0.56, 0.068, tm, { y: crossY, baseDark: 0.90, topDark: 1.0 });
    this.box(g, 0.34, 0.068, 0.068, tm, { y: crossY + 0.32, baseDark: 0.92, topDark: 1.0 });
    return g;
  }

  /**
   * Parametrische Kirchenglocken-Geometrie (`churchBellGeo`):
   * Klassisches gotisches Glockenprofil (Krone, Schulter, Flanke, ausladender Schlagring) +
   * dunkles Holzjoch & Klöppel, verschmolzen zu EINER BufferGeometry mit Vertex-Farben.
   * Drehpunkt liegt oben an der Joch-Achse (`y = 0`), Glocke hängt nach `-Y` → direkt schwingbar!
   */
  churchBellGeo(radius = 0.28, height = 0.56, segments = 7): THREE.BufferGeometry {
    const parts: THREE.BufferGeometry[] = [];
    const paint = (g: THREE.BufferGeometry, hex: number, bottomDark = 0.82) => {
      const nonIdx = g.index ? g.toNonIndexed() : g;
      if (nonIdx !== g) g.dispose();
      const pos = nonIdx.getAttribute('position');
      const col = new Float32Array(pos.count * 3);
      const base = new THREE.Color(hex);
      const tmp = new THREE.Color();
      let minY = Infinity;
      let maxY = -Infinity;
      for (let i = 0; i < pos.count; i++) {
        const py = pos.getY(i);
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
      const span = Math.max(0.01, maxY - minY);
      for (let i = 0; i < pos.count; i++) {
        const frac = (pos.getY(i) - minY) / span;
        tmp.copy(base).multiplyScalar(bottomDark + (1 - bottomDark) * frac);
        col[i * 3] = tmp.r;
        col[i * 3 + 1] = tmp.g;
        col[i * 3 + 2] = tmp.b;
      }
      nonIdx.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return nonIdx;
    };

    // 1. Bronzeglocke als Drehkörper (hängt unter dem Joch von y = -0.08 bis y = -0.08 - height)
    const yTop = -height * 0.14;
    const pts = [
      new THREE.Vector2(radius * 0.06, yTop),
      new THREE.Vector2(radius * 0.44, yTop - height * 0.12),
      new THREE.Vector2(radius * 0.56, yTop - height * 0.45),
      new THREE.Vector2(radius * 0.72, yTop - height * 0.76),
      new THREE.Vector2(radius * 1.00, yTop - height * 0.96),
      new THREE.Vector2(radius * 0.86, yTop - height * 1.00),
    ];
    const bell = new THREE.LatheGeometry(pts, segments);
    parts.push(paint(bell, 0xe8b956, 0.78));

    // 2. Kräftiges dunkles Eichenholz-Glockenjoch oben an der Drehachse (y = 0)
    const yoke = new THREE.BoxGeometry(radius * 2.15, height * 0.22, radius * 0.52);
    parts.push(paint(yoke, 0x4c3724, 0.82));

    // 3. Eiserner Klöppel knapp unterhalb des Schlagrings sichtbar
    const clapper = new THREE.BoxGeometry(radius * 0.26, height * 0.26, radius * 0.26);
    clapper.translate(0, yTop - height * 1.02, 0);
    parts.push(paint(clapper, 0x2e2a26, 0.86));

    const merged = mergeGeometries(parts, false)!;
    for (const p of parts) p.dispose();
    return merged;
  }

  // ── Epoche 1 (Urzeit): Wiederverwendbare Naturholz-, Fell-, Lager- & Waffen-Bauteile ──

  /** Setzt eine gerade Holzstange exakt von `a` nach `b` (z. B. Dreibein, Schrägstützen, Gestell-Streben). */
  poleBetween(
    parent: THREE.Object3D,
    a: [number, number, number],
    b: [number, number, number],
    rBot: number,
    rTop: number,
    matKey: BauMatKey = 'bark',
    opts: { seg?: number; uv?: number; baseDark?: number; topDark?: number; tint?: number; brighten?: number; shadow?: boolean } = {},
  ): THREE.Mesh {
    const vA = new THREE.Vector3(a[0], a[1], a[2]);
    const vB = new THREE.Vector3(b[0], b[1], b[2]);
    const dir = vB.clone().sub(vA);
    const len = Math.max(0.02, dir.length());
    const seg = opts.seg ?? 6;
    const g = new THREE.CylinderGeometry(rTop, rBot, len, seg);
    const uv = g.getAttribute('uv');
    const tile = opts.uv ?? 1.1;
    for (let i = 0; i < uv.count; i++) {
      uv.setY(i, (uv.getY(i) * len) / tile);
    }
    uv.needsUpdate = true;
    const mid = vA.clone().addScaledVector(dir, 0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    g.applyQuaternion(quat);
    g.translate(mid.x, mid.y, mid.z);
    return this.place(parent, g, matKey, {
      baseDark: opts.baseDark ?? 0.78,
      topDark: opts.topDark ?? 1.0,
      tint: opts.tint,
      brighten: opts.brighten,
      shadow: opts.shadow,
    });
  }

  /** Setzt einen gebogenen Naturast / eine Birkenstange entlang mehrerer 3D-Punkte. */
  bentPole(
    parent: THREE.Object3D,
    pts: Array<[number, number, number]>,
    radius: number,
    matKey: BauMatKey = 'birchBark',
    opts: { tubularSeg?: number; radialSeg?: number; baseDark?: number; topDark?: number; tint?: number } = {},
  ): THREE.Mesh {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const g = new THREE.TubeGeometry(curve, opts.tubularSeg ?? 10, radius, opts.radialSeg ?? 5, false);
    applyTriplanarUV(g, 0.75);
    return this.place(parent, g, matKey, {
      baseDark: opts.baseDark ?? 0.78,
      topDark: opts.topDark ?? 1.02,
      tint: opts.tint,
    });
  }

  /** Naturbelassener Sitz-Baumstamm (ohne gesägte Kanten, mit rauen Bruchenden und kleinen Haltepflöcken). */
  sittingLog(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; len?: number; r?: number; ry?: number; pegs?: boolean; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const len = opts.len ?? 1.28;
    const r = opts.r ?? 0.165;
    const s = opts.seed ?? 7;

    // Rinden-Stamm leicht unregelmäßig
    const body = new THREE.CylinderGeometry(r * 0.94, r * 1.06, len, 8, 3);
    const pos = body.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const py = pos.getY(i);
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const endFrac = Math.abs(py) / (len * 0.5);
      const ang = Math.atan2(pz, px);
      const wob = 1 + Math.sin(ang * 3 + py * 4 + s) * 0.06;
      // Ausgefranste Bruchenden statt glatter Sägeschnitte
      const jag = endFrac > 0.92 ? (hash01(Math.round(ang * 10) + s) - 0.5) * 0.10 : 0;
      pos.setXYZ(i, px * wob, py + Math.sign(py) * jag, pz * wob);
    }
    body.computeVertexNormals();
    body.rotateZ(Math.PI / 2);
    applyTriplanarUV(body, 0.95);
    this.place(g, body, 'bark', { y: r * 0.86, baseDark: 0.84, topDark: 1.12, brighten: 1.18 });

    // Helle Holz-Bruchstellen an beiden Enden
    for (const sx of [-1, 1] as const) {
      const cap = new THREE.CylinderGeometry(r * 0.76, r * 0.84, 0.06, 7);
      cap.rotateZ(Math.PI / 2);
      this.place(g, cap, 'woodCut', { x: sx * (len * 0.48), y: r * 0.86, baseDark: 0.84, brighten: 1.08 });
    }

    // Kleine Haltepflöcke, damit der Stamm nicht wegrollt
    if (opts.pegs !== false) {
      for (const sx of [-1, 1] as const) {
        this.cyl(g, 0.032, 0.038, r * 1.45, 5, 'bark', { x: sx * (len * 0.34), z: r * 0.98, rz: -sx * 0.08 });
        this.cyl(g, 0.032, 0.038, r * 1.45, 5, 'bark', { x: sx * (len * 0.34), z: -r * 0.98, rz: sx * 0.08 });
      }
    }
    return g;
  }

  /** Flacher, unbehauener Sitz-Feldstein. */
  sittingStone(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; rx?: number; ry?: number; r?: number; h?: number; seed?: number },
  ): THREE.Mesh {
    const r = opts.r ?? 0.36;
    const h = opts.h ?? 0.24;
    const s = opts.seed ?? 13;
    const rock = new THREE.DodecahedronGeometry(r, 0);
    const pos = rock.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const k = 0.88 + hash01(i * 17 + s) * 0.22;
      // Oberseite leicht abflachen zum Sitzen
      const yy = y > 0 ? Math.min(y * (h / r) * 0.78, h * 0.56) : y * (h / r) * 0.65;
      pos.setXYZ(i, x * k * 1.15, yy, z * k * 0.92);
    }
    rock.computeVertexNormals();
    applyTriplanarUV(rock, 0.75);
    return this.place(parent, rock, 'fieldstone', {
      x: opts.x,
      y: (opts.y ?? 0) + h * 0.44,
      z: opts.z,
      ry: opts.ry ?? hash01(s) * Math.PI,
      baseDark: 0.80,
      topDark: 1.08,
      brighten: 1.16,
    });
  }

  /** Urzeit-Holz-Dreibein über einer Feuerstelle mit Seilwicklung oben und angehängtem Bratspieß. */
  cookingTripod(
    parent: THREE.Object3D,
    opts: { x?: number; y?: number; z?: number; radius?: number; height?: number; ry?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const r = opts.radius ?? 1.08;
    const h = opts.height ?? 1.95;
    const knotY = h * 0.80;

    // 3 schräge raue Stangen (vorn-links, vorn-rechts, hinten-mitte), kreuzen sich bei knotY und ragen darüber hinaus
    const angles = [Math.PI * 0.74, Math.PI * 0.26, -Math.PI * 0.50];
    const feet: Array<[number, number, number]> = angles.map((a) => [Math.cos(a) * r, -0.04, Math.sin(a) * r]);
    for (let i = 0; i < 3; i++) {
      const [fx, fy, fz] = feet[i];
      const topX = -fx * 0.26;
      const topZ = -fz * 0.26;
      this.poleBetween(g, [fx, fy, fz], [topX, h * (0.98 + (i % 2) * 0.05), topZ], 0.056, 0.040, 'woodCut', {
        seg: 6,
        tint: 0xb69e82,
        baseDark: 0.90,
        topDark: 1.12,
      });
    }

    // Dicke Seilwicklung am Kreuzungspunkt
    for (let w = 0; w < 3; w++) {
      const bind = new THREE.TorusGeometry(0.105, 0.024, 5, 10);
      bind.rotateX(Math.PI / 2 + (w - 1) * 0.22);
      this.place(g, bind, 'rope', { y: knotY - 0.04 + w * 0.04, brighten: 1.15 });
    }

    // Waagerechter Bratspieß/Querstange zwischen den beiden vorderen Beinen + Aufhängeseile zur Spitze
    const spY = h * 0.44;
    const t = spY / knotY;
    const pL: [number, number, number] = [feet[0][0] * (1 - t), spY, feet[0][2] * (1 - t)];
    const pR: [number, number, number] = [feet[1][0] * (1 - t), spY, feet[1][2] * (1 - t)];
    const extL: [number, number, number] = [pL[0] - 0.24, spY - 0.03, pL[2] + 0.06];
    const extR: [number, number, number] = [pR[0] + 0.24, spY + 0.04, pR[2] - 0.06];
    this.poleBetween(g, extL, extR, 0.036, 0.032, 'woodCut', { seg: 6, tint: 0xc2aa8c, baseDark: 0.92, topDark: 1.14 });

    // Seilbindungen an beiden Enden des Spießes + Aufhängeschnüre zur Spitze
    for (const p of [pL, pR]) {
      const knot = new THREE.TorusGeometry(0.062, 0.016, 5, 8);
      this.place(g, knot, 'rope', { x: p[0], y: p[1], z: p[2] });
      this.poleBetween(g, [0, knotY - 0.06, 0], [p[0] * 0.58, spY + 0.02, p[2] * 0.58], 0.012, 0.012, 'rope', { seg: 4, shadow: false });
    }
    return g;
  }

  /** Kleiner gebundener Leder-Vorratsbeutel (Epoche 1–2). */
  leatherPouch(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; scale?: number; ry?: number; tint?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    const sc = opts.scale ?? 1.0;
    parent.add(g);

    const pts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.17 * sc, 0.02 * sc),
      new THREE.Vector2(0.20 * sc, 0.14 * sc),
      new THREE.Vector2(0.15 * sc, 0.29 * sc),
      new THREE.Vector2(0.075 * sc, 0.36 * sc),
      new THREE.Vector2(0.125 * sc, 0.43 * sc),
      new THREE.Vector2(0.06 * sc, 0.44 * sc),
    ];
    const bag = new THREE.LatheGeometry(pts, 9);
    applyTriplanarUV(bag, 0.55);
    this.place(g, bag, 'hide', { tint: opts.tint ?? 0xf0dcc0, baseDark: 0.84, topDark: 1.08, brighten: 1.12 });

    const cord = new THREE.TorusGeometry(0.082 * sc, 0.017 * sc, 5, 10);
    cord.rotateX(Math.PI / 2);
    this.place(g, cord, 'rope', { y: 0.355 * sc, brighten: 1.15 });
    return g;
  }

  /** Offener geflochtener Korb (mit hohlem Innerem und Randwulst, Epoche 1–4). */
  openBasket(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; r?: number; h?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);
    const r = opts.r ?? 0.24;
    const h = opts.h ?? 0.24;
    const wall = new THREE.CylinderGeometry(r, r * 0.78, h, 10, 1, true);
    wall.translate(0, h * 0.5, 0);
    this.place(g, wall, 'wicker', { baseDark: 0.78, topDark: 1.08, brighten: 1.12 });
    const inner = new THREE.CylinderGeometry(r * 0.94, r * 0.74, h * 0.88, 9);
    inner.translate(0, h * 0.44, 0);
    this.place(g, inner, 'timberDark', { baseDark: 0.45, topDark: 0.62, shadow: false });
    const rim = new THREE.TorusGeometry(r, 0.024, 5, 12);
    rim.rotateX(Math.PI / 2);
    this.place(g, rim, 'rope', { y: h, brighten: 1.10 });
    return g;
  }

  /** Aufgerolltes Fell-/Vorratsbündel mit Seilbindungen (für Lager & Werkplätze). */
  supplyBundle(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; len?: number; r?: number; ry?: number; tint?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const len = opts.len ?? 0.78;
    const r = opts.r ?? 0.20;
    const roll = new THREE.CylinderGeometry(r * 0.94, r, len, 9);
    roll.rotateZ(Math.PI / 2);
    applyTriplanarUV(roll, 0.7);
    this.place(g, roll, 'hide', { y: r * 0.92, tint: opts.tint ?? 0xc89a6e, baseDark: 0.74, topDark: 1.02 });

    // Zwei Seilbindungen um die Rolle
    for (const ox of [-len * 0.26, len * 0.26]) {
      const rope = new THREE.TorusGeometry(r * 1.01, 0.020, 5, 10);
      rope.rotateY(Math.PI / 2);
      this.place(g, rope, 'rope', { x: ox, y: r * 0.92 });
    }
    return g;
  }

  /** Kleiner natürlich geschichteter Reisig-/Feuerholz-Haufen (wie vor der Urzeit-Hütte). */
  firewoodTeepee(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; radius?: number; count?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);
    const r = opts.radius ?? 0.46;
    const count = opts.count ?? 9;
    const seed = opts.seed ?? 5;
    for (let i = 0; i < count; i++) {
      const layer = i < Math.ceil(count * 0.55) ? 0 : 1;
      const a = hash01(seed + i * 19) * Math.PI * 2;
      const ox = (hash01(seed + i * 11) - 0.5) * r * 0.55;
      const oz = (hash01(seed + i * 29) - 0.5) * r * 0.55;
      const len = r * (1.05 + hash01(seed + i * 13) * 0.55);
      const y0 = 0.025 + layer * 0.055;
      const y1 = 0.055 + layer * 0.09 + hash01(seed + i * 7) * 0.07;
      this.poleBetween(
        g,
        [ox + Math.cos(a) * len * 0.5, y0, oz + Math.sin(a) * len * 0.5],
        [ox - Math.cos(a) * len * 0.5, y1, oz - Math.sin(a) * len * 0.5],
        0.036,
        0.028,
        i % 2 === 0 ? 'woodCut' : 'timber',
        { seg: 5, tint: i % 2 === 0 ? 0xb69c7e : 0xa6896b, baseDark: 0.84, topDark: 1.06 },
      );
    }
    return g;
  }

  /** Rustikales Fell-Trockengestell aus Ast-Stützen, Querstangen, Seilbindungen & aufgespannter Hirschhaut. */
  hideDryingRack(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; w?: number; h?: number; ry?: number; tint?: number; double?: boolean },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 1.12;
    const h = opts.h ?? 1.15;
    const hw = w * 0.46;

    // Zwei A-förmige Ast-Stützen links und rechts (helleres verwittertes Naturholz)
    for (const sx of [-1, 1] as const) {
      this.poleBetween(g, [sx * hw, -0.02, 0.24], [sx * hw, h, -0.04], 0.042, 0.032, 'woodCut', { seg: 5, tint: 0xb69e82, baseDark: 0.86, topDark: 1.08 });
      this.poleBetween(g, [sx * hw, -0.02, -0.34], [sx * hw, h * 0.90, 0.04], 0.038, 0.030, 'woodCut', { seg: 5, tint: 0xad9578, baseDark: 0.84, topDark: 1.06 });
      const knot = new THREE.TorusGeometry(0.055, 0.015, 4, 8);
      this.place(g, knot, 'rope', { x: sx * hw, y: h * 0.86, z: 0, brighten: 1.15 });
    }
    // Obere und untere Querstange
    this.poleBetween(g, [-hw - 0.16, h * 0.86, 0.02], [hw + 0.16, h * 0.86, 0.02], 0.036, 0.034, 'woodCut', { seg: 5, tint: 0xbca488, baseDark: 0.88, topDark: 1.08 });
    this.poleBetween(g, [-hw - 0.12, h * 0.20, 0.18], [hw + 0.12, h * 0.20, 0.18], 0.030, 0.028, 'woodCut', { seg: 5, tint: 0xb69e82, baseDark: 0.86, topDark: 1.06 });

    // Aufgespannte Hirschhaut (leicht trapez-/fellförmig mit 4 Eck-Zipfeln und Seilschlaufen)
    const addPelt = (ox: number, pw: number, ph: number, tint: number) => {
      const sh = new THREE.Shape();
      const xw = pw * 0.5;
      const yh = ph * 0.5;
      sh.moveTo(-xw, yh);
      sh.quadraticCurveTo(0, yh * 0.84, xw, yh);
      sh.quadraticCurveTo(xw * 0.78, 0, xw * 0.96, -yh);
      sh.quadraticCurveTo(0, -yh * 0.82, -xw * 0.96, -yh);
      sh.quadraticCurveTo(-xw * 0.78, 0, -xw, yh);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: false, curveSegments: 5 });
      applyTriplanarUV(geo, 0.65);
      this.place(g, geo, 'hide', {
        x: ox,
        y: h * 0.54,
        z: 0.09,
        rx: -0.22,
        tint,
        baseDark: 0.90,
        topDark: 1.10,
        brighten: 1.10,
      });
      // Eck-Spannseile zu den Stangen
      for (const sx of [-1, 1] as const) {
        this.poleBetween(
          g,
          [ox + sx * xw * 0.88, h * 0.54 + yh * 0.85, 0.03],
          [ox + sx * xw * 0.95, h * 0.85, 0.02],
          0.010,
          0.010,
          'rope',
          { seg: 4, shadow: false },
        );
      }
    };

    if (opts.double) {
      addPelt(-w * 0.21, w * 0.34, h * 0.52, opts.tint ?? 0xf2dfc0);
      addPelt(w * 0.21, w * 0.32, h * 0.48, 0xc89a70);
    } else {
      addPelt(0, w * 0.64, h * 0.58, opts.tint ?? 0xf4e2c2);
    }
    return g;
  }

  /**
   * Runde Urzeit-Kuppelhütte (`k_house1`):
   * Gebogene Birkenstangen-Rippen + Querringe + vernähte mehrfarbige Hirschhaut-Bahnen
   * (obere Fell-Kappe liegt authentisch ÜBER den Stangen rund ums Rauchloch!)
   * + gekreuzte Astspitzen am Rauchloch + Feldstein-Ring am Sockel + geraffter Fellvorhang.
   */
  hideDomeHut(
    parent: THREE.Object3D,
    opts: { x?: number; y?: number; z?: number; radius?: number; height?: number; ry?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const R = opts.radius ?? 2.15;
    const H = opts.height ?? 1.72;
    const s = opts.seed ?? 11;
    // Eingangs-Winkelbereich um +Z (ang = 0 → sin=0, cos=1 → +Z)
    const doorHalfAng = 0.34;
    const doorTopFrac = 0.56;

    // Kuppel-Profilfunktion: v in [0..1] (0 = Boden, 1 = Rauchlochrand)
    const domeR = (v: number) => R * Math.cos(v * Math.PI * 0.425);
    const domeY = (v: number) => H * Math.sin(v * Math.PI * 0.485);

    // 1. Tiefer dunkler Innenraum (zurückgesetzt, damit der Eingang echte Raumtiefe zeigt!)
    const innerGeo = new THREE.SphereGeometry(R * 0.72, 10, 6, 0, Math.PI * 2, 0.24, Math.PI * 0.48);
    innerGeo.scale(1, (H * 0.84) / (R * 0.72), 1);
    this.place(g, innerGeo, 'coal', { z: -R * 0.14, baseDark: 0.18, topDark: 0.26, shadow: false });
    // Dunkler Hüttenboden
    this.cyl(g, R * 0.88, R * 0.90, 0.03, 10, 'earthPad', { y: 0.005, baseDark: 0.45, shadow: false });

    // 2. Vernähte Hirschhaut-Bahnen in 3 versetzten Kränzen (ohne vertikale Zirkus-Streifen!)
    const segs = 12;
    const palette = [0xecd5b0, 0xd4a474, 0xf2dfc0, 0xc28d5e, 0xe4c598, 0xcfa070];
    const bands: Array<{ v0: number; v1: number; rOff: number; scalloped: boolean; aOff: number }> = [
      { v0: 0.0, v1: 0.45, rOff: 0.0, scalloped: false, aOff: 0 },
      { v0: 0.36, v1: 0.74, rOff: 0.036, scalloped: true, aOff: Math.PI / segs },
      { v0: 0.61, v1: 0.93, rOff: 0.105, scalloped: true, aOff: Math.PI / (segs * 1.5) }, // obere Kappe über Stangen!
    ];

    for (let b = 0; b < bands.length; b++) {
      const band = bands[b];
      for (let i = 0; i < segs; i++) {
        const a0 = -Math.PI + (i / segs) * Math.PI * 2 + band.aOff;
        const a1 = -Math.PI + ((i + 1) / segs) * Math.PI * 2 + band.aOff;
        const aMid = (a0 + a1) * 0.5;
        const dDoor = Math.abs(Math.atan2(Math.sin(aMid), Math.cos(aMid)));
        if (b === 0 && dDoor < doorHalfAng) continue;

        const vStart = b === 1 && dDoor < doorHalfAng * 0.85 ? doorTopFrac : band.v0;
        const vEnd = band.v1;
        const subA = 2;
        const subV = 2;
        const verts: number[] = [];
        const uvs: number[] = [];
        const indices: number[] = [];

        for (let iv = 0; iv <= subV; iv++) {
          const vf = iv / subV;
          const v = THREE.MathUtils.lerp(vStart, vEnd, vf);
          const rr = domeR(v) + band.rOff;
          const yy = domeY(v);
          for (let ia = 0; ia <= subA; ia++) {
            const af = ia / subA;
            const a = THREE.MathUtils.lerp(a0 - 0.03, a1 + 0.03, af);
            // Deutlich welliger Fellsaum an den überlappenden oberen Lagen (wie genähte Häute in der Vorlage)
            const hemDip = iv === 0 && band.scalloped ? Math.sin(af * Math.PI) * (b === 2 ? 0.14 : 0.08) : 0;
            const bulge = Math.sin(af * Math.PI) * 0.04;
            verts.push(Math.sin(a) * (rr + bulge), Math.max(0.02, yy - hemDip), Math.cos(a) * (rr + bulge));
            uvs.push(af * 1.15 + i * 0.37, vf * 1.1 + b * 0.4);
          }
        }
        const stride = subA + 1;
        for (let iv = 0; iv < subV; iv++) {
          for (let ia = 0; ia < subA; ia++) {
            const p00 = iv * stride + ia;
            const p10 = p00 + 1;
            const p01 = p00 + stride;
            const p11 = p01 + 1;
            indices.push(p00, p10, p11, p00, p11, p01);
          }
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        pGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        pGeo.setIndex(indices);
        pGeo.computeVertexNormals();
        const tint = b === 2
          ? [0xf0dab8, 0xe2c092, 0xd4a474][(i + s) % 3]
          : palette[(i * 5 + b * 3 + s) % palette.length];
        this.place(g, pGeo, 'hide', {
          tint,
          baseDark: b === 0 ? 0.80 : 0.92,
          topDark: 1.10,
          brighten: b === 2 ? 1.10 : 1.03,
        });
      }
    }

    // 3. Geraffter Fellvorhang an der linken Eingangsseite (schräg geraffter Lappen mit Raffschnur)
    const doorAngL = -doorHalfAng * 0.92;
    const doorAngR = doorHalfAng * 0.92;
    const doorH = domeY(doorTopFrac);
    const curShape = new THREE.Shape();
    curShape.moveTo(0, 0);
    curShape.lineTo(0.26, 0);
    curShape.quadraticCurveTo(0.18, doorH * 0.38, 0.56, doorH * 0.96);
    curShape.lineTo(0, doorH * 0.98);
    curShape.closePath();
    const curGeo = new THREE.ExtrudeGeometry(curShape, { depth: 0.045, bevelEnabled: false, curveSegments: 5 });
    applyTriplanarUV(curGeo, 0.6);
    this.place(g, curGeo, 'hide', {
      x: Math.sin(doorAngL) * (R * 0.98),
      y: 0.04,
      z: Math.cos(doorAngL) * (R * 0.98),
      ry: doorAngL * 0.55,
      rx: -0.26,
      tint: 0xd9a878,
      baseDark: 0.84,
      topDark: 1.08,
    });
    const tie = new THREE.TorusGeometry(0.10, 0.018, 4, 8);
    tie.rotateX(Math.PI / 2);
    this.place(g, tie, 'rope', {
      x: Math.sin(doorAngL + 0.06) * (R * 0.98),
      y: doorH * 0.36,
      z: Math.cos(doorAngL + 0.06) * (R * 0.98),
      brighten: 1.12,
    });

    // 4. Gebogene Birkenstangen-Rippen (schlanker, 10 Rippen) + markante schräg gekreuzte Astspitzen am Rauchloch!
    const ribs = 10;
    for (let i = 0; i < ribs; i++) {
      const a = -Math.PI + (i / ribs) * Math.PI * 2;
      const dDoor = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
      if (dDoor < doorHalfAng * 0.82) continue;
      const pts: Array<[number, number, number]> = [
        [Math.sin(a) * (R + 0.075), 0, Math.cos(a) * (R + 0.075)],
        [Math.sin(a) * (domeR(0.35) + 0.075), domeY(0.35), Math.cos(a) * (domeR(0.35) + 0.075)],
        [Math.sin(a) * (domeR(0.70) + 0.072), domeY(0.70), Math.cos(a) * (domeR(0.70) + 0.072)],
        [Math.sin(a) * (domeR(0.96) + 0.055), domeY(0.96), Math.cos(a) * (domeR(0.96) + 0.055)],
      ];
      this.bentPole(g, pts, 0.042, 'birchBark', { tubularSeg: 6, radialSeg: 5, baseDark: 0.80, topDark: 1.04 });

      // Über das Rauchloch steil gekreuzt hinausragende Birken-Spitzen (wie in der Vorlage!)
      if (i % 2 === 0 || i === 1 || i === 7) {
        const startR = domeR(0.94);
        const startY = domeY(0.94);
        this.poleBetween(
          g,
          [Math.sin(a) * startR, startY - 0.05, Math.cos(a) * startR],
          [-Math.sin(a) * 0.34, H + 0.56 + (i % 3) * 0.09, -Math.cos(a) * 0.34],
          0.044,
          0.034,
          'birchBark',
          { seg: 5, baseDark: 0.86, topDark: 1.08 },
        );
      }
    }

    // Zwei Birken-Türpfosten + Türsturz
    for (const ang of [doorAngL, doorAngR]) {
      const pts: Array<[number, number, number]> = [
        [Math.sin(ang) * (R + 0.065), 0, Math.cos(ang) * (R + 0.065)],
        [Math.sin(ang) * (domeR(0.36) + 0.075), domeY(0.36), Math.cos(ang) * (domeR(0.36) + 0.075)],
        [Math.sin(ang) * (domeR(0.72) + 0.072), domeY(0.72), Math.cos(ang) * (domeR(0.72) + 0.072)],
        [Math.sin(ang) * (domeR(0.96) + 0.05), domeY(0.96), Math.cos(ang) * (domeR(0.96) + 0.05)],
      ];
      this.bentPole(g, pts, 0.046, 'birchBark', { tubularSeg: 6, radialSeg: 5 });
    }
    const lintelY = domeY(doorTopFrac);
    const lintelR = domeR(doorTopFrac) + 0.085;
    this.poleBetween(
      g,
      [Math.sin(doorAngL) * lintelR, lintelY, Math.cos(doorAngL) * lintelR],
      [Math.sin(doorAngR) * lintelR, lintelY, Math.cos(doorAngR) * lintelR],
      0.042,
      0.042,
      'birchBark',
      { seg: 5 },
    );

    // 5. Ein mittlerer Birken-Querring + Rauchloch-Kranz mit Seilbindungen (nicht 3 schwere weiße Ringe!)
    for (const vRing of [0.46, 0.93]) {
      const rr = domeR(vRing) + (vRing > 0.8 ? 0.06 : 0.085);
      const yy = domeY(vRing);
      const rSegs = 12;
      for (let i = 0; i < rSegs; i++) {
        const a0 = -Math.PI + (i / rSegs) * Math.PI * 2;
        const a1 = -Math.PI + ((i + 1) / rSegs) * Math.PI * 2;
        const am = (a0 + a1) * 0.5;
        if (vRing < 0.5 && Math.abs(Math.atan2(Math.sin(am), Math.cos(am))) < doorHalfAng) continue;
        this.poleBetween(
          g,
          [Math.sin(a0) * rr, yy, Math.cos(a0) * rr],
          [Math.sin(a1) * rr, yy, Math.cos(a1) * rr],
          0.032,
          0.032,
          'birchBark',
          { seg: 4 },
        );
      }
      for (let i = 0; i < ribs; i += 2) {
        const a = -Math.PI + (i / ribs) * Math.PI * 2;
        if (vRing < 0.5 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < doorHalfAng) continue;
        const knot = new THREE.TorusGeometry(0.052, 0.015, 4, 7);
        this.place(g, knot, 'rope', { x: Math.sin(a) * rr, y: yy, z: Math.cos(a) * rr, ry: a, brighten: 1.12 });
      }
    }

    // 6. Feldstein-Kranz rund um den Sockel (hellere graubeige Feldsteine, Lücke vor dem Eingang)
    const stones = 18;
    for (let i = 0; i < stones; i++) {
      const a = -Math.PI + (i / stones) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < doorHalfAng * 0.95) continue;
      const sr = 0.21 + hash01(s + i * 23) * 0.08;
      const rock = new THREE.DodecahedronGeometry(sr, 0);
      rock.scale(1.15, 0.72 + hash01(s + i * 11) * 0.25, 0.95);
      applyTriplanarUV(rock, 0.65);
      this.place(g, rock, 'fieldstone', {
        x: Math.sin(a) * (R + 0.14),
        y: sr * 0.44,
        z: Math.cos(a) * (R + 0.14),
        ry: hash01(s + i * 31) * Math.PI,
        baseDark: 0.78,
        brighten: 1.04 + hash01(s + i * 17) * 0.22,
      });
    }

    return g;
  }

  /**
   * Kegelförmiges Urzeit-Fellzelt / Tipi (`k_camp`, Jagdlager):
   * Gekreuzte Holzstangen-Krone oben, genähte mehrfarbige Hirschhaut-Bahnen,
   * offener dreieckiger Eingang (+Z) mit zurückgeschlagenen Lappen & Bodenfell, Feldstein-Ring.
   */
  hideTipi(
    parent: THREE.Object3D,
    opts: { x?: number; y?: number; z?: number; radius?: number; height?: number; ry?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const R = opts.radius ?? 1.48;
    const H = opts.height ?? 2.65;
    const s = opts.seed ?? 19;
    const doorHalfAng = 0.34;
    const doorH = H * 0.44;
    const crownY = H * 0.86;
    const topR = R * 0.14;

    // 1. Tiefer dunkler Innenkegel (zurückgesetzt) + helles Bodenfell drinnen gut sichtbar
    const inner = new THREE.ConeGeometry(R * 0.72, crownY * 0.90, 9, 1, true);
    inner.translate(0, crownY * 0.45, -R * 0.14);
    this.place(g, inner, 'coal', { baseDark: 0.20, topDark: 0.26, shadow: false });
    this.cyl(g, R * 0.78, R * 0.82, 0.04, 9, 'hide', { y: 0.015, tint: 0xebd2aa, baseDark: 0.82, shadow: false });

    // 2. Patchwork-Fellhülle in 2 versetzten kegelförmigen Ringen (unten & oben) mit Türöffnung vorn (+Z)
    const segs = 10;
    const palette = [0xf4e0be, 0xc9905e, 0xe8cca0, 0xb4784a, 0xdfb888, 0xd4a272];
    const rings: Array<{ v0: number; v1: number; rOff: number; aOff: number }> = [
      { v0: 0.0, v1: 0.52, rOff: 0.0, aOff: 0 },
      { v0: 0.45, v1: 1.0, rOff: 0.032, aOff: Math.PI / segs },
    ];
    for (let b = 0; b < rings.length; b++) {
      const ring = rings[b];
      for (let i = 0; i < segs; i++) {
        const a0 = -Math.PI + (i / segs) * Math.PI * 2 + ring.aOff;
        const a1 = -Math.PI + ((i + 1) / segs) * Math.PI * 2 + ring.aOff;
        const am = (a0 + a1) * 0.5;
        const dDoor = Math.abs(Math.atan2(Math.sin(am), Math.cos(am)));
        if (b === 0 && dDoor < doorHalfAng) continue;

        const verts: number[] = [];
        const uvs: number[] = [];
        const idx: number[] = [];
        for (let iv = 0; iv <= 2; iv++) {
          const vf = iv / 2;
          const v = THREE.MathUtils.lerp(ring.v0, ring.v1, vf);
          const rr = THREE.MathUtils.lerp(R, topR, v) + ring.rOff;
          const yy = v * crownY;
          for (let ia = 0; ia <= 2; ia++) {
            const af = ia / 2;
            const a = THREE.MathUtils.lerp(a0 - 0.03, a1 + 0.03, af);
            const sag = iv === 1 ? -0.025 : 0;
            verts.push(Math.sin(a) * (rr + sag), yy, Math.cos(a) * (rr + sag));
            uvs.push(af * 1.1 + i * 0.29, vf * 1.2 + b * 0.5);
          }
        }
        for (let iv = 0; iv < 2; iv++) {
          for (let ia = 0; ia < 2; ia++) {
            const p00 = iv * 3 + ia;
            idx.push(p00, p00 + 1, p00 + 4, p00, p00 + 4, p00 + 3);
          }
        }
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        geo.setIndex(idx);
        geo.computeVertexNormals();
        this.place(g, geo, 'hide', {
          tint: palette[(i * 3 + b * 2 + s) % palette.length],
          baseDark: b === 0 ? 0.78 : 0.90,
          topDark: 1.08,
          brighten: 1.05,
        });
      }
    }

    // 3. Dreieckig zurückgeschlagene Eingangslappen links & rechts an der Zeltöffnung
    for (const side of [-1, 1] as const) {
      const a = side * doorHalfAng;
      const fSh = new THREE.Shape();
      fSh.moveTo(0, 0);
      fSh.lineTo(side * 0.34, 0.04);
      fSh.quadraticCurveTo(side * 0.18, doorH * 0.48, 0, doorH * 0.96);
      fSh.closePath();
      const flap = new THREE.ExtrudeGeometry(fSh, { depth: 0.035, bevelEnabled: false, curveSegments: 4 });
      applyTriplanarUV(flap, 0.6);
      this.place(g, flap, 'hide', {
        x: Math.sin(a) * (R * 0.92),
        y: 0.02,
        z: Math.cos(a) * (R * 0.92),
        ry: a + side * 0.42,
        rx: -0.34,
        tint: side < 0 ? 0xe0b484 : 0xf4dec0,
        baseDark: 0.86,
        topDark: 1.08,
      });
    }

    // 4. 7 Zeltstangen, die sich am Kragen (`crownY`) kreuzen und oben als markante Tipi-Krone hinausragen!
    const poles = 7;
    for (let i = 0; i < poles; i++) {
      const a = -Math.PI + ((i + 0.5) / poles) * Math.PI * 2;
      const fx = Math.sin(a) * (R * 0.98);
      const fz = Math.cos(a) * (R * 0.98);
      const topSpread = 0.30 + (i % 2) * 0.14;
      const tx = -Math.sin(a) * topSpread;
      const tz = -Math.cos(a) * topSpread;
      const tipH = H + 0.42 + (i % 3) * 0.12;
      this.poleBetween(g, [fx, -0.02, fz], [tx, tipH, tz], 0.042, 0.028, 'woodCut', { seg: 4, tint: 0xc0a88a, baseDark: 0.84, topDark: 1.08 });
    }
    // Dicke Seilwicklung am Zelt-Hals (crownY)
    for (let w = 0; w < 2; w++) {
      const collar = new THREE.TorusGeometry(topR + 0.04, 0.028, 4, 9);
      collar.rotateX(Math.PI / 2);
      this.place(g, collar, 'rope', { y: crownY + w * 0.05, brighten: 1.15 });
    }

    // 5. Feldsteine rund um den Zeltfuß (sparsame Octahedron-Steine, Lücke am Eingang)
    const stones = 10;
    for (let i = 0; i < stones; i++) {
      const a = -Math.PI + (i / stones) * Math.PI * 2;
      if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < doorHalfAng * 1.05) continue;
      const sr = 0.18 + hash01(s + i * 19) * 0.06;
      const rock = new THREE.OctahedronGeometry(sr, 0);
      rock.scale(1.15, 0.72, 0.95);
      applyTriplanarUV(rock, 0.6);
      this.place(g, rock, 'fieldstone', {
        x: Math.sin(a) * (R + 0.08),
        y: sr * 0.42,
        z: Math.cos(a) * (R + 0.08),
        ry: hash01(s + i * 29) * Math.PI,
        baseDark: 0.78,
        brighten: 1.18,
      });
    }
    return g;
  }

  /**
   * Urzeit-Krieger-Langhütte mit Felldeckung (`k_barracks`):
   * Stangen- und Fellwände, schräge Außenstützen, Satteldach aus geschichteten mehrfarbigen Hirschhäuten,
   * Schilf-Firstkamm mit gekreuzten Windstangen, Feldstein-Randsteinen & Eingang in der Längswand (+Z).
   */
  hideLongHut(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      wallH: number;
      roofH: number;
      x?: number;
      y?: number;
      z?: number;
      ry?: number;
      smokeVents?: boolean;
      seed?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const { w, d, wallH, roofH } = opts;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const s = opts.seed ?? 23;

    // 1. Wände aus vernähten Fellen/Rinde + dunkler Eingang in der Mitte von +Z
    this.box(g, w, wallH, d, 'hide', { y: 0, uv: 1.25, tint: 0xdab488, baseDark: 0.76, topDark: 1.02 });
    // Dunkle Eingangsöffnung mittig an +Z
    this.box(g, Math.min(1.05, w * 0.24), wallH * 0.92, 0.14, 'coal', { y: 0, z: hd - 0.01, baseDark: 0.18, shadow: false });
    // Türpfosten & Sturz
    const dw = Math.min(1.05, w * 0.24);
    for (const sx of [-1, 1] as const) {
      this.cyl(g, 0.065, 0.078, wallH + 0.08, 6, 'woodCut', { x: sx * (dw * 0.52), y: 0, z: hd + 0.05, tint: 0xb69e80 });
    }
    this.poleBetween(g, [-dw * 0.60, wallH * 0.94, hd + 0.06], [dw * 0.60, wallH * 0.94, hd + 0.06], 0.055, 0.055, 'woodCut', { seg: 5, tint: 0xb69e80 });

    // Giebeldreiecke links & rechts (entlang X)
    const gableSh = new THREE.Shape();
    gableSh.moveTo(-hd, 0);
    gableSh.lineTo(hd, 0);
    gableSh.lineTo(0, roofH);
    gableSh.closePath();
    for (const sx of [-1, 1] as const) {
      const gGeo = new THREE.ExtrudeGeometry(gableSh, { depth: 0.12, bevelEnabled: false });
      gGeo.rotateY(Math.PI / 2);
      applyTriplanarUV(gGeo, 1.1);
      this.place(g, gGeo, 'hide', {
        x: sx * hw - (sx > 0 ? 0.12 : 0),
        y: wallH,
        tint: 0xd0a476,
        baseDark: 0.82,
      });
      // Giebel-Firstständer & Diagonalstreben
      this.cyl(g, 0.065, 0.08, wallH + roofH, 6, 'woodCut', { x: sx * (hw + 0.05), y: 0, z: 0, tint: 0xb69e80 });
      for (const sz of [-1, 1] as const) {
        this.poleBetween(
          g,
          [sx * (hw + 0.42), -0.02, sz * (hd * 0.56)],
          [sx * (hw + 0.05), wallH * 0.95, sz * (hd * 0.56)],
          0.052,
          0.044,
          'woodCut',
          { seg: 5, tint: 0xb69e80 },
        );
      }
    }

    // 2. Steiles Satteldach aus geschichteten, überlappenden Hirschhaut-Feldern (Patchwork!)
    const overX = 0.28;
    const overZ = 0.34;
    const slopeRun = hd + overZ;
    const slopeLen = Math.hypot(slopeRun, roofH);
    const slopeAng = Math.atan2(roofH, slopeRun);
    const palette = [0xf2dfc0, 0xc89262, 0xe8cca0, 0xba8252, 0xdfb888];
    const cols = Math.max(4, Math.round(w / 0.95));
    const totalW = w + overX * 2;
    const colW = totalW / cols;

    // Grund-Dachschale (dicht, kein Durchblick)
    for (const side of [-1, 1] as const) {
      const baseSlab = new THREE.BoxGeometry(totalW, 0.08, slopeLen);
      applyWorldBoxUV(baseSlab, totalW, 0.08, slopeLen, 1.2);
      const midZ = side * (slopeRun * 0.5);
      const midY = wallH + roofH * 0.5 - (overZ * roofH) / (hd * 2) * 0.3;
      this.place(g, baseSlab, 'hide', {
        y: midY,
        z: midZ,
        rx: side * slopeAng,
        tint: 0xc89a6e,
        baseDark: 0.80,
      });

      // Überlappende Patchwork-Fellbahnen auf beiden Dachseiten (versetzt zwischen oben & unten)
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < 2; r++) {
          const px = -totalW * 0.5 + (c + 0.5) * colW;
          const frac = r === 0 ? 0.28 : 0.70;
          const pz = side * (slopeRun * (1 - frac));
          const py = wallH + roofH * frac + 0.055;
          const pw = colW * 1.06;
          const pd = slopeLen * 0.44;
          const tint = palette[(c * 3 + r * 2 + (side > 0 ? 1 : 0) + s) % palette.length];
          this.box(g, pw, 0.045, pd, 'hide', {
            x: px,
            y: py,
            z: pz,
            rx: side * slopeAng,
            ry: (hash01(s + c * 11 + r * 7) - 0.5) * 0.08,
            uv: 0.9,
            tint,
            baseDark: 0.86,
            topDark: 1.08,
            brighten: 1.05,
          });
        }
      }

      // Optionale kleine dunkle Rauchöffnungen oben im Dach (wie in vorlage-k_barracks.png)
      if (opts.smokeVents && side > 0) {
        for (const vx of [-w * 0.22, w * 0.24]) {
          this.box(g, 0.44, 0.08, 0.34, 'coal', {
            x: vx,
            y: wallH + roofH * 0.74 + 0.07,
            z: slopeRun * 0.25,
            rx: slopeAng,
            baseDark: 0.16,
            shadow: false,
          });
        }
      }
    }

    // 3. Dachförmiger Schilf-Firstkamm (2 schmale Schilf-Deckstreifen am First statt klobiger Box) + Firststange
    for (const side of [-1, 1] as const) {
      this.box(g, totalW + 0.08, 0.14, 0.44, 'thatch', {
        x: 0,
        y: wallH + roofH - 0.08,
        z: side * 0.18,
        rx: side * slopeAng,
        uv: 1.25,
        baseDark: 0.88,
        topDark: 1.10,
      });
    }
    this.poleBetween(
      g,
      [-totalW * 0.5 - 0.16, wallH + roofH + 0.16, 0],
      [totalW * 0.5 + 0.16, wallH + roofH + 0.16, 0],
      0.052,
      0.052,
      'woodCut',
      { seg: 5, tint: 0xd0ba9c },
    );

    // Außenliegende Dachsparren, waagerechte Haltestangen und schräge Außenstützen (charakteristisch für die Vorlage!)
    const ribs = Math.max(4, Math.round(w / 1.25) + 1);
    for (let i = 0; i < ribs; i++) {
      const rx = -hw + (i / (ribs - 1)) * w;
      for (const side of [-1, 1] as const) {
        this.poleBetween(
          g,
          [rx, wallH - 0.08, side * (hd + overZ + 0.09)],
          [rx, wallH + roofH + 0.34, -side * 0.16],
          0.044,
          0.036,
          'woodCut',
          { seg: 4, tint: 0xd2bc9e, baseDark: 0.90, topDark: 1.12 },
        );
        if (!(side > 0 && Math.abs(rx) < dw * 0.65)) {
          this.poleBetween(
            g,
            [rx, -0.02, side * (hd + 0.58)],
            [rx, wallH + 0.05, side * (hd + 0.08)],
            0.046,
            0.038,
            'woodCut',
            { seg: 4, tint: 0xc6ae90 },
          );
        }
      }
    }
    // Waagerechte Dach-Haltestange auf beiden Seiten
    for (const side of [-1, 1] as const) {
      this.poleBetween(
        g,
        [-hw - 0.25, wallH + roofH * 0.44 + 0.14, side * (slopeRun * 0.56 + 0.06)],
        [hw + 0.25, wallH + roofH * 0.44 + 0.14, side * (slopeRun * 0.56 + 0.06)],
        0.040,
        0.040,
        'woodCut',
        { seg: 4, tint: 0xd2bc9e },
      );
    }

    // 4. Feldsteine am unteren Wandfuß (sparsame Octahedron-Felsen für niedriges Dreiecksbudget)
    const stoneStep = 1.05;
    const countX = Math.max(3, Math.round(w / stoneStep));
    for (let i = 0; i <= countX; i++) {
      const sx = -hw + (i / countX) * w;
      for (const side of [-1, 1] as const) {
        if (side > 0 && Math.abs(sx) < dw * 0.68) continue;
        const sr = 0.19 + hash01(s + i * 19 + side * 7) * 0.06;
        const rock = new THREE.OctahedronGeometry(sr, 0);
        rock.scale(1.18, 0.72, 0.95);
        applyTriplanarUV(rock, 0.6);
        this.place(g, rock, 'fieldstone', {
          x: sx,
          y: sr * 0.42,
          z: side * (hd + 0.18),
          ry: hash01(s + i * 13) * Math.PI,
          baseDark: 0.80,
          brighten: 1.18,
        });
      }
    }
    return g;
  }

  /**
   * Lockere Urzeit-Pfahlpalisade (Epoche 1, z. B. Rückseite der Kaserne):
   * Zugespitzte verwitterte Holzpfähle mit höheren Eckpfosten, zwei Querlatten und niedrigem Dreiecksbudget.
   */
  stakePalisade(
    parent: THREE.Object3D,
    x1: number,
    z1: number,
    x2: number,
    z2: number,
    opts: { h?: number; y?: number; step?: number; endPosts?: boolean } = {},
  ): THREE.Group {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const ry = Math.atan2(dx, dz);
    const h = opts.h ?? 1.28;
    const step = opts.step ?? 0.38;
    const g = new THREE.Group();
    g.position.set((x1 + x2) * 0.5, opts.y ?? 0, (z1 + z2) * 0.5);
    g.rotation.y = ry;
    parent.add(g);

    const count = Math.max(2, Math.round(len / step));
    const actual = len / count;
    for (let i = 0; i <= count; i++) {
      const pz = -len * 0.5 + i * actual;
      const isEnd = opts.endPosts !== false && (i === 0 || i === count);
      const s = Math.round((x1 * 7 + z1 * 13 + i * 19));
      const ph = isEnd ? h * 1.32 : h * (0.90 + hash01(s) * 0.18);
      const r = isEnd ? 0.095 : 0.056;
      // Pfahlschaft (4-seitig → sehr sparsam) + helle angespitzte Spitze
      this.cyl(g, r * 0.88, r, ph - 0.22, 4, 'woodCut', {
        z: pz,
        y: 0,
        tint: isEnd ? 0xbaa284 : 0xc4ac8e,
        baseDark: 0.78,
        topDark: 1.06,
      });
      this.cyl(g, 0.008, r * 0.88, 0.24, 4, 'woodCut', {
        z: pz,
        y: ph - 0.22,
        tint: 0xdcc6a6,
        baseDark: 0.90,
      });
    }
    // Zwei horizontale Verbindungsstangen
    for (const ryH of [h * 0.28, h * 0.68]) {
      this.box(g, 0.075, 0.075, len + 0.08, 'woodCut', { x: 0.07, y: ryH, uv: 1.2, tint: 0xb69e80 });
    }
    return g;
  }

  /**
   * Urzeit-Waffen- und Schildgestell (`k_barracks`, `k_range`):
   * A-förmiges Rundholz-Gestell mit Holzspeeren samt Feuersteinspitzen, optionaler Keule & runden Fellschilden.
   */
  weaponRack(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      ry?: number;
      w?: number;
      spears?: number;
      shields?: number;
      withClub?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 1.42;
    const hw = w * 0.48;
    const h = 1.02;

    // A-Stützen links & rechts + zwei Querlatten (helleres verwittertes Naturholz, 4-seitig sparsam)
    for (const sx of [-1, 1] as const) {
      this.poleBetween(g, [sx * hw, -0.02, 0.34], [sx * hw, h, 0], 0.042, 0.032, 'woodCut', { seg: 4, tint: 0xc4ac8e });
      this.poleBetween(g, [sx * hw, -0.02, -0.34], [sx * hw, h, 0], 0.042, 0.032, 'woodCut', { seg: 4, tint: 0xc4ac8e });
      this.poleBetween(g, [sx * hw, 0.26, 0.28], [sx * hw, 0.26, -0.28], 0.028, 0.028, 'woodCut', { seg: 4, tint: 0xbaa284 });
    }
    this.poleBetween(g, [-hw - 0.14, h * 0.84, 0], [hw + 0.14, h * 0.84, 0], 0.036, 0.034, 'woodCut', { seg: 4, tint: 0xc8b296 });
    this.poleBetween(g, [-hw - 0.10, h * 0.30, 0.22], [hw + 0.10, h * 0.30, 0.22], 0.030, 0.028, 'woodCut', { seg: 4, tint: 0xc8b296 });

    // Holzspeere mit geschlagenen hell-grauen Feuerstein-Spitzen
    const spears = opts.spears ?? 5;
    for (let i = 0; i < spears; i++) {
      const sx = spears === 1 ? 0 : -hw * 0.78 + (i / (spears - 1)) * (hw * 1.56);
      const spH = 1.62 + (i % 3) * 0.10;
      this.poleBetween(g, [sx, 0, 0.18], [sx, spH, -0.06], 0.022, 0.018, 'woodCut', { seg: 4, tint: 0xd8c2a0 });
      // Geschlagene Steinspitze (kontrastreiches Steingrau, gut erkennbar auf 360 px)
      const tip = new THREE.ConeGeometry(0.056, 0.26, 4);
      tip.scale(1.0, 1.0, 0.45);
      tip.translate(0, 0.13, 0);
      this.place(g, tip, 'fieldstone', { x: sx, y: spH - 0.01, z: -0.06, rx: -0.14, baseDark: 0.78, topDark: 1.15, brighten: 1.18 });
    }

    // Optionale schwere Urzeit-Holzkeule angelehnt
    if (opts.withClub) {
      this.poleBetween(g, [hw * 0.38, 0.02, 0.30], [hw * 0.44, 0.92, 0.06], 0.028, 0.068, 'timber', { seg: 5 });
      const head = new THREE.OctahedronGeometry(0.088, 0);
      applyTriplanarUV(head, 0.4);
      this.place(g, head, 'timber', { x: hw * 0.44, y: 0.96, z: 0.05, baseDark: 0.78 });
    }

    // Optionale runde Holz-/Fellschilde angelehnt
    const shields = opts.shields ?? 0;
    for (let i = 0; i < shields; i++) {
      const shX = shields === 1 ? hw * 0.46 : -hw * 0.42 + i * (hw * 0.84);
      const rSh = 0.32;
      const disk = new THREE.CylinderGeometry(rSh, rSh, 0.055, 10);
      disk.rotateX(Math.PI / 2);
      applyTriplanarUV(disk, 0.6);
      this.place(g, disk, 'hide', {
        x: shX,
        y: rSh + 0.02,
        z: 0.30,
        rx: -0.26,
        ry: i % 2 === 0 ? 0.12 : -0.14,
        tint: 0xd0a272,
        baseDark: 0.86,
        brighten: 1.08,
      });
      const rim = new THREE.TorusGeometry(rSh, 0.026, 4, 10);
      this.place(g, rim, 'timber', { x: shX, y: rSh + 0.02, z: 0.30, rx: -0.26, ry: i % 2 === 0 ? 0.12 : -0.14 });
      const boss = new THREE.OctahedronGeometry(0.068, 0);
      boss.scale(1, 1, 0.55);
      this.place(g, boss, 'woodCut', { x: shX, y: rSh + 0.03, z: 0.33, rx: -0.26, tint: 0xb69e80 });
    }
    return g;
  }

  /**
   * Übungsziel aus gebundenem Strohbündel & bemaltem Fell auf Holz-Dreibein (`k_range`).
   * Konzentrische Zielringe über Vertex-Farben auf `hide` → 0 zusätzliche Materialien!
   */
  strawTarget(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; ry?: number; scale?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    const sc = opts.scale ?? 1.0;
    parent.add(g);

    // 3 schräge Dreibein-Beine + Mittelpfahl
    const footR = 0.42 * sc;
    const midY = 0.72 * sc;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      this.poleBetween(
        g,
        [Math.sin(a) * footR, -0.02, Math.cos(a) * footR],
        [0, midY + 0.48 * sc, 0],
        0.040 * sc,
        0.032 * sc,
        'bark',
        { seg: 5 },
      );
    }
    // Mittelpfahl ragt oben aus dem Strohbündel heraus
    this.cyl(g, 0.044 * sc, 0.052 * sc, 1.72 * sc, 6, 'bark', { y: 0 });

    // Dickes gebundenes Strohbündel (leicht fassförmig mit auskragenden Enden)
    const bPts = [
      new THREE.Vector2(0.32 * sc, 0.56 * sc),
      new THREE.Vector2(0.27 * sc, 0.70 * sc),
      new THREE.Vector2(0.34 * sc, 1.02 * sc),
      new THREE.Vector2(0.27 * sc, 1.34 * sc),
      new THREE.Vector2(0.33 * sc, 1.48 * sc),
    ];
    const bundle = new THREE.LatheGeometry(bPts, 10);
    applyTriplanarUV(bundle, 0.65);
    this.place(g, bundle, 'thatch', { baseDark: 0.80, topDark: 1.06 });

    // Zwei Seilbindungen um das Strohbündel
    for (const ryH of [0.71 * sc, 1.33 * sc]) {
      const rope = new THREE.TorusGeometry(0.285 * sc, 0.022 * sc, 5, 12);
      rope.rotateX(Math.PI / 2);
      this.place(g, rope, 'rope', { y: ryH });
    }

    // Aufgebundene runde Fell-Zielscheibe vorn (+Z) mit kräftigen ocker-roten Zielringen (Vertex-Farben auf `hide`!)
    const tR = 0.34 * sc;
    const rings = [
      { r: tR, z: 0.345 * sc, col: 0xf6ead6 },       // äußeres helles Fell
      { r: tR * 0.74, z: 0.354 * sc, col: 0xc23c26 }, // kräftiger roter Ocker-Ring
      { r: tR * 0.46, z: 0.362 * sc, col: 0xf6ead6 }, // innerer heller Ring
      { r: tR * 0.22, z: 0.370 * sc, col: 0xb62e1a }, // roter Mittelpunkt
    ];
    for (const rg of rings) {
      const disc = new THREE.CircleGeometry(rg.r, 12);
      this.place(g, disc, 'hide', { y: 1.02 * sc, z: rg.z, tint: rg.col, baseDark: 0.96, topDark: 1.05, brighten: 1.06, shadow: false });
    }
    return g;
  }

  /** Kleiner Haufen runder Schleuder- oder Feldsteine (z. B. `k_range`, `k_barracks`). */
  stoneHeap(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; radius?: number; count?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);
    const R = opts.radius ?? 0.34;
    const count = opts.count ?? 10;
    const seed = opts.seed ?? 31;

    for (let i = 0; i < count; i++) {
      const layer = i < Math.ceil(count * 0.65) ? 0 : 1;
      const idx = layer === 0 ? i : i - Math.ceil(count * 0.65);
      const total = layer === 0 ? Math.ceil(count * 0.65) : Math.max(1, count - Math.ceil(count * 0.65));
      const a = (idx / total) * Math.PI * 2 + layer * 0.7 + hash01(seed + i) * 0.4;
      const dist = layer === 0 ? R * (0.45 + hash01(seed + i * 7) * 0.45) : R * 0.26 * (total > 1 ? 1 : 0);
      const sr = R * (0.24 + hash01(seed + i * 13) * 0.08);
      const st = new THREE.OctahedronGeometry(sr, 0);
      st.scale(1.12, 0.76, 0.95);
      applyTriplanarUV(st, 0.4);
      this.place(g, st, 'fieldstone', {
        x: Math.cos(a) * dist,
        y: sr * 0.6 + layer * sr * 1.18,
        z: Math.sin(a) * dist,
        ry: hash01(seed + i * 19) * Math.PI,
        baseDark: 0.80,
        brighten: 1.04 + hash01(seed + i * 23) * 0.22,
      });
    }
    return g;
  }

  // ── Epoche 1 (Lauf 2): Lager-, Werkzeug-, Natur- & Rohstoff-Bauteile ──

  /** Gegabelter Urzeit-Rundholzpfosten mit kleiner Y-Astgabel oben und optionaler Seilbindung. */
  forkedPost(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; h: number; r?: number; ry?: number; mat?: BauMatKey; rope?: boolean },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);
    const r = opts.r ?? 0.088;
    const mat = opts.mat ?? 'woodCut';
    const tint = mat === 'woodCut' ? 0xc8b292 : undefined;
    const stemH = Math.max(0.4, opts.h - 0.16);
    this.cyl(g, r * 0.88, r * 1.08, stemH, 6, mat, { y: -0.04, tint, baseDark: 0.86, topDark: 1.10, brighten: 1.08 });
    // Zwei kurze Y-Gabelzinken oben
    for (const sx of [-1, 1] as const) {
      this.poleBetween(
        g,
        [0, stemH - 0.10, 0],
        [sx * (r * 1.55), opts.h + 0.12, 0],
        r * 0.64,
        r * 0.45,
        mat,
        { seg: 5, tint, baseDark: 0.90, topDark: 1.12 },
      );
    }
    if (opts.rope !== false) {
      for (let w = 0; w < 2; w++) {
        const bind = new THREE.TorusGeometry(r * 1.16, 0.022, 4, 8);
        bind.rotateX(Math.PI / 2);
        this.place(g, bind, 'rope', { y: stemH - 0.09 + w * 0.045, brighten: 1.18 });
      }
    }
    return g;
  }

  /**
   * Schräges Urzeit-Fell-Pultdach (`s_stonestore`, `s_workbench`, `s_woodstore`):
   * Rundholz-Sparren, Querlatten mit Seilbindungen und überlappende genähte Hirschhaut-Bahnen.
   */
  hideCanopy(
    parent: THREE.Object3D,
    opts: {
      w: number;
      d: number;
      hBack: number;
      hFront: number;
      x?: number;
      y?: number;
      z?: number;
      ry?: number;
      rafters?: number;
      mat?: BauMatKey;
      seed?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z ?? 0);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const { w, d, hBack, hFront } = opts;
    const hw = w * 0.5;
    const hd = d * 0.5;
    const seed = opts.seed ?? 17;
    const mat = opts.mat ?? 'hide';
    const rafters = opts.rafters ?? 5;
    const rise = hFront - hBack;
    const slopeLen = Math.hypot(d, rise);
    const tiltX = -Math.atan2(rise, d); // +Z = vorn (hFront), -Z = hinten (hBack)
    const midY = (hFront + hBack) * 0.5;

    // 1. Sparren von hinten (-Z, hBack) nach vorn (+Z, hFront) – gut sichtbar überstehend
    for (let i = 0; i < rafters; i++) {
      const rx = rafters === 1 ? 0 : -hw + (i / (rafters - 1)) * w;
      this.poleBetween(
        g,
        [rx, hBack - 0.06, -hd - 0.24],
        [rx, hFront + 0.06, hd + 0.24],
        0.046,
        0.040,
        'woodCut',
        { seg: 5, tint: 0xcab496, baseDark: 0.90, topDark: 1.12 },
      );
    }
    // 2. Querpfetten vorn, mittig & hinten + Seilbindungen an den Kreuzungen
    for (const f of [-0.46, 0, 0.46]) {
      const py = midY + f * rise;
      const pz = f * d;
      this.poleBetween(
        g,
        [-hw - 0.28, py - 0.04, pz],
        [hw + 0.28, py - 0.04, pz],
        0.054,
        0.050,
        'woodCut',
        { seg: 5, tint: 0xc4ae90, baseDark: 0.88, topDark: 1.10 },
      );
      if (f !== 0) {
        for (let i = 0; i < rafters; i += 2) {
          const rx = rafters === 1 ? 0 : -hw + (i / (rafters - 1)) * w;
          const k = new THREE.TorusGeometry(0.062, 0.016, 4, 7);
          this.place(g, k, 'rope', { x: rx, y: py - 0.02, z: pz, brighten: 1.15 });
        }
      }
    }

    // 3. Organisch genähte Fell- oder Rindenbahnen (harmonische Naturtöne, weiche wellige Säume, beidseitig sichtbar!)
    const patchesX = Math.max(3, Math.round(w * 0.95));
    const patchesZ = 2;
    const palette = mat === 'hide'
      ? [0xebd5b2, 0xd9ba90, 0xe4caa2, 0xcba67c, 0xdfc298, 0xd2b086]
      : [0xdcba94, 0xc8a47c, 0xe4c49e, 0xba966e];
    const pw = (w + 0.16) / patchesX;
    const pd = (slopeLen + 0.16) / patchesZ;

    const roofFrame = new THREE.Group();
    roofFrame.position.set(0, midY + 0.125, 0);
    roofFrame.rotation.x = tiltX;
    g.add(roofFrame);

    for (let iz = 0; iz < patchesZ; iz++) {
      for (let ix = 0; ix < patchesX; ix++) {
        const px = -((patchesX - 1) * 0.5) * pw + ix * pw;
        const pz = -((patchesZ - 1) * 0.5) * pd + iz * pd;
        const subX = 3;
        const subZ = 2;
        const verts: number[] = [];
        const uvs: number[] = [];
        const idx: number[] = [];
        const ew = pw * 1.12;
        const ed = pd * 1.14;
        const thick = 0.032;
        // Oberseite (0..count-1) + Unterseite (count..2*count-1), damit steile Dächer (z. B. Werkplatz) auch von unten sichtbar bleiben
        for (let side = 0; side < 2; side++) {
          const dy = side === 0 ? 0 : -thick;
          for (let vz = 0; vz <= subZ; vz++) {
            const fz = vz / subZ;
            const isFrontEdge = iz === patchesZ - 1 && vz === subZ;
            const isBackEdge = iz === 0 && vz === 0;
            for (let vx = 0; vx <= subX; vx++) {
              const fx = vx / subX;
              const lx = px + (fx - 0.5) * ew;
              let lz = pz + (fz - 0.5) * ed;
              let sag = -Math.sin(fx * Math.PI) * 0.028 + (hash01(seed + ix * 13 + iz * 29 + vx * 5 + vz * 7) - 0.5) * 0.018;
              // Organisch welliger, leicht herunterhängender Fell-Saum an Vorder- & Hinterkante
              if (isFrontEdge || isBackEdge) {
                const wave = Math.sin(fx * Math.PI * 2 + ix * 1.7) * 0.09;
                lz += (isFrontEdge ? 1 : -1) * (0.04 + wave);
                sag -= 0.06 + Math.abs(wave) * 0.45;
              }
              verts.push(lx, sag + iz * 0.016 + dy, lz);
              uvs.push(fx * 1.1 + ix * 0.31, fz * 1.1 + iz * 0.43);
            }
          }
        }
        const st = subX + 1;
        const layerVerts = st * (subZ + 1);
        for (let vz = 0; vz < subZ; vz++) {
          for (let vx = 0; vx < subX; vx++) {
            const p00 = vz * st + vx;
            idx.push(p00, p00 + st, p00 + st + 1, p00, p00 + st + 1, p00 + 1);
            const b00 = layerVerts + p00;
            idx.push(b00, b00 + st + 1, b00 + st, b00, b00 + 1, b00 + st + 1);
          }
        }
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
        pGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
        pGeo.setIndex(idx);
        pGeo.computeVertexNormals();
        this.place(roofFrame, pGeo, mat, {
          tint: palette[(ix * 3 + iz * 5 + seed) % palette.length],
          baseDark: 0.90,
          topDark: 1.08,
          brighten: mat === 'hide' ? 1.06 : 1.24,
        });
      }
    }

    // 4. Zwei leichte Beschwerungs-Stangen sauber oben auf den Fellen (ohne Durchdringung)
    for (const f of [-0.34, 0.34]) {
      this.poleBetween(
        roofFrame,
        [-hw - 0.14, 0.105, f * slopeLen],
        [hw + 0.14, 0.105, f * slopeLen],
        0.028,
        0.026,
        'woodCut',
        { seg: 4, tint: 0xd2bc9c },
      );
    }
    return g;
  }

  /** Gebundene Schilfgarbe (aufrecht stehend oder schräg angelehnt, für Schilflager & Schilfsammler). */
  reedSheaf(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; h?: number; r?: number; rx?: number; ry?: number; rz?: number; tint?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.rx || opts.ry || opts.rz) g.rotation.set(opts.rx ?? 0, opts.ry ?? 0, opts.rz ?? 0);
    parent.add(g);

    const h = opts.h ?? 1.28;
    const r = opts.r ?? 0.21;
    const pts = [
      new THREE.Vector2(r * 0.96, 0),
      new THREE.Vector2(r * 0.82, h * 0.22),
      new THREE.Vector2(r * 0.62, h * 0.50),
      new THREE.Vector2(r * 0.88, h * 0.84),
      new THREE.Vector2(r * 1.04, h * 0.98),
      new THREE.Vector2(r * 0.18, h),
    ];
    const geo = new THREE.LatheGeometry(pts, 8);
    applyTriplanarUV(geo, 0.65);
    this.place(g, geo, 'thatch', {
      tint: opts.tint ?? 0xd8c896,
      baseDark: 0.78,
      topDark: 1.12,
      brighten: 1.06,
    });
    const band = new THREE.TorusGeometry(r * 0.64, 0.022, 4, 9);
    band.rotateX(Math.PI / 2);
    this.place(g, band, 'rope', { y: h * 0.50, brighten: 1.12 });
    return g;
  }

  /** Sortierter Steinhaufen: `'flint'` (dunkler Feuerstein), `'pebble'` (runde Flusskiesel) oder `'boulder'` (Feldsteine). */
  stoneCluster(
    parent: THREE.Object3D,
    opts: {
      x: number;
      y?: number;
      z: number;
      radius?: number;
      count?: number;
      kind?: 'flint' | 'pebble' | 'boulder';
      seed?: number;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const R = opts.radius ?? 0.55;
    const kind = opts.kind ?? 'boulder';
    const count = opts.count ?? (kind === 'pebble' ? 18 : 13);
    const seed = opts.seed ?? 17;
    const mat: BauMatKey = kind === 'flint' ? 'flint' : 'fieldstone';

    // Kuppelförmiger Kern unter dem Haufen, damit er voll und hoch aufgeschüttet wirkt (sehr dreiecksparend!)
    const coreH = R * (kind === 'boulder' ? 0.54 : 0.44);
    const core = new THREE.SphereGeometry(R * 0.86, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.5);
    core.scale(1, coreH / (R * 0.86), 0.94);
    applyTriplanarUV(core, 0.65);
    this.place(g, core, mat, {
      y: -0.02,
      tint: kind === 'flint' ? 0x484e58 : kind === 'pebble' ? 0xb4a288 : 0xbdb6a8,
      baseDark: 0.72,
      topDark: 1.04,
      brighten: kind === 'flint' ? 1.10 : 1.12,
    });

    // Dichte Steine auf 3 konzentrischen Lagen (Basis, Schulter, Kuppe) mit sparsamer Octahedron/Icosahedron-Geometrie
    for (let i = 0; i < count; i++) {
      const layer = i < Math.ceil(count * 0.52) ? 0 : i < Math.ceil(count * 0.84) ? 1 : 2;
      const inLayer = layer === 0
        ? i / Math.ceil(count * 0.52)
        : layer === 1
          ? (i - Math.ceil(count * 0.52)) / Math.max(1, Math.ceil(count * 0.84) - Math.ceil(count * 0.52))
          : (i - Math.ceil(count * 0.84)) / Math.max(1, count - Math.ceil(count * 0.84));
      const a = inLayer * Math.PI * 2 + layer * 0.9 + (hash01(seed + i * 29) - 0.5) * 0.35;
      const rFrac = layer === 0 ? 0.68 + hash01(seed + i * 17) * 0.24 : layer === 1 ? 0.34 + hash01(seed + i * 19) * 0.20 : hash01(seed + i * 23) * 0.14;
      const sr = R * (kind === 'boulder' ? 0.31 : kind === 'flint' ? 0.24 : 0.18) * (0.86 + hash01(seed + i * 11) * 0.28);
      const st = kind === 'pebble' ? new THREE.IcosahedronGeometry(sr, 0) : new THREE.OctahedronGeometry(sr, 0);
      if (kind === 'pebble') {
        st.scale(1.18, 0.58 + hash01(seed + i * 7) * 0.14, 0.94);
      } else if (kind === 'flint') {
        st.scale(1.22, 0.74, 0.86);
      } else {
        st.scale(1.14, 0.86, 0.96);
      }
      applyTriplanarUV(st, 0.45);
      // Feuersteinknollen haben teils helle graue Kreide-Rinde + dunkle Schlagflächen
      const useRind = kind === 'flint' && i % 3 === 0;
      const tint = kind === 'pebble'
        ? [0xdfd2bc, 0xcabca6, 0xe8dcc8, 0xbcb09d][i % 4]
        : kind === 'flint'
          ? (useRind ? 0xc2beb4 : [0x505862, 0x3a4048, 0x687280][i % 3])
          : [0xdce0e2, 0xc8ccd0, 0xe6e8ea][i % 3];
      const yPos = layer === 0 ? sr * 0.44 : layer === 1 ? coreH * 0.56 + sr * 0.28 : coreH * 0.92 + sr * 0.24;
      this.place(g, st, useRind ? 'fieldstone' : mat, {
        x: Math.cos(a) * R * rFrac,
        y: yPos,
        z: Math.sin(a) * R * rFrac,
        rx: hash01(seed + i * 31) * 0.5,
        ry: hash01(seed + i * 37) * Math.PI,
        tint,
        baseDark: 0.84,
        topDark: 1.12,
        brighten: useRind ? 1.18 : kind === 'flint' ? 1.22 : 1.24,
      });
    }
    return g;
  }

  /**
   * Urzeit-Werkzeuggestell (`s_toolstore`, `s_workbench`):
   * Aststangen-Gestell mit Steinbeilen, Steinhämmern, Holzschäften und Faustkeilen auf einer Ablage.
   */
  stoneToolRack(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; w?: number; h?: number; ry?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 1.48;
    const h = opts.h ?? 1.25;
    const hw = w * 0.48;

    // A-Stützen + Querstangen + untere Ablagestangen
    for (const sx of [-1, 1] as const) {
      this.poleBetween(g, [sx * hw, -0.02, 0.28], [sx * hw, h, -0.06], 0.042, 0.032, 'woodCut', { seg: 5, tint: 0xbca486 });
      this.poleBetween(g, [sx * hw, -0.02, -0.28], [sx * hw, h * 0.94, 0.04], 0.038, 0.030, 'woodCut', { seg: 5, tint: 0xb29a7c });
      this.poleBetween(g, [sx * hw, 0.34, 0.22], [sx * hw, 0.34, -0.22], 0.028, 0.028, 'woodCut', { seg: 4, tint: 0xb29a7c });
    }
    this.poleBetween(g, [-hw - 0.14, h * 0.84, 0], [hw + 0.14, h * 0.84, 0], 0.036, 0.034, 'woodCut', { seg: 5, tint: 0xc6ae90 });
    this.poleBetween(g, [-hw - 0.10, 0.38, 0.14], [hw + 0.10, 0.38, 0.14], 0.030, 0.028, 'woodCut', { seg: 4, tint: 0xc0a888 });
    this.poleBetween(g, [-hw - 0.10, 0.38, -0.06], [hw + 0.10, 0.38, -0.06], 0.030, 0.028, 'woodCut', { seg: 4, tint: 0xc0a888 });

    // 3 Steinbeile & 2 Steinhämmer schräg stehend / eingehängt + 2 bloße Holzschäfte
    const slots = 6;
    for (let i = 0; i < slots; i++) {
      const tx = -hw * 0.78 + (i / (slots - 1)) * (hw * 1.56);
      const topY = h * 0.92 + (i % 2) * 0.08;
      this.poleBetween(g, [tx, 0.02, 0.18], [tx, topY, -0.05], 0.024, 0.020, 'woodCut', { seg: 4, tint: 0xd4bc98 });
      if (i < 3) {
        // Steinbeil-Klinge (geschlagener Feuerstein, quer gebunden)
        const blade = new THREE.OctahedronGeometry(0.11, 0);
        blade.scale(1.35, 0.55, 0.42);
        this.place(g, blade, 'flint', { x: tx + 0.04, y: topY - 0.06, z: -0.04, ry: 0.2, brighten: 1.25 });
        const bind = new THREE.TorusGeometry(0.048, 0.014, 4, 6);
        this.place(g, bind, 'rope', { x: tx, y: topY - 0.06, z: -0.04 });
      } else if (i < 5) {
        // Schwerer Steinhämmer-Kopf
        const hammer = new THREE.DodecahedronGeometry(0.095, 0);
        hammer.scale(1.25, 0.80, 0.85);
        this.place(g, hammer, 'fieldstone', { x: tx, y: topY - 0.05, z: -0.04, brighten: 1.18 });
        const bind = new THREE.TorusGeometry(0.052, 0.015, 4, 6);
        this.place(g, bind, 'rope', { x: tx, y: topY - 0.05, z: -0.04 });
      }
    }

    // 4 Faustkeile (flache tropfenförmige Feuerstein-Klingen) auf der unteren Ablage
    for (let i = 0; i < 4; i++) {
      const fx = -hw * 0.60 + i * (hw * 0.40);
      const keil = new THREE.OctahedronGeometry(0.085, 0);
      keil.scale(0.85, 0.34, 1.35);
      this.place(g, keil, 'flint', { x: fx, y: 0.42, z: 0.05, ry: i * 0.55, brighten: 1.28 });
    }
    return g;
  }

  /** Aufgerolltes Faserseil (2–3 Ringe, für Werkplatz, Schilflager, Schilfsammler). */
  ropeCoil(parent: THREE.Object3D, opts: { x: number; y?: number; z: number; r?: number; turns?: number }): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);
    const r = opts.r ?? 0.24;
    const turns = opts.turns ?? 3;
    for (let i = 0; i < turns; i++) {
      const t = new THREE.TorusGeometry(r - i * 0.048, 0.026, 5, 11);
      t.rotateX(Math.PI / 2);
      this.place(g, t, 'rope', { y: 0.028 + i * 0.022, brighten: 1.08 });
    }
    return g;
  }

  /** Offener geflochtener Korb gefüllt mit Waldbeeren (rot oder dunkelblau, für Vorratsgrube & Sammelplatz). */
  berryBasket(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; r?: number; h?: number; berryTint?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);
    const r = opts.r ?? 0.26;
    const h = opts.h ?? 0.28;
    const seed = opts.seed ?? 11;
    this.openBasket(g, { x: 0, z: 0, r, h });
    const mound = new THREE.SphereGeometry(r * 0.86, 6, 3, 0, Math.PI * 2, 0, Math.PI * 0.5);
    mound.scale(1, 0.45, 1);
    const col = opts.berryTint ?? 0x9c2632;
    const altCol = new THREE.Color(col).multiplyScalar(0.76).getHex();
    this.place(g, mound, 'berry', { y: h * 0.80, tint: col, baseDark: 0.78, topDark: 1.08 });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + hash01(seed + i) * 0.4;
      const rr = r * (0.28 + hash01(seed + i * 7) * 0.40);
      const b = new THREE.OctahedronGeometry(0.044, 0);
      this.place(g, b, 'berry', {
        x: Math.cos(a) * rr,
        y: h * 0.92 + (1 - rr / r) * 0.08,
        z: Math.sin(a) * rr,
        tint: i % 2 === 0 ? col : altCol,
        shadow: false,
      });
    }
    return g;
  }

  /** Urzeitlicher Rundholz-Schlitten / Travois (für Steinsammler & Holzlager). */
  woodSledge(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; ry?: number; loaded?: boolean; scale?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    const sc = opts.scale ?? 1.0;
    parent.add(g);

    // Zwei lange Kufen-Stangen (vorn leicht aufgebogen / enger laufend wie ein Travois)
    for (const sx of [-1, 1] as const) {
      this.poleBetween(g, [sx * 0.44 * sc, 0.05 * sc, -0.82 * sc], [sx * 0.34 * sc, 0.06 * sc, 0.62 * sc], 0.052 * sc, 0.046 * sc, 'woodCut', { seg: 5, tint: 0xc8b090 });
      this.poleBetween(g, [sx * 0.34 * sc, 0.06 * sc, 0.62 * sc], [sx * 0.24 * sc, 0.30 * sc, 1.16 * sc], 0.044 * sc, 0.036 * sc, 'woodCut', { seg: 5, tint: 0xd0b896 });
    }
    // 4 gebundene Querhölzer als Ladefläche + seitliche Ladekante
    for (let i = 0; i < 4; i++) {
      const qz = (-0.64 + i * 0.38) * sc;
      const qw = (0.48 - i * 0.02) * sc;
      this.poleBetween(g, [-qw, 0.11 * sc, qz], [qw, 0.11 * sc, qz], 0.040 * sc, 0.040 * sc, 'woodCut', { seg: 5, tint: 0xd2ba98 });
      for (const sx of [-1, 1] as const) {
        const k = new THREE.TorusGeometry(0.056 * sc, 0.015 * sc, 4, 6);
        this.place(g, k, 'rope', { x: sx * (qw - 0.06 * sc), y: 0.09 * sc, z: qz, brighten: 1.16 });
      }
    }
    // Ziehseil-Schlaufe vorn
    this.poleBetween(g, [-0.24 * sc, 0.28 * sc, 1.10 * sc], [0.24 * sc, 0.28 * sc, 1.10 * sc], 0.018 * sc, 0.018 * sc, 'rope', { seg: 4, shadow: false });
    if (opts.loaded) {
      // 6 kräftige, klar sichtbare hellgraue Feldsteinbrocken auf der Ladefläche!
      const loads: Array<[number, number, number, number]> = [
        [-0.18, 0.24, -0.44, 0.20],
        [0.16, 0.23, -0.40, 0.19],
        [-0.16, 0.24, -0.02, 0.21],
        [0.18, 0.23, 0.02, 0.19],
        [0.0, 0.25, 0.30, 0.18],
        [0.02, 0.42, -0.18, 0.21],
      ];
      loads.forEach(([lx, ly, lz, lr], i) => {
        const rock = new THREE.DodecahedronGeometry(lr * sc, 0);
        rock.scale(1.16, 0.84, 1.02);
        applyTriplanarUV(rock, 0.5);
        this.place(g, rock, 'fieldstone', {
          x: lx * sc,
          y: ly * sc,
          z: lz * sc,
          ry: i * 0.9,
          tint: [0xdadcd8, 0xcaccc8, 0xe4e6e2][i % 3],
          baseDark: 0.84,
          topDark: 1.14,
          brighten: 1.24,
        });
      });
    }
    return g;
  }

  /** Ausgehöhlter Urzeit-Einbaum (Rinden-Rumpf, helles ausgehöhltem Inneres, Sitzbrett & Holzpaddel). */
  dugoutCanoe(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; len?: number; w?: number; ry?: number; rx?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    if (opts.rx) g.rotation.x = opts.rx;
    parent.add(g);

    const len = opts.len ?? 2.85;
    const w = opts.w ?? 0.68;
    const h = 0.38;

    // Außenrumpf (leicht gebogener ausgehöhlter Stamm: Querschnitte entlang Z)
    const segsZ = 8;
    const profPts: Array<[number, number]> = [
      [-0.50, 0.96],
      [-0.50, 0.42],
      [-0.32, 0.06],
      [0.0, 0.0],
      [0.32, 0.06],
      [0.50, 0.42],
      [0.50, 0.96],
      [0.36, 0.96],
      [0.30, 0.24],
      [0.0, 0.18],
      [-0.30, 0.24],
      [-0.36, 0.96],
    ];
    const verts: number[] = [];
    const uvs: number[] = [];
    const idx: number[] = [];
    const np = profPts.length;
    for (let iz = 0; iz <= segsZ; iz++) {
      const fz = iz / segsZ;
      const z = (fz - 0.5) * len;
      const taper = Math.sin(fz * Math.PI);
      const widthSc = Math.max(0.08, Math.pow(taper, 0.55));
      const rocker = Math.pow((fz - 0.5) * 2, 2) * 0.14;
      for (let ip = 0; ip < np; ip++) {
        const [px, py] = profPts[ip];
        verts.push(px * w * widthSc, py * h + rocker, z);
        uvs.push(ip / np * 2.0, fz * 2.4);
      }
    }
    for (let iz = 0; iz < segsZ; iz++) {
      for (let ip = 0; ip < np; ip++) {
        const ip2 = (ip + 1) % np;
        const a = iz * np + ip;
        const b = iz * np + ip2;
        const c = (iz + 1) * np + ip2;
        const d = (iz + 1) * np + ip;
        idx.push(a, c, b, a, d, c);
      }
    }
    const hull = new THREE.BufferGeometry();
    hull.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    hull.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    hull.setIndex(idx);
    hull.computeVertexNormals();
    this.place(g, hull, 'bark', { baseDark: 0.72, topDark: 1.04, brighten: 1.08 });

    // Zwei Sitz-Querhölzer im Inneren + Holzpaddel quer darüber
    for (const sz of [-len * 0.16, len * 0.18]) {
      this.box(g, w * 0.74, 0.045, 0.16, 'woodCut', { y: h * 0.68, z: sz, tint: 0xc2a47e });
    }
    // Urzeit-Paddel (Stiel + schmales Blatt) schräg im Einbaum
    this.poleBetween(g, [-0.14, h * 0.78, -len * 0.30], [0.16, h * 0.94, len * 0.24], 0.022, 0.022, 'woodCut', { seg: 4, tint: 0xd0b48e });
    this.box(g, 0.15, 0.025, 0.42, 'woodCut', { x: 0.18, y: h * 0.93, z: len * 0.32, ry: 0.22, tint: 0xcab08a });
    return g;
  }

  /**
   * Wilder Beeren- oder Haselstrauch (`r_bushes`, `r_hunt`):
   * Nutzt die vorhandene CC0-Laubtextur (`foliage` = `oak_cluster.webp`, 0 KB neu), sehr sparsam (~30–50 Dreiecke).
   */
  bushCluster(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; scale?: number; berries?: boolean; berryTint?: number; tint?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const sc = opts.scale ?? 1.0;
    const s = opts.seed ?? 17;

    // 3 kleine verholzte Zweige als Basis
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + hash01(s + i * 7);
      this.poleBetween(
        g,
        [0, 0, 0],
        [Math.cos(a) * 0.34 * sc, 0.56 * sc, Math.sin(a) * 0.34 * sc],
        0.028 * sc,
        0.016 * sc,
        'bark',
        { seg: 4, shadow: false },
      );
    }

    // 6 räumlich geneigte gewölbte Blatt-Karten (`foliage`, je 4 Dreiecke → 24 Dreiecke pro Busch!)
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const tintCol = new THREE.Color(opts.tint ?? 0x9eb878);

    const addCard = (cx: number, cy: number, cz: number, r: number, rx: number, ry: number, rz: number, ao: number) => {
      const base = pos.length / 3;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      const pts: Array<[number, number, number, number, number, number]> = [
        [0, r * 0.22, 0, 0.5, 0.5, ao * 0.92],
        [-r, 0, -r, 0, 0, ao],
        [r, 0, -r, 1, 0, ao],
        [r, 0, r, 1, 1, ao],
        [-r, 0, r, 0, 1, ao],
      ];
      for (const [lx, ly, lz, u, vv, aVal] of pts) {
        v.set(lx, ly, lz).applyQuaternion(q);
        pos.push(cx + v.x, cy + v.y, cz + v.z);
        n.set(cx + v.x, Math.max(0.3, cy + v.y), cz + v.z).normalize();
        norm.push(n.x, n.y, n.z);
        uv.push(u, vv);
        col.push(tintCol.r * aVal, tintCol.g * aVal, tintCol.b * aVal);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4, base, base + 4, base + 1);
    };

    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + hash01(s + i * 11) * 0.5;
      addCard(
        Math.cos(a) * 0.34 * sc,
        (0.42 + (i % 2) * 0.14) * sc,
        Math.sin(a) * 0.34 * sc,
        0.58 * sc,
        0.52,
        a,
        0.22,
        0.82 + (i % 2) * 0.08,
      );
    }
    addCard(0, 0.72 * sc, 0, 0.64 * sc, 0.18, hash01(s) * Math.PI, -0.14, 0.98);

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fGeo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    fGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    fGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    fGeo.setIndex(idx);
    this.place(g, fGeo, 'foliage', { shadow: true });

    // Optionale sichtbare Beeren-Trauben auf der Außenhülle
    if (opts.berries) {
      const bTint = opts.berryTint ?? 0xb82430;
      for (let i = 0; i < 9; i++) {
        const a = hash01(s + i * 19) * Math.PI * 2;
        const elev = 0.36 + hash01(s + i * 23) * 0.52;
        const rr = (0.58 - (elev - 0.36) * 0.45) * sc;
        const b = new THREE.OctahedronGeometry(0.052 * sc, 0);
        this.place(g, b, 'berry', {
          x: Math.cos(a) * rr,
          y: elev * sc,
          z: Math.sin(a) * rr,
          tint: bTint,
          baseDark: 0.85,
          topDark: 1.12,
          shadow: false,
        });
      }
    }
    return g;
  }

  /**
   * Sparsamer Waldrand-Baum (`r_hunt`, `r_bushes`):
   * Rindenstamm + echte CC0-Blatt-/Nadelkarten aus `grund/` (`pineBough` / `foliage`, ~60–90 Dreiecke).
   */
  edgeTree(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; kind?: 'pine' | 'oak'; scale?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const sc = opts.scale ?? 1.0;
    const s = opts.seed ?? 23;
    const kind = opts.kind ?? 'pine';

    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];

    const addCard = (cx: number, cy: number, cz: number, r: number, rx: number, ry: number, rz: number, ao: number, tint: THREE.Color) => {
      const base = pos.length / 3;
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz));
      const v = new THREE.Vector3();
      const n = new THREE.Vector3();
      const pts: Array<[number, number, number, number, number, number]> = [
        [0, r * 0.22, 0, 0.5, 0.5, ao * 0.90],
        [-r, 0, -r, 0, 0, ao],
        [r, 0, -r, 1, 0, ao],
        [r, 0, r, 1, 1, ao],
        [-r, 0, r, 0, 1, ao],
      ];
      for (const [lx, ly, lz, u, vv, aVal] of pts) {
        v.set(lx, ly, lz).applyQuaternion(q);
        pos.push(cx + v.x, cy + v.y, cz + v.z);
        n.set(cx + v.x, Math.max(0.3, cy + v.y - 0.8 * sc), cz + v.z).normalize();
        norm.push(n.x, n.y, n.z);
        uv.push(u, vv);
        col.push(tint.r * aVal, tint.g * aVal, tint.b * aVal);
      }
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3, base, base + 3, base + 4, base, base + 4, base + 1);
    };

    if (kind === 'pine') {
      this.cyl(g, 0.07 * sc, 0.21 * sc, 3.8 * sc, 6, 'bark', { y: 0, baseDark: 0.72 });
      const tint = new THREE.Color(0x94ad88);
      const tiers = [
        { y: 1.25, r: 1.35, tilt: 0.36, n: 4, ao: 0.68 },
        { y: 2.00, r: 1.15, tilt: 0.32, n: 4, ao: 0.80 },
        { y: 2.75, r: 0.90, tilt: 0.28, n: 3, ao: 0.90 },
        { y: 3.45, r: 0.62, tilt: 0.22, n: 3, ao: 1.00 },
        { y: 4.02, r: 0.38, tilt: 0.14, n: 2, ao: 1.06 },
      ];
      tiers.forEach((t, ti) => {
        for (let k = 0; k < t.n; k++) {
          const a = (k / t.n) * Math.PI * 2 + ti * 0.78 + hash01(s + ti) * 0.6;
          const off = t.r * 0.22 * sc;
          addCard(Math.cos(a) * off, t.y * sc, Math.sin(a) * off, t.r * sc, t.tilt * Math.sin(a), a, -t.tilt * Math.cos(a), t.ao, tint);
        }
      });
      const crown = new THREE.BufferGeometry();
      crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      crown.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      crown.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      crown.setIndex(idx);
      this.place(g, crown, 'pineBough', { shadow: true });
    } else {
      this.cyl(g, 0.14 * sc, 0.26 * sc, 2.2 * sc, 6, 'bark', { y: 0, baseDark: 0.72 });
      for (let b = 0; b < 3; b++) {
        const a = (b / 3) * Math.PI * 2 + 0.4;
        this.poleBetween(g, [0, 1.5 * sc, 0], [Math.cos(a) * 0.68 * sc, 2.35 * sc, Math.sin(a) * 0.68 * sc], 0.08 * sc, 0.05 * sc, 'bark', { seg: 4 });
      }
      const tint = new THREE.Color(0xa6bf82);
      const lobes: Array<[number, number, number, number, number]> = [
        [0, 3.25, 0, 1.15, 1.02],
        [0.78, 2.68, 0.38, 1.02, 0.90],
        [-0.75, 2.74, 0.44, 1.00, 0.92],
        [0.25, 2.65, -0.78, 1.02, 0.88],
        [-0.58, 2.48, -0.62, 0.96, 0.84],
        [0.88, 2.15, -0.28, 0.92, 0.78],
        [-0.84, 2.18, -0.15, 0.90, 0.80],
      ];
      lobes.forEach(([lx, ly, lz, lr, ao], li) => {
        addCard(lx * sc, ly * sc, lz * sc, lr * sc, 0.36, li * 1.15 + s, -0.24, ao, tint);
        addCard(lx * sc, (ly + 0.06) * sc, lz * sc, lr * 0.92 * sc, 0.92, li * 1.15 + 1.57 + s, 0.22, ao * 0.92, tint);
      });
      const crown = new THREE.BufferGeometry();
      crown.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      crown.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
      crown.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      crown.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      crown.setIndex(idx);
      this.place(g, crown, 'foliage', { shadow: true });
    }
    return g;
  }

  /**
   * Schilf-Büschel aus gekreuzten CC0-Schilfkarten (`reedsCard` = `reeds.webp`, 6 Dreiecke je Büschel)
   * mit optionalen braunen Rohrkolben (Typha) für `r_reeds`.
   */
  reedClump(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; w?: number; h?: number; ry?: number; tint?: number; cattails?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 0.95;
    const h = opts.h ?? 1.25;
    const planes = 3;
    const pos: number[] = [];
    const norm: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    let base = 0;
    for (let p = 0; p < planes; p++) {
      const a = (p / planes) * Math.PI;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const hw = w * 0.5;
      pos.push(-hw * ca, 0, -hw * sa, hw * ca, 0, hw * sa, hw * ca, h, hw * sa, -hw * ca, h, -hw * sa);
      norm.push(-sa * 0.3, 0.95, ca * 0.3, sa * 0.3, 0.95, -ca * 0.3, sa * 0.2, 0.98, -ca * 0.2, -sa * 0.2, 0.98, ca * 0.2);
      uv.push(0, 0, 1, 0, 1, 1, 0, 1);
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      base += 4;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    this.place(g, geo, 'reedsCard', { tint: opts.tint ?? 0xc8d29e, baseDark: 0.72, topDark: 1.08, shadow: false });

    const cats = opts.cattails ?? 0;
    for (let i = 0; i < cats; i++) {
      const a = (i / Math.max(1, cats)) * Math.PI * 2 + 0.5;
      const ox = Math.cos(a) * w * 0.22;
      const oz = Math.sin(a) * w * 0.22;
      const ch = h * (0.78 + (i % 2) * 0.14);
      this.cyl(g, 0.014, 0.018, ch, 4, 'thatch', { x: ox, y: 0, z: oz, tint: 0x8ea062, shadow: false });
      this.cyl(g, 0.036, 0.036, 0.22, 5, 'bark', { x: ox, y: ch * 0.74, z: oz, tint: 0x583622, shadow: false });
    }
    return g;
  }

  /** Trockengestell mit getrockneten Fleischstreifen und aufgespanntem Fell (für `r_hunt`). */
  meatDryingRack(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; w?: number; h?: number; ry?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const w = opts.w ?? 1.75;
    const h = opts.h ?? 1.48;
    const hw = w * 0.48;

    // Zwei gegabelte Endpfosten + Querstange + schräge Abstützungen
    for (const sx of [-1, 1] as const) {
      this.forkedPost(g, { x: sx * hw, z: 0, h, r: 0.055 });
      this.poleBetween(g, [sx * hw, -0.02, -0.45], [sx * hw, h * 0.72, 0], 0.038, 0.030, 'woodCut', { seg: 4, tint: 0xbba284 });
    }
    this.poleBetween(g, [-hw - 0.18, h - 0.04, 0], [hw + 0.18, h - 0.04, 0], 0.042, 0.040, 'woodCut', { seg: 5, tint: 0xc8b294 });

    // Links: aufgehängtes halbes Hirschfell (gut sichtbar & warm beleuchtet)
    const sh = new THREE.Shape();
    sh.moveTo(-0.38, 0);
    sh.lineTo(0.38, 0);
    sh.quadraticCurveTo(0.28, -0.46, 0.36, -0.88);
    sh.quadraticCurveTo(0, -0.76, -0.36, -0.88);
    sh.quadraticCurveTo(-0.28, -0.46, -0.38, 0);
    const fGeo = new THREE.ExtrudeGeometry(sh, { depth: 0.036, bevelEnabled: false, curveSegments: 4 });
    applyTriplanarUV(fGeo, 0.65);
    this.place(g, fGeo, 'hide', { x: -hw * 0.42, y: h - 0.04, z: -0.018, tint: 0xf4dec0, baseDark: 0.90, topDark: 1.12, brighten: 1.12 });

    // Rechts: 5 hängende Streifen geräuchertes/getrocknetes Fleisch
    for (let i = 0; i < 5; i++) {
      const mx = hw * 0.08 + i * (hw * 0.21);
      const mh = 0.48 + (i % 3) * 0.11;
      const mw = 0.095 + (i % 2) * 0.025;
      this.box(g, mw, mh, 0.052, 'meat', {
        x: mx,
        y: h - 0.08 - mh,
        z: (i % 2 === 0 ? 0.02 : -0.02),
        ry: (i - 2) * 0.12,
        tint: i % 2 === 0 ? 0xc85442 : 0x9c382c,
        baseDark: 0.88,
        topDark: 1.14,
        brighten: 1.18,
      });
    }
    return g;
  }

  /** Einfaches erlegtes Wildtier (liegender Hirsch mit Geweih auf Zweigen, schlicht & respektvoll für `r_hunt`). */
  fallenDeer(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; ry?: number; scale?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    const sc = opts.scale ?? 1.0;
    parent.add(g);

    // Unterlage aus ein paar Zweigen
    for (let i = 0; i < 5; i++) {
      const a = -0.35 + i * 0.18;
      this.poleBetween(g, [-0.65 * sc, 0.02, -0.38 * sc + i * 0.18 * sc], [0.65 * sc, 0.03, -0.32 * sc + i * 0.16 * sc + a * 0.1], 0.024 * sc, 0.020 * sc, 'bark', { seg: 4, shadow: false });
    }

    // Liegende Körperform (warm-hellbrauner Hirsch mit hellem Bauch, Hals, Kopf, 4 angewinkelten Läufen, Geweih)
    const body = new THREE.SphereGeometry(0.33 * sc, 8, 6);
    body.scale(1.88, 0.74, 0.92);
    applyTriplanarUV(body, 0.7);
    this.place(g, body, 'hide', { x: 0, y: 0.24 * sc, z: 0, tint: 0xd8a06e, baseDark: 0.84, topDark: 1.14, brighten: 1.16 });
    // Heller Bauchstreifen an der vorderen Seite (+Z)
    const belly = new THREE.SphereGeometry(0.24 * sc, 7, 5);
    belly.scale(1.65, 0.50, 0.56);
    this.place(g, belly, 'hide', { x: 0, y: 0.17 * sc, z: 0.14 * sc, tint: 0xf4e4c8, baseDark: 0.92, topDark: 1.12, brighten: 1.12 });

    // Hals & Kopf nach rechts (+X)
    this.poleBetween(g, [0.44 * sc, 0.24 * sc, 0], [0.80 * sc, 0.23 * sc, 0.14 * sc], 0.145 * sc, 0.105 * sc, 'hide', { seg: 6, tint: 0xd09866, brighten: 1.14 });
    const head = new THREE.SphereGeometry(0.13 * sc, 7, 5);
    head.scale(1.48, 0.82, 0.85);
    this.place(g, head, 'hide', { x: 0.90 * sc, y: 0.20 * sc, z: 0.22 * sc, ry: -0.42, tint: 0xc88e5e, brighten: 1.14 });

    // Geweih-Stangen am Kopf (heller Knochen)
    for (const sz of [-1, 1] as const) {
      this.poleBetween(g, [0.82 * sc, 0.26 * sc, 0.18 * sc + sz * 0.04 * sc], [0.64 * sc, 0.48 * sc, 0.34 * sc + sz * 0.14 * sc], 0.025 * sc, 0.014 * sc, 'bone', { seg: 4 });
      this.poleBetween(g, [0.72 * sc, 0.37 * sc, 0.27 * sc + sz * 0.09 * sc], [0.76 * sc, 0.52 * sc, 0.42 * sc + sz * 0.14 * sc], 0.017 * sc, 0.009 * sc, 'bone', { seg: 4 });
    }

    // 4 leicht angewinkelte Läufe zur Seite (+Z)
    for (const [lx, lz] of [[0.34, 0.16], [0.24, 0.12], [-0.36, 0.14], [-0.46, 0.10]] as const) {
      this.poleBetween(g, [lx * sc, 0.18 * sc, lz * sc], [(lx + 0.08) * sc, 0.07 * sc, (lz + 0.42) * sc], 0.046 * sc, 0.028 * sc, 'hide', { seg: 4, tint: 0xc28a5c, brighten: 1.12 });
    }
    return g;
  }

  /** Getarnte Jäger-Fallgrube mit dunkler Grube, Erdrand und gekreuzten Zweigen (für `r_hunt`). */
  pitfallTrap(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; r?: number; ry?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    if (opts.ry) g.rotation.y = opts.ry;
    parent.add(g);

    const r = opts.r ?? 0.92;
    // Dunkle Grubenöffnung am Boden + leicht erhöhter Erdwall rundherum
    const pit = new THREE.CircleGeometry(r * 0.86, 12);
    pit.rotateX(-Math.PI / 2);
    this.place(g, pit, 'coal', { y: 0.015, baseDark: 0.22, topDark: 0.28, shadow: false });
    const rim = new THREE.TorusGeometry(r * 0.92, 0.14, 5, 12);
    rim.rotateX(Math.PI / 2);
    rim.scale(1, 0.45, 1);
    this.place(g, rim, 'earthPad', { y: 0.04, tint: 0x9c8262, baseDark: 0.78, topDark: 1.02 });

    // Gekreuzte dünne Zweige als deutlich sichtbares Tarn-Gitter über der Grube
    for (let i = 0; i < 8; i++) {
      const off = -r * 0.66 + (i / 7) * (r * 1.32);
      const halfL = Math.sqrt(Math.max(0.08, r * r - off * off * 0.85)) + 0.20;
      const horiz = i % 2 === 0;
      const a: [number, number, number] = horiz ? [-halfL, 0.09 + (i % 3) * 0.018, off] : [off, 0.11 + (i % 2) * 0.018, -halfL];
      const b: [number, number, number] = horiz ? [halfL, 0.10, off + 0.08] : [off - 0.06, 0.09, halfL];
      this.poleBetween(g, a, b, 0.028, 0.022, 'woodCut', { seg: 4, tint: 0xd8c29e, brighten: 1.20, shadow: false });
    }
    return g;
  }

  /** Flacher Feuerstein-Ambossstein mit Feuersteinsplittern & Knochenwerkzeugen (`s_workbench`, `r_stones`). */
  flintAnvil(
    parent: THREE.Object3D,
    opts: { x: number; y?: number; z: number; r?: number; h?: number; seed?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y ?? 0, opts.z);
    parent.add(g);

    const r = opts.r ?? 0.56;
    const h = opts.h ?? 0.42;
    const seed = opts.seed ?? 11;
    // Schwerer flacher Amboss-Block aus Feldstein
    const slab = new THREE.CylinderGeometry(r * 0.92, r * 1.06, h, 9);
    const pos = slab.getAttribute('position');
    for (let i = 0; i < pos.count; i++) {
      const px = pos.getX(i);
      const pz = pos.getZ(i);
      const ang = Math.atan2(pz, px);
      const wob = 0.90 + hash01(Math.round(ang * 5) + seed) * 0.20;
      pos.setX(i, px * wob);
      pos.setZ(i, pz * wob);
    }
    slab.computeVertexNormals();
    slab.translate(0, h * 0.5, 0);
    applyTriplanarUV(slab, 0.75);
    this.place(g, slab, 'fieldstone', { baseDark: 0.78, topDark: 1.12, brighten: 1.18 });

    // Dunkler Feuersteinkern, Schlagstein & Knochen-Retuscheur auf der Oberseite
    const core = new THREE.OctahedronGeometry(0.13, 0);
    core.scale(1.15, 0.72, 0.95);
    this.place(g, core, 'flint', { x: -0.06, y: h + 0.07, z: -0.04, ry: 0.5, brighten: 1.25 });
    const hammer = new THREE.IcosahedronGeometry(0.085, 0);
    hammer.scale(1.1, 0.78, 0.9);
    this.place(g, hammer, 'fieldstone', { x: 0.22, y: h + 0.05, z: 0.08, tint: 0xd6cab6, brighten: 1.15 });
    // Geweih-/Knochen-Schlägel
    this.poleBetween(g, [-0.26, h + 0.03, 0.16], [0.06, h + 0.04, 0.24], 0.026, 0.018, 'bone', { seg: 5 });

    // Verstreute scharfe Feuersteinsplitter rund um den Amboss
    for (let i = 0; i < 10; i++) {
      const a = hash01(seed + i * 19) * Math.PI * 2;
      const rr = r + 0.14 + hash01(seed + i * 23) * 0.42;
      const fl = new THREE.OctahedronGeometry(0.045 + hash01(seed + i * 7) * 0.035, 0);
      fl.scale(1.4, 0.25, 0.9);
      this.place(g, fl, 'flint', {
        x: Math.cos(a) * rr,
        y: 0.015,
        z: Math.sin(a) * rr,
        ry: hash01(seed + i * 11) * Math.PI,
        brighten: 1.30,
        shadow: false,
      });
    }
    return g;
  }
}
