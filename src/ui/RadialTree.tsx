import { useEffect, useRef, useState } from 'preact/hooks';
import { iconPath } from './icons';

export interface RItem {
  id: string;
  label: string;
  sub?: string;
  color: string;
  icon: string;
  ring: number;
  /** Winkel in Grad, 0 = rechts, −90 = oben. */
  angle: number;
  tease?: boolean;
  badge?: boolean;
  /** Fortschritt 0..1 als Bogen um den Knoten (z. B. Anteil gekaufter Level). */
  progress?: number;
  /** Optional: Linie nicht vom Zentrum, sondern von diesem Element. */
  parent?: string;
  /** Runde 3, Phase 2.7: kaufbar (kleiner Pfeil an der Scheibe). */
  ready?: boolean;
  /** Untertitel als Warnung (z. B. wartet auf Zutaten). */
  warn?: boolean;
  /** Gebaut/gekauft (volle Scheibe), sonst nur Umriss. */
  owned?: boolean;
  /** Runde 3, Phase 6.2: von der nächsten Stufe abgelöst – ausgegraut, bleibt antippbar. */
  retired?: boolean;
  /** Runde 3, Phase 3.6: Baufortschritt 0..1 (Balken über der Scheibe); fehlt = kein Bau. */
  build?: number;
  /** Runde 3, Phase 3.6: wartet in der Bauschlange (Balken gestrichelt). */
  buildWaiting?: boolean;
}

/** Runde 3, Phase 4: Produktionslinie zwischen zwei Knoten des Baums. */
export interface RFlow {
  from: string;
  to: string;
  state: 'run' | 'idle' | 'missing';
  title?: string;
}

/** Runde 3, Phase 4: Anschluss an einen Knoten in einem anderen Baum (kleiner Kreis am Rand). */
export interface RPort {
  id: string;
  /** Knoten in diesem Baum, an dem die Linie hängt. */
  near: string;
  label: string;
  icon: string;
  color: string;
  /** in = liefert in diesen Baum, out = nimmt ab. */
  dir: 'in' | 'out';
  state: 'run' | 'idle' | 'missing';
  onTap: () => void;
}

export interface RRing {
  n: number;
  name: string;
  state: 'open' | 'locked';
  showLabel: boolean;
}

interface Props {
  center: { label: string; sub?: string; color: string; badge?: boolean };
  onCenter: () => void;
  items: RItem[];
  rings: RRing[];
  /** Bis zu welchem Ring die Anfangsansicht reicht. */
  fitRing: number;
  onItem: (id: string) => void;
  ariaLabel: string;
  hint?: string;
  /** Runde 3, Phase 2.7: Radius je Ring aus der Anordnung (sonst `ringRadius`). */
  radii?: Record<number, number>;
  /** Dünne Querverbindungen (weitere Lieferanten). */
  links?: Array<[string, string]>;
  /** Beim Antippen hineinzoomen (Ebene 1 und 2); auf Ebene 3 öffnet sich nur das Blatt. */
  zoomOnTap?: boolean;
  selected?: string;
  /** Runde 3, Phase 4: Produktionslinien (wandernde Punkte, rot bei Mangel) und Anschlüsse an andere Bäume. */
  flows?: RFlow[];
  ports?: RPort[];
  /**
   * Runde 3, Phase 6.3 (Einhandbedienung): Knopf unten links im Daumenbereich – öffnet, was früher die Mitte öffnete
   * (Übersicht, Bewohner). `dot` = dort wartet etwas.
   */
  action?: { label: string; aria?: string; dot?: boolean; onClick: () => void };
  /** Runde 3, Phase 6.3: einmaliger Tipp über dem Knopf (antippen schließt ihn). */
  tip?: { text: string; onClose: () => void };
}

export const ringRadius = (k: number) => 200 + (k - 1) * 110;
const ITEM_R = 44;
const CENTER_R = 64;

interface View { x: number; y: number; k: number }

