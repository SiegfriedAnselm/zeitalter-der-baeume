// Runde 3, Phase 2.7: Anordnung radialer Bäume (rein, ohne Browser testbar).
//
// Jeder Knoten steht im Ring seiner Epoche. Teilbäume bekommen Keile nach ihrem Platzbedarf (Scheibe + Beschriftung),
// Kinder liegen nahe am Winkel ihres Elternknotens; danach schiebt ein Durchgang je Ring zu enge Nachbarn auseinander
// (Reihenfolge bleibt, also keine neuen Kreuzungen). Ist ein Ring voll oder überlappen Kästen zweier Ringe, wächst
// der Radius (und alle äußeren Ringe mit).

export interface LItem {
  id: string;
  ring: number;
  /** Elternknoten (fehlt oder unbekannt = Mitte). */
  parent?: string;
  /** Breite des Kastens (Scheibe oder Beschriftung, das Breitere) in px. */
  w: number;
  /** Ausdehnung über dem Mittelpunkt (Scheibe) und darunter (Scheibe + Beschriftung) in px. */
  up: number;
  down: number;
}

export interface LayoutOpts {
  /** Grundradius je Ring. */
  base: (ring: number) => number;
  /** Mindestabstand zweier benachbarter Ringe. */
  ringGap: number;
  /** Abstand zu einem leeren Ring (nur gezeichnet, ohne Knoten) – schmal, damit späte Epochen nicht alles verkleinern. */
  emptyGap?: number;
  /** Luft zwischen zwei Kästen. */
  pad: number;
  /** Radius der Mitte (Kästen dürfen sie nicht berühren). */
  center: number;
}

