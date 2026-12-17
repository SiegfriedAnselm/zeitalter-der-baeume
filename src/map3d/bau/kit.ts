// Parametrischer Architektur-Baukasten (Phase 6.6): wiederverwendbare Bauteile für alle 10 Epochen.
// - Weltmaßstab-UVs (keine verzerrten Texturen, First-Person-tauglich)
// - Subtiles Vertex-AO (Abnutzung/Schmutz am Sockel, Schatten unter Traufen, Ruß am Schornstein)
// - Alle Bauteile teilen denselben PBR-Material-Satz → `mergeStatic` fasst sie zu wenigen Zeichenaufrufen zusammen.
import * as THREE from 'three';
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
  constructor(readonly mats: BauMaterialMap) {}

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

  /** Abgestufte Freitreppe (vor +Z-Fassade). */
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
  ) {
    const sh = h / count;
    const sd = depth / count;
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
      tint: opts.coffered ? 0xf2ba80 : undefined,
      brighten: opts.coffered ? 1.24 : 1.0,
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
      this.box(g, 0.09, opts.h * 0.88, 0.06, dm, { y: 0.04, z: 0.12, tint: 0xb8804e, baseDark: 0.96 });
      this.box(g, opts.w * 0.92, 0.09, 0.08, sm, { y: rectH - 0.04, z: 0.12, baseDark: 0.90 });
      for (const side of [-1, 1] as const) {
        const lx = side * (opts.w * 0.24);
        for (const fracY of [0.16, 0.54]) {
          this.box(g, leafW * 0.70, rectH * 0.28, 0.045, dm, {
            x: lx,
            y: rectH * fracY,
            z: 0.125,
            tint: 0xd89e64,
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
      this.box(g, 0.036, opts.h - 0.10, 0.05, 'metalDark', { y: 0.05, z: 0.065, shadow: false });
      this.box(g, opts.w - 0.10, 0.036, 0.05, 'metalDark', { y: rectH * 0.48, z: 0.065, shadow: false });
      this.box(g, opts.w - 0.10, 0.036, 0.05, 'metalDark', { y: rectH * 0.95, z: 0.065, shadow: false });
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

    addGableEnd(0, opts.naveFront, 0, true);
    addGableEnd(0, opts.naveBack, Math.PI, false);
    addGableEnd(opts.transRight, cz, Math.PI / 2, true);
    addGableEnd(opts.transLeft, cz, -Math.PI / 2, true);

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
      stepMat?: BauMatKey;
      cheekMat?: BauMatKey;
      spread?: number;
      cheeks?: boolean;
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y ?? 0, opts.z);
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
    },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const totalH = opts.h ?? 2.75;
    let baseY = 0;
    if (opts.withPedestal !== false) {
      const pedH = 0.55;
      this.box(g, 0.42, pedH, 0.42, 'limestoneTrim', { y: 0, uv: 1.2, baseDark: 0.82 });
      this.box(g, 0.48, 0.08, 0.48, 'limestoneTrim', { y: pedH, uv: 1.2, baseDark: 0.92 });
      baseY = pedH + 0.08;
    }

    const poleH = Math.max(0.75, totalH - baseY - 0.50);
    this.cyl(g, 0.060, 0.085, 0.18, 6, 'iron', { y: baseY, baseDark: 0.80 });
    this.cyl(g, 0.038, 0.052, poleH, 6, 'iron', { y: baseY + 0.16, baseDark: 0.84 });
    const headY = baseY + 0.16 + poleH;
    // Laternen-Sockel, verglastes Gehäuse (leuchtet nachts warm), 4 Eckstreben & Haube
    this.cyl(g, 0.17, 0.08, 0.09, 6, 'iron', { y: headY, baseDark: 0.84 });
    this.cyl(g, 0.15, 0.12, 0.30, 6, 'glassDom', { y: headY + 0.09, shadow: false, baseDark: 1.0 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      this.box(g, 0.022, 0.32, 0.022, 'iron', { x: Math.sin(a) * 0.15, y: headY + 0.08, z: Math.cos(a) * 0.15, shadow: false });
    }
    this.cyl(g, 0.035, 0.21, 0.15, 6, 'copperRib', { y: headY + 0.39, baseDark: 0.90 });
    this.place(g, new THREE.SphereGeometry(0.048, 6, 5), 'gold', { y: headY + 0.56, shadow: false });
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
    opts: { x: number; y: number; z: number; radius?: number },
  ): THREE.Group {
    const g = new THREE.Group();
    g.position.set(opts.x, opts.y, opts.z);
    parent.add(g);

    const R = opts.radius ?? 1.45;
    // Gestufter Sockel
    this.cyl(g, R * 1.18, R * 1.24, 0.14, 8, 'stonePad', { y: 0, ry: Math.PI / 8, uv: 2.0, baseDark: 0.82 });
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
    this.place(g, waterDisc, 'water', { y: 0.14 + wallH - 0.06, ry: Math.PI / 8, shadow: false, baseDark: 0.96 });

    // Mittlere Brunnensäule + geschwungene Schale + Spitze
    this.cyl(g, 0.24, 0.34, 0.92, 8, 'limestoneTrim', { y: 0.14, uv: 1.2, baseDark: 0.84 });
    this.cyl(g, R * 0.44, 0.20, 0.22, 8, 'limestoneTrim', { y: 1.04, uv: 1.2, baseDark: 0.90 });
    const topWater = new THREE.CircleGeometry(R * 0.38, 8);
    topWater.rotateX(-Math.PI / 2);
    this.place(g, topWater, 'water', { y: 1.27, shadow: false });
    this.cyl(g, 0.09, 0.16, 0.48, 8, 'limestoneTrim', { y: 1.24, uv: 1.0, baseDark: 0.90 });
    this.place(g, new THREE.SphereGeometry(0.11, 7, 6), 'gold', { y: 1.78, shadow: false });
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
}