export function RadialTree(p: Props) {
  const rad = (k: number) => p.radii?.[k] ?? ringRadius(k);
  /** Grenzkreis eines Rings: zwischen ihm und dem nächsten belegten, sonst 50 px außerhalb. */
  const edge = (k: number) => {
    const next = p.radii?.[k + 1];
    return next !== undefined && next - rad(k) >= 100 ? (rad(k) + next) / 2 : rad(k) + 50;
  };
  const portR = edge(p.fitRing) + 30;
  const extent = edge(p.fitRing) + (p.ports?.length ? 80 : 42);
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState(false);
  const [zoomTo, setZoomTo] = useState<string | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(0);
  const viewRef = useRef(view);
  viewRef.current = view;

  // Bei Wechsel des Baums Ansicht zurücksetzen
  useEffect(() => {
    setView({ x: 0, y: 0, k: 1 });
    setZoomTo(null);
  }, [p.ariaLabel]);

  const toSvg = (cx: number, cy: number) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = cx;
    pt.y = cy;
    const m = svg.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const r = pt.matrixTransform(m.inverse());
    return { x: r.x, y: r.y };
  };

  const zoomAt = (sx: number, sy: number, factor: number) => {
    const v = viewRef.current;
    const pt = toSvg(sx, sy);
    const k = Math.min(4, Math.max(0.45, v.k * factor));
    const f = k / v.k;
    setView({ k, x: pt.x - (pt.x - v.x) * f, y: pt.y - (pt.y - v.y) * f });
  };

  const onDown = (e: PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) moved.current = 0;
  };
  const onMove = (e: PointerEvent) => {
    const ps = pointers.current;
    const prev = ps.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    if (ps.size === 1) {
      const a = toSvg(prev.x, prev.y);
      const b = toSvg(cur.x, cur.y);
      moved.current += Math.hypot(cur.x - prev.x, cur.y - prev.y);
      if (moved.current > 8) {
        if (!dragging) svgRef.current?.setPointerCapture?.(e.pointerId);
        setDragging(true);
        const v = viewRef.current;
        setView({ ...v, x: v.x + (b.x - a.x), y: v.y + (b.y - a.y) });
      }
    } else if (ps.size === 2) {
      const [o] = [...ps.entries()].filter(([id]) => id !== e.pointerId).map(([, v]) => v);
      const d0 = Math.hypot(prev.x - o.x, prev.y - o.y);
      const d1 = Math.hypot(cur.x - o.x, cur.y - o.y);
      moved.current += 20;
      setDragging(true);
      if (d0 > 0) zoomAt((cur.x + o.x) / 2, (cur.y + o.y) / 2, d1 / d0);
    }
    ps.set(e.pointerId, cur);
  };
  const onUp = (e: PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (pointers.current.size === 0) setTimeout(() => setDragging(false), 0);
  };
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0015));
  };

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });

  const pos = (it: { ring: number; angle: number }) => {
    const r = rad(it.ring);
    const a = (it.angle * Math.PI) / 180;
    return { x: r * Math.cos(a), y: r * Math.sin(a) };
  };
  const byId = new Map(p.items.map((i) => [i.id, i]));

  const activate = (it: RItem) => {
    if (moved.current > 8) return;
    // Ebene 3: auch „???“ öffnet ein Blatt (Hinweis, Voraussetzungen); oben wird bei „???“ nicht gezoomt
    if (p.zoomOnTap === false) {
      p.onItem(it.id);
      return;
    }
    if (it.tease) return;
    const q = pos(it);
    const k = 2.6;
    setZoomTo(it.id);
    setView({ k, x: -q.x * k, y: -q.y * k });
    setTimeout(() => p.onItem(it.id), 260);
  };

  const key = (fn: () => void) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      fn();
    }
  };

  return (
    <div class="tree">
      <svg
        ref={svgRef}
        viewBox={`${-extent} ${-extent} ${extent * 2} ${extent * 2}`}
        preserveAspectRatio="xMidYMid meet"
        role="group"
        aria-label={p.ariaLabel}
        onPointerDown={onDown as any}
        onPointerMove={onMove as any}
        onPointerUp={onUp as any}
        onPointerCancel={onUp as any}
      >
        <g
          class={'zoomer' + (dragging ? ' drag' : '')}
          style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})`, opacity: zoomTo ? 0.15 : 1 }}
        >
          {p.rings.map((r) => (
            <g key={'ring' + r.n}>
              <circle class={'ring ' + r.state} r={edge(r.n)} />
              {r.showLabel && (
                <text class={'ringlabel ' + r.state} x={0} y={-edge(r.n) + 6} text-anchor="middle" paint-order="stroke" stroke="var(--bg)" stroke-width={8}>
                  {r.state === 'locked' ? r.name + ' 🔒' : r.name}
                </text>
              )}
            </g>
          ))}
          {(p.links ?? []).map(([f, t]) => {
            const A = byId.get(f);
            const B = byId.get(t);
            if (!A || !B || A.tease || B.tease) return null;
            const a = pos(A);
            const b = pos(B);
            return <line key={`x${f}>${t}`} class="xlink" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={B.color} />;
          })}
          {(p.flows ?? []).map((f) => {
            const A = byId.get(f.from);
            const B = byId.get(f.to);
            if (!A || !B || A.tease || B.tease) return null;
            const a = pos(A);
            const b = pos(B);
            // leicht gebogen, damit sie sich von den Speichen abheben
            const mx = (a.x + b.x) / 2 - (b.y - a.y) * 0.12;
            const my = (a.y + b.y) / 2 + (b.x - a.x) * 0.12;
            return (
              <path key={`f${f.from}>${f.to}`} class={'flow ' + f.state} d={`M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`}>
                {f.title && <title>{f.title}</title>}
              </path>
            );
          })}
          {(() => {
            // Anschlüsse an andere Bäume: je Knoten nebeneinander am äußeren Rand
            const per = new Map<string, number>();
            return (p.ports ?? []).map((pt) => {
              const N = byId.get(pt.near);
              if (!N || N.tease) return null;
              const i = per.get(pt.near) ?? 0;
              per.set(pt.near, i + 1);
              const ang = ((N.angle + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 9) * Math.PI) / 180;
              const q = { x: portR * Math.cos(ang), y: portR * Math.sin(ang) };
              const a = pos(N);
              const [x1, y1, x2, y2] = pt.dir === 'in' ? [q.x, q.y, a.x, a.y] : [a.x, a.y, q.x, q.y];
              return (
                <g key={'p' + pt.id + pt.near} class="port">
                  <line class={'flow ' + pt.state} x1={x1} y1={y1} x2={x2} y2={y2} />
                  <g
                    transform={`translate(${q.x} ${q.y})`}
                    role="button"
                    tabIndex={0}
                    aria-label={`${pt.dir === 'in' ? 'Kommt von' : 'Geht an'} ${pt.label} – hinspringen`}
                    onClick={() => moved.current <= 8 && pt.onTap()}
                    onKeyDown={key(pt.onTap) as any}
                  >
                    <circle r={26} fill="transparent" />
                    <circle class="portdisc" r={18} stroke={pt.color} />
                    <g transform="translate(-12 -12)" stroke={pt.color} fill="none" stroke-width={2} stroke-linecap="round" stroke-linejoin="round">
                      <path d={iconPath(pt.icon)} />
                    </g>
                    <text class="portlabel" y={36} paint-order="stroke" stroke="var(--bg)" stroke-width={5}>{pt.label}</text>
                  </g>
                </g>
              );
            });
          })()}
          {p.items.map((it) => {
            const a = it.parent && byId.get(it.parent) ? pos(byId.get(it.parent)!) : { x: 0, y: 0 };
            const b = pos(it);
            return (
              <line
                key={'l' + it.id}
                class={'spoke' + (it.tease ? ' tease' : '') + (it.retired ? ' retired' : '')}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={it.tease ? undefined : it.color}
              />
            );
          })}
          <g class="item center" role="button" tabIndex={0} aria-label={p.center.label} onClick={() => moved.current <= 8 && p.onCenter()} onKeyDown={key(p.onCenter) as any}>
            <circle class="disc" r={CENTER_R} style={{ fill: p.center.color }} />
            {/* Runde 3, Phase 6: lange Namen (WASSERKRAFT) in den Kreis stauchen – sonst ragen die Ränder hinaus */}
            <text
              class="label"
              y={p.center.sub ? -2 : 8}
              textLength={p.center.label.length * 15 > CENTER_R * 1.7 ? CENTER_R * 1.7 : undefined}
              lengthAdjust={p.center.label.length * 15 > CENTER_R * 1.7 ? 'spacingAndGlyphs' : undefined}
            >
              {p.center.label}
            </text>
            {p.center.sub && <text class="sub" y={22}>{p.center.sub}</text>}
            {p.center.badge && <circle class="badge pulse" cx={CENTER_R * 0.72} cy={-CENTER_R * 0.72} r={10} />}
          </g>
          {p.items.map((it) => {
            const q = pos(it);
            const C = 2 * Math.PI * (ITEM_R + 7);
            const ly = ITEM_R + 26;
            return (
              <g
                key={it.id}
                class={'item' + (it.tease ? ' tease' : '') + (it.owned === false ? ' unowned' : '') + (it.retired ? ' retired' : '') + (p.selected === it.id ? ' sel' : '')}
                transform={`translate(${q.x} ${q.y})`}
                role="button"
                tabIndex={it.tease && p.zoomOnTap !== false ? -1 : 0}
                aria-label={it.tease ? 'Unbekannt' : it.label}
                aria-disabled={it.tease && p.zoomOnTap !== false ? 'true' : undefined}
                onClick={() => activate(it)}
                onKeyDown={key(() => activate(it)) as any}
              >
                <circle r={ITEM_R + 14} fill="transparent" />
                {!it.tease && it.progress !== undefined && (
                  <>
                    <circle r={ITEM_R + 7} fill="none" stroke="var(--line)" stroke-width={4} />
                    <circle
                      r={ITEM_R + 7}
                      fill="none"
                      stroke={it.color}
                      stroke-width={4}
                      stroke-linecap="round"
                      stroke-dasharray={`${(C * Math.min(1, it.progress)).toFixed(1)} ${C.toFixed(1)}`}
                      transform="rotate(-90)"
                    />
                  </>
                )}
                <circle class="disc" r={ITEM_R} stroke={it.tease ? undefined : it.color} />
                {it.tease ? (
                  <text y={9} text-anchor="middle" style="font:700 26px Cinzel,serif" fill="var(--mute)">?</text>
                ) : (
                  <g transform="translate(-16 -16) scale(1.333)" stroke={it.color} fill="none" stroke-width={2} stroke-linecap="round" stroke-linejoin="round">
                    <path d={iconPath(it.icon)} />
                  </g>
                )}
                <text class="label" y={ly} fill={it.tease ? undefined : it.color} paint-order="stroke" stroke="var(--bg)" stroke-width={6}>{it.tease ? '???' : it.label}</text>
                {it.sub && !it.tease && <text class={'sub' + (it.warn ? ' warn' : '')} y={ly + 19} paint-order="stroke" stroke="var(--bg)" stroke-width={5}>{it.sub}</text>}
                {it.ready && !it.tease && (
                  <g class="ready" transform={`translate(${-ITEM_R * 0.74} ${-ITEM_R * 0.74})`} aria-hidden="true">
                    <circle r={11} fill={it.color} />
                    <path d="M-5 2l5-5 5 5" fill="none" stroke="var(--bg)" stroke-width={2.6} stroke-linecap="round" stroke-linejoin="round" />
                  </g>
                )}
                {it.badge && <circle class="badge pulse" cx={ITEM_R * 0.74} cy={-ITEM_R * 0.74} r={9} />}
                {it.build !== undefined && !it.tease && (
                  <g class={'buildbar' + (it.buildWaiting ? ' waiting' : '')} transform={`translate(0 ${-ITEM_R - 22})`} aria-hidden="true">
                    <rect class="bb-bg" x={-ITEM_R} y={-5} width={ITEM_R * 2} height={10} rx={5} />
                    <rect class="bb-fill" x={-ITEM_R} y={-5} width={it.build > 0 ? Math.max(10, ITEM_R * 2 * Math.min(1, it.build)) : 0} height={10} rx={5} style={{ fill: it.color }} />
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>
      <div class="zoomctl">
        <button class="iconbtn" aria-label="Hineinzoomen" onClick={() => setView((v) => ({ ...v, k: Math.min(4, v.k * 1.3), x: v.x * 1.3, y: v.y * 1.3 }))}>+</button>
        <button class="iconbtn" aria-label="Herauszoomen" onClick={() => setView((v) => ({ ...v, k: Math.max(0.45, v.k / 1.3), x: v.x / 1.3, y: v.y / 1.3 }))}>−</button>
        <button class="iconbtn" aria-label="Ansicht zurücksetzen" onClick={() => setView({ x: 0, y: 0, k: 1 })}>⟲</button>
      </div>
      {p.hint && !p.action && <div class="hint">{p.hint}</div>}
      {p.action && (
        <div class="treeact">
          {p.tip && (
            <button class="treetip" onClick={p.tip.onClose} aria-label={`${p.tip.text} – Tipp schließen`}>
              {p.tip.text} <span aria-hidden="true">×</span>
            </button>
          )}
          <button class={'btn treebtn' + (p.action.dot ? ' dot' : '')} aria-label={p.action.aria ?? p.action.label} onClick={p.action.onClick}>
            {p.action.label}
          </button>
        </div>
      )}
    </div>
  );
}