export interface LayoutResult {
  /** Winkel in Grad je Knoten (0 = rechts, −90 = oben). */
  angle: Record<string, number>;
  /** Radius je Ring (für alle übergebenen Ringe). */
  radius: Record<number, number>;
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

const TAU = Math.PI * 2;

/** Kasten eines Knotens bei Radius r und Winkel a (Bogenmaß). */
export function boxAt(it: LItem, r: number, a: number): Box {
  const x = r * Math.cos(a);
  const y = r * Math.sin(a);
  return { x0: x - it.w / 2, x1: x + it.w / 2, y0: y - it.up, y1: y + it.down };
}

export function overlaps(a: Box, b: Box, pad = 0): boolean {
  return a.x0 < b.x1 + pad && b.x0 < a.x1 + pad && a.y0 < b.y1 + pad && b.y0 < a.y1 + pad;
}

/** Ausdehnung eines Kastens entlang der Tangente bei Winkel a. */
function tangential(it: LItem, a: number): number {
  return Math.abs(Math.sin(a)) * it.w + Math.abs(Math.cos(a)) * (it.up + it.down);
}

/** Isotone Regression (Pool Adjacent Violators): kleinste Verschiebung bei nicht fallender Folge. */
function isotonic(y: number[]): number[] {
  const blocks: Array<{ sum: number; n: number }> = [];
  for (const v of y) {
    blocks.push({ sum: v, n: 1 });
    while (blocks.length > 1) {
      const b = blocks[blocks.length - 1];
      const a = blocks[blocks.length - 2];
      if (a.sum / a.n <= b.sum / b.n) break;
      blocks.pop();
      a.sum += b.sum;
      a.n += b.n;
    }
  }
  const out: number[] = [];
  for (const b of blocks) for (let i = 0; i < b.n; i++) out.push(b.sum / b.n);
  return out;
}

export function radialLayout(items: LItem[], rings: number[], o: LayoutOpts): LayoutResult {
  const byId = new Map(items.map((i) => [i.id, i]));
  const allRings = [...new Set([...rings, ...items.map((i) => i.ring)])].sort((a, b) => a - b);
  const R = new Map<number, number>();
  const used = new Set(items.map((i) => i.ring));
  // Grundradien: Ringe mit Knoten `base`-Abstand, leere Ringe nur `emptyGap`
  {
    let prev = 0;
    allRings.forEach((k, i) => {
      const step = i === 0 ? o.base(k) : used.has(k) ? o.base(k) - o.base(allRings[i - 1]) : o.emptyGap ?? o.ringGap;
      prev += step;
      R.set(k, prev);
    });
  }
  const fixRadii = () => {
    let prev = o.center;
    allRings.forEach((k, i) => {
      const min = i === 0 ? prev : prev + (used.has(k) ? o.ringGap : o.emptyGap ?? o.ringGap);
      if (R.get(k)! < min) R.set(k, min);
      prev = R.get(k)!;
    });
  };
  fixRadii();

  // Baum: Eltern nur, wenn bekannt und ohne Zyklus
  const parent = new Map<string, string | undefined>();
  for (const it of items) {
    let p = it.parent && byId.has(it.parent) && it.parent !== it.id ? it.parent : undefined;
    // Zyklus? Dann hängt der Knoten an der Mitte.
    const seen = new Set([it.id]);
    for (let q = p; q; q = byId.get(q)?.parent) {
      if (seen.has(q)) {
        p = undefined;
        break;
      }
      seen.add(q);
      if (!byId.has(q)) break;
    }
    parent.set(it.id, p);
  }
  const kids = new Map<string | undefined, LItem[]>();
  for (const it of items) {
    const p = parent.get(it.id);
    kids.set(p, [...(kids.get(p) ?? []), it]);
  }
  // Kinder mit langen Kanten (weit außen) in die Mitte, nahe Kinder an den Rand: Die Kante vom Elternknoten läuft
  // dann fast gerade nach außen und schneidet die Teilbäume der Geschwister nicht. Sonst bleibt die Reihenfolge.
  const depth = new Map<string, number>();
  const far = (it: LItem): number => {
    if (depth.has(it.id)) return depth.get(it.id)!;
    depth.set(it.id, it.ring);
    const d = Math.max(it.ring, ...(kids.get(it.id) ?? []).map(far));
    depth.set(it.id, d);
    return d;
  };
  for (const [p, list] of kids) {
    if (p === undefined || list.length < 3) continue;
    const sorted = [...list].sort((x, y) => x.ring - y.ring || far(x) - far(y));
    const left: LItem[] = [];
    const right: LItem[] = [];
    sorted.forEach((it, i) => (i % 2 ? right : left).push(it));
    kids.set(p, [...left, ...right.reverse()]);
  }

  // Ring für Ring: Bei zu vollen Ringen Radius vergrößern (Summe der Kästen > Umfang)
  for (const k of allRings) {
    const list = items.filter((i) => i.ring === k);
    const need = list.reduce((s, i) => s + Math.max(i.w, i.up + i.down) + o.pad, 0);
    if (need > TAU * R.get(k)!) R.set(k, need / TAU);
  }
  fixRadii();

  // Keile nach Platzbedarf
  const own = (it: LItem) => (Math.max(it.w, it.up + it.down) + o.pad) / R.get(it.ring)!;
  const wedge = new Map<string, number>();
  const sameRing = (it: LItem) => (kids.get(it.id) ?? []).some((c) => c.ring === it.ring);
  const calc = (it: LItem): number => {
    const ch = kids.get(it.id) ?? [];
    const sum = ch.reduce((s, c) => s + calc(c), 0);
    const w = sameRing(it) ? own(it) + sum : Math.max(own(it), sum);
    wedge.set(it.id, w);
    return w;
  };
  const roots = kids.get(undefined) ?? [];
  let total = roots.reduce((s, r) => s + calc(r), 0);
  // Passen die Keile nicht in den Kreis, wachsen alle Ringe (sonst würden Teilbäume in fremde Keile geschoben)
  for (let tries = 0; tries < 40 && total > TAU; tries++) {
    for (const k of allRings) R.set(k, R.get(k)! * 1.08);
    total = roots.reduce((s, r) => s + calc(r), 0);
  }
  const scale = total > TAU ? TAU / total : 1;
  total *= scale;

  const ang = new Map<string, number>();
  const place = (it: LItem, a0: number) => {
    const W = wedge.get(it.id)! * scale;
    const ch = kids.get(it.id) ?? [];
    const slots: Array<{ it: LItem | null; w: number }> = ch.map((c) => ({ it: c, w: wedge.get(c.id)! * scale }));
    if (sameRing(it)) slots.splice(Math.floor(slots.length / 2), 0, { it: null, w: own(it) * scale });
    const used = slots.reduce((s, x) => s + x.w, 0);
    let a = a0 + (W - used) / 2;
    let mine = a0 + W / 2;
    for (const s of slots) {
      if (s.it) place(s.it, a);
      else mine = a + s.w / 2;
      a += s.w;
    }
    ang.set(it.id, mine);
  };
  // Wurzeln gleichmäßig über den Kreis (freie Fläche zwischen ihnen), oben bleibt Platz für die Ring-Beschriftungen
  const reserve = Math.min(TAU - total, 0.5);
  const gap = roots.length ? (TAU - total - reserve) / roots.length : 0;
  let a = -Math.PI / 2 + reserve / 2 + gap / 2;
  for (const r of roots) {
    place(r, a);
    a += wedge.get(r.id)! * scale + gap;
  }

  // Je Ring Mindestabstände herstellen (Reihenfolge bleibt), dann Kästen zwischen Ringen prüfen
  const spreadRing = (k: number) => {
    const list = items.filter((i) => i.ring === k).sort((x, y) => ang.get(x.id)! - ang.get(y.id)!);
    if (list.length < 2) return;
    for (let tries = 0; tries < 6; tries++) {
      const r = R.get(k)!;
      const sep = list.map((it, i) => {
        const nx = list[(i + 1) % list.length];
        const am = (ang.get(it.id)! + ang.get(nx.id)!) / 2;
        return ((tangential(it, am) + tangential(nx, am)) / 2 + o.pad) / r;
      });
      const sum = sep.reduce((s, x) => s + x, 0);
      if (sum > TAU) {
        R.set(k, (r * sum) / TAU * 1.02);
        continue;
      }
      // An der größten Lücke aufschneiden
      let cut = 0;
      let best = -1;
      for (let i = 0; i < list.length; i++) {
        const a1 = ang.get(list[i].id)!;
        const a2 = ang.get(list[(i + 1) % list.length].id)! + (i === list.length - 1 ? TAU : 0);
        if (a2 - a1 - sep[i] > best) {
          best = a2 - a1 - sep[i];
          cut = (i + 1) % list.length;
        }
      }
      const seq = [...list.slice(cut), ...list.slice(0, cut)];
      const sp = [...sep.slice(cut), ...sep.slice(0, cut)];
      const base = ang.get(seq[0].id)!;
      const want = seq.map((it) => {
        let v = ang.get(it.id)! - base;
        while (v < -1e-9) v += TAU;
        return v;
      });
      const S: number[] = [0];
      for (let i = 1; i < seq.length; i++) S.push(S[i - 1] + sp[i - 1]);
      const y = isotonic(want.map((v, i) => v - S[i]));
      seq.forEach((it, i) => ang.set(it.id, base + y[i] + S[i]));
      return;
    }
  };

  for (let pass = 0; pass < 60; pass++) {
    fixRadii();
    for (const k of allRings) spreadRing(k);
    fixRadii();
    // Kollisionen suchen
    let hit: { ring: number; same: boolean } | null = null;
    const boxes = items.map((it) => ({ it, b: boxAt(it, R.get(it.ring)!, ang.get(it.id)!) }));
    for (let i = 0; i < boxes.length && !hit; i++) {
      const bi = boxes[i];
      // Mitte
      const c = o.center;
      if (overlaps(bi.b, { x0: -c, x1: c, y0: -c, y1: c })) hit = { ring: bi.it.ring, same: false };
      for (let j = i + 1; j < boxes.length && !hit; j++) {
        const bj = boxes[j];
        if (!overlaps(bi.b, bj.b, o.pad / 2)) continue;
        hit = bi.it.ring === bj.it.ring ? { ring: bi.it.ring, same: true } : { ring: Math.max(bi.it.ring, bj.it.ring), same: false };
      }
    }
    if (!hit) break;
    if (hit.same) R.set(hit.ring, R.get(hit.ring)! * 1.06);
    else for (const k of allRings) if (k >= hit.ring) R.set(k, R.get(k)! + 16);
  }
  fixRadii();

  const angle: Record<string, number> = {};
  for (const it of items) angle[it.id] = (ang.get(it.id)! * 180) / Math.PI;
  const radius: Record<number, number> = {};
  for (const k of allRings) radius[k] = R.get(k)!;
  return { angle, radius };
}

/** Geschätzte Textbreite (Cinzel-Beschriftung bzw. Untertitel in Source Sans). */
export function textWidth(text: string, px: number, serif: boolean): number {
  return text.length * px * (serif ? 0.7 : 0.52);
}

/** Kasten eines Baumknotens aus Scheibenradius und Beschriftung (wie RadialTree sie zeichnet). */
export function itemBox(label: string, sub: string | undefined, discR: number): { w: number; up: number; down: number } {
  const w = Math.max(discR * 2 + 20, textWidth(label, 17, true), sub ? textWidth(sub, 14, false) : 0);
  return { w, up: discR + 16, down: discR + 26 + (sub ? 24 : 6) };
}
