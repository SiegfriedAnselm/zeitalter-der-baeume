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

  /** Kreisförmiges Rosettenfenster mit radialem Maßwerk (Dom-Fassade). */
  roseWindow(parent: THREE.Object3D, radius: number, x: number, y: number, z: number, ry = 0) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = ry;
    parent.add(g);

    const glass = new THREE.CircleGeometry(radius * 0.92, 18);
    this.place(g, glass, 'glassDom', { z: 0.03, shadow: false, baseDark: 0.96 });

    const ring = new THREE.TorusGeometry(radius, radius * 0.14, 8, 22);
    this.place(g, ring, 'limestoneTrim', { z: 0.10, baseDark: 0.90 });

    const innerRing = new THREE.TorusGeometry(radius * 0.32, radius * 0.055, 6, 14);
    this.place(g, innerRing, 'limestoneTrim', { z: 0.08 });

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI;
      const spoke = this.box(g, radius * 0.07, radius * 1.75, 0.08, 'limestoneTrim', { z: 0.07, rz: a });
      spoke.geometry.translate(0, -radius * 0.875, 0);
      spoke.position.set(0, 0, 0.07);
    }
  }

  /** Rundbogen-Tor / Holztür mit Steingewände und geschmiedeten Eisenbändern. */
  archedDoor(
    parent: THREE.Object3D,
    opts: { w: number; h: number; x: number; y: number; z: number; ry?: number; surroundMat?: BauMatKey; doorMat?: BauMatKey },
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
    this.place(g, dGeo, dm, { z: 0.02, baseDark: 0.78 });

    // Gewände + Bogen
    this.box(g, 0.18, rectH, 0.22, sm, { x: -r - 0.07, y: 0, z: 0.10 });
    this.box(g, 0.18, rectH, 0.22, sm, { x: r + 0.07, y: 0, z: 0.10 });
    const arch = new THREE.TorusGeometry(r + 0.06, 0.10, 7, 14, Math.PI);
    this.place(g, arch, sm, { y: rectH, z: 0.11, baseDark: 0.86 });

    // Geschmiedete Eisenbänder & Ringgriff
    for (const hy of [rectH * 0.28, rectH * 0.72]) {
      this.box(g, opts.w * 0.82, 0.06, 0.03, 'iron', { y: hy, z: 0.13 });
    }
    this.box(g, 0.05, opts.h * 0.82, 0.04, 'iron', { y: 0.04, z: 0.13 });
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

  // ── Renaissance-Kuppel, Tambour & Laterne (Dom / Kirchen / Observatorien) ─

  /** Achteckiger Tambour + gerippte Kupfer-Kuppel + Laterne mit Goldspitze. */
  renaissanceDome(
    parent: THREE.Object3D,
    opts: { radius: number; drumHeight: number; domeHeight: number; y: number; x?: number; z?: number },
  ) {
    const g = new THREE.Group();
    g.position.set(opts.x ?? 0, opts.y, opts.z ?? 0);
    parent.add(g);

    const R = opts.radius;
    const dH = opts.drumHeight;
    const kH = opts.domeHeight;

    // 1. Sockel-Plattform des Tambours
    this.cyl(g, R * 1.12, R * 1.16, 0.45, 8, 'limestone', { y: 0, ry: Math.PI / 8, uv: 1.45, baseDark: 0.80 });

    // 2. Achteckiger Tambour (Trommel) mit 8 gepaarten Pilastern & Bogenfenstern
    this.cyl(g, R * 1.04, R * 1.05, dH, 8, 'limestone', { y: 0.45, ry: Math.PI / 8, uv: 1.45, baseDark: 0.84 });
    // Gesims-Ringe unten und oben am Tambour
    this.cyl(g, R * 1.14, R * 1.10, 0.26, 8, 'limestoneTrim', { y: 0.45 + dH - 0.08, ry: Math.PI / 8, uv: 2.2 });
    this.cyl(g, R * 1.10, R * 1.10, 0.14, 8, 'limestoneTrim', { y: 0.45 + dH + 0.18, ry: Math.PI / 8, uv: 2.2 });

    const apothem = R * 1.04 * Math.cos(Math.PI / 8);
    for (let i = 0; i < 8; i++) {
      const aFace = (i / 8) * Math.PI * 2;
      const aCorner = aFace + Math.PI / 8;
      // Gepaarte Eck-Pilaster / Säulen am Tambour
      for (const off of [-0.14, 0.14]) {
        const ca = aCorner + off * 0.45;
        this.cyl(g, 0.12, 0.13, dH * 0.96, 8, 'limestoneTrim', {
          x: Math.sin(ca) * (R * 1.06),
          y: 0.45,
          z: Math.cos(ca) * (R * 1.06),
          uv: 1.2,
        });
      }
      // Bogenfenster auf jeder der 8 Tambour-Flächen
      this.archedWindow(g, {
        w: R * 0.36,
        h: dH * 0.62,
        x: Math.sin(aFace) * (apothem - 0.02),
        y: 0.45 + dH * 0.16,
        z: Math.cos(aFace) * (apothem - 0.02),
        ry: aFace,
        trimMat: 'limestoneTrim',
        glassMat: 'glassDom',
      });
    }

    // 3. Geschwungene Renaissance-Kuppel (LatheGeometry mit 24 Segmenten für glatte Kurve)
    const domeBaseY = 0.45 + dH + 0.30;
    const pts: THREE.Vector2[] = [];
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps; // 0 = Basis, 1 = Scheitel (Laternen-Fuß)
      const angle = t * Math.PI * 0.47;
      // Spitzbogige Renaissance-Kuppel (leicht gestreckt wie Florenz / Petersdom)
      const rad = Math.max(R * 0.24, R * 1.01 * Math.cos(angle) * (1 - 0.06 * Math.sin(t * Math.PI)));
      const py = Math.pow(Math.sin(angle), 0.92) * kH;
      pts.push(new THREE.Vector2(rad, py));
    }
    const domeGeo = new THREE.LatheGeometry(pts, 24);
    const duv = domeGeo.getAttribute('uv');
    for (let i = 0; i < duv.count; i++) {
      duv.setXY(i, duv.getX(i) * 4.0, duv.getY(i) * 2.0);
    }
    this.place(g, domeGeo, 'copper', { y: domeBaseY, baseDark: 0.78, topDark: 1.04 });

    // 8 erhabene Kuppelrippen (Stein/dunkles Kupfer) + kleine runde Gauben-Okuli
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      for (let s = 0; s < steps; s++) {
        const p0 = pts[s];
        const p1 = pts[s + 1];
        const rMid = (p0.x + p1.x) * 0.5 + 0.04;
        const yMid = (p0.y + p1.y) * 0.5;
        const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y) + 0.04;
        const tilt = Math.atan2(p0.x - p1.x, p1.y - p0.y);
        const rib = new THREE.BoxGeometry(0.14, segLen, 0.16);
        applyWorldBoxUV(rib, 0.14, segLen, 0.16, 1.2);
        const m = this.place(g, rib, 'copperRib', {
          x: Math.sin(a) * rMid,
          y: domeBaseY + yMid,
          z: Math.cos(a) * rMid,
          ry: a,
          baseDark: 0.82,
        });
        m.rotateX(-tilt);
      }

      // 2 kleine feine runde Belüftungs-Okuli pro Kuppel-Segment (flache Steinringe + dunkles Glas)
      const aMid = a - Math.PI / 8;
      for (const [si, scale] of [[4, 0.13], [8, 0.095]] as const) {
        const p = pts[si];
        const ox = Math.sin(aMid) * (p.x + 0.03);
        const oy = domeBaseY + p.y;
        const oz = Math.cos(aMid) * (p.x + 0.03);
        const oRing = new THREE.TorusGeometry(scale, scale * 0.28, 6, 10);
        const oMesh = this.place(g, oRing, 'copperRib', { x: ox, y: oy, z: oz, ry: aMid });
        oMesh.rotateX(-0.42);
        const oHole = new THREE.CircleGeometry(scale * 0.86, 10);
        const hMesh = this.place(g, oHole, 'glassDom', { x: ox, y: oy, z: oz, ry: aMid, shadow: false });
        hMesh.rotateX(-0.42);
      }
    }

    // 4. Krönende Laterne mit Säulchen, Kupfer-Haube & vergoldetem Kreuz
    const lanY = domeBaseY + kH - 0.04;
    const lanR = R * 0.25;
    const lanH = kH * 0.32;
    this.cyl(g, lanR * 1.18, lanR * 1.22, 0.18, 8, 'limestoneTrim', { y: lanY, uv: 1.0 });
    this.cyl(g, lanR * 0.72, lanR * 0.72, lanH, 8, 'glassDom', { y: lanY + 0.18, shadow: false });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      this.cyl(g, 0.065, 0.075, lanH, 6, 'limestoneTrim', {
        x: Math.sin(a) * lanR * 0.94,
        y: lanY + 0.18,
        z: Math.cos(a) * lanR * 0.94,
        uv: 0.8,
      });
    }
    this.cyl(g, lanR * 1.15, lanR * 1.08, 0.16, 8, 'limestoneTrim', { y: lanY + 0.18 + lanH, uv: 1.0 });
    // Mini-Kuppel auf der Laterne
    const capGeo = new THREE.SphereGeometry(lanR * 0.92, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    this.place(g, capGeo, 'copper', { y: lanY + 0.34 + lanH, baseDark: 0.88 });
    // Vergoldeter Knauf + Kreuz
    const tipY = lanY + 0.34 + lanH + lanR * 0.92;
    this.place(g, new THREE.SphereGeometry(0.11, 8, 6), 'gold', { y: tipY + 0.08 });
    this.box(g, 0.055, 0.58, 0.055, 'gold', { y: tipY + 0.14 });
    this.box(g, 0.32, 0.055, 0.055, 'gold', { y: tipY + 0.52 });
  }

  /** Flankierender Glockenturm-Aufsatz (Dom-Fassade links/rechts). */
  bellTurret(parent: THREE.Object3D, x: number, y: number, z: number, size: number, h: number) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);

    this.box(g, size * 1.12, 0.16, size * 1.12, 'limestoneTrim', { y: 0, uv: 1.4 });
    // 4 Eckpfeiler der offenen Glockenstube
    const off = size * 0.38;
    for (const sx of [-off, off]) {
      for (const sz of [-off, off]) {
        this.box(g, size * 0.24, h, size * 0.24, 'limestone', { x: sx, y: 0.16, z: sz, uv: 1.4 });
      }
    }
    // Kleine Bronzeglocke in der Mitte
    this.cyl(g, 0.09, 0.18, 0.28, 8, 'copperRib', { y: 0.16 + h * 0.45 });
    // Gesims + kleine Terrakotta-Haube
    this.box(g, size * 1.18, 0.16, size * 1.18, 'limestoneTrim', { y: 0.16 + h, uv: 1.4 });
    const cap = new THREE.ConeGeometry(size * 0.62, size * 0.65, 8);
    cap.rotateY(Math.PI / 8);
    applyTriplanarUV(cap, 1.0);
    cap.translate(0, 0.32 + h + size * 0.325, 0);
    this.place(g, cap, 'terracotta', { baseDark: 0.84 });
    this.place(g, new THREE.SphereGeometry(0.08, 6, 6), 'gold', { y: 0.32 + h + size * 0.70 });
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
