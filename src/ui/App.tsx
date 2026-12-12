import { useEffect, useRef, useState } from 'preact/hooks';
import { fmt, fmtInt, D } from '../engine/num';
import { wearOptions } from '../engine/formulas';
import { Icon } from './icons';
import { ResidentSheet, ResidentsSheet } from './guilds';
import { promotable } from '../engine/residents';
import { CategorySheet, NodeSheet, OfflineSheet, ResourceSheet, SettingsSheet, VillageSheet } from './sheets';
import { mapLink } from '../map3d/link';
import { store, useStore, type Route } from './store';
import { CategoryView, RealmView, VillageView } from './views';
import { EnemySheet, openWaves, WaveBar } from './waves';
import { BuildBar, BuildSheet } from './build';
import { BuildingsSheet } from './buildings';
import { LoadingScreen, TitleScreen } from './title';
import { ProfessionSheet } from './views/professions';
import { goals } from '../data/goals';

/**
 * Wird ein Gut gerade gebraucht? Ein laufendes Gebäude verarbeitet es oder verschleißt es (Spielerwunsch 0.8.4:
 * „leer“ zählt nur dann – Feuerstein am Anfang, den noch niemand braucht, leuchtet nicht).
 */
function isNeeded(g: typeof store.game, id: string): boolean {
  if (g.consumersOf(id).length > 0) return true;
  return g.activeNodes.some((n) => {
    const st = g.state.nodes[n.id];
    if (!st || st.level <= 0 || st.off || (st.load ?? 1) <= 0) return false;
    return n.effects.some((e) => (e.type === 'produce' || e.type === 'convert') && e.wear && wearOptions(e.wear).some((o) => o.res === id));
  });
}

/** Zustand eines Guts in der Leiste: voll, leer (bekannt, mit Grenze, nichts da, wird gebraucht) oder normal. */
function resState(g: typeof store.game, id: string): 'full' | 'empty' | null {
  const cap = g.cap(id);
  if (!cap) return null;
  const v = g.res(id);
  if (v.gte(cap.mul(0.999))) return 'full';
  if (v.lt(1) && isNeeded(g, id)) return 'empty';
  return null;
}

/** Eine Rohstoff-Kachel (feste Breite, Rate immer am selben Platz – Phase 2.5). */
function ResChip({ id }: { id: string }) {
  const s = useStore();
  const g = s.game;
  const r = g.resById.get(id)!;
  const v = g.res(r.id);
  const cap = g.cap(r.id);
  const full = resState(g, id) === 'full';
  const net = (g.net[r.id] ?? 0) * 60;
  const fresh = Date.now() - (s.fresh.get(r.id) ?? 0) < 1500;
  return (
    <button
      class={'chip rchip' + (full ? ' full' : '') + (net < -0.01 ? ' neg' : '') + (fresh ? ' pop' : '')}
      style={{ color: 'inherit' }}
      aria-label={`${r.name}: ${fmtInt(v)}${cap ? ' von ' + fmtInt(cap) : ''} – Details`}
      onClick={() => s.select({ kind: 'res', id: r.id })}
    >
      <span style={{ color: r.color }}><Icon name={r.icon} /></span>
      <span class="rc-body">
        <span class="rc-top">
          <small class="rc-name">{r.name}</small>
          <small class="rc-rate">{Math.abs(net) > 0.01 && !(full && net > 0) ? `${net > 0 ? '+' : ''}${fmt(D(net))}/min` : ''}</small>
        </span>
        <span class="rc-val">
          <b>{fmtInt(v)}</b>
          {cap && <small> /{fmtInt(cap)}</small>}
        </span>
      </span>
    </button>
  );
}

/**
 * Runde 3, Phase 2.6 (Plan 2.8): Rohstoff-Leiste mit festen Gruppen aus den Daten. Eine Gruppe erscheint mit ihrem
 * ersten bekannten Gut und leuchtet, wenn darin etwas voll oder leer ist; Antippen klappt ihre Güter darunter auf.
 */
function ResourceBar() {
  const s = useStore();
  const g = s.game;
  const [open, setOpen] = useState<string | null>(null);
  const groups = g.content.barGroups
    .map((bg) => ({ bg, known: bg.res.filter((id) => g.isResourceKnown(id)) }))
    .filter((x) => x.known.length > 0);
  if (!groups.length) return <div class="res" aria-label="Rohstoffe"><span class="mute small" style={{ padding: '6px 4px' }}>Noch keine Rohstoffe.</span></div>;
  const opened = groups.find((x) => x.bg.id === open);
  return (
    <div class="resbar">
      <div class="res" aria-label="Rohstoff-Gruppen">
        {groups.map(({ bg, known }) => {
          const full = known.filter((id) => resState(g, id) === 'full');
          const empty = known.filter((id) => resState(g, id) === 'empty');
          const fresh = known.some((id) => Date.now() - (s.fresh.get(id) ?? 0) < 1500);
          const name = (id: string) => g.resById.get(id)?.name ?? id;
          // Spielerwunsch 0.8.4: „leer“ (und gebraucht) gewinnt vor „voll“ – es hält Gebäude an
          const note = empty.length ? `leer: ${name(empty[0])}${empty.length > 1 ? ` +${empty.length - 1}` : ''}` : full.length ? `voll: ${name(full[0])}${full.length > 1 ? ` +${full.length - 1}` : ''}` : `${known.length} ${known.length === 1 ? 'Gut' : 'Güter'}`;
          const isOpen = open === bg.id;
          return (
            <button
              key={bg.id}
              class={'chip gchip' + (bg.small ? ' small' : '') + (empty.length ? ' empty' : full.length ? ' full' : '') + (isOpen ? ' on' : '') + (fresh ? ' pop' : '')}
              style={{ color: 'inherit' }}
              aria-expanded={isOpen}
              aria-label={`${bg.name}: ${note} – ${isOpen ? 'zuklappen' : 'aufklappen'}`}
              onClick={() => setOpen(isOpen ? null : bg.id)}
            >
              <span style={{ color: bg.color }}><Icon name={bg.icon} /></span>
              <span class="rc-body">
                <b class="rc-name">{bg.name}</b>
                <small class="rc-note">{note}</small>
              </span>
            </button>
          );
        })}
      </div>
      {opened && (
        <div class="res sub" aria-label={`Güter: ${opened.bg.name}`}>
          {opened.known.map((id) => <ResChip key={id} id={id} />)}
        </div>
      )}
    </div>
  );
}

function crumbsOf(s: typeof store): Array<{ label: string; route: Route }> {
  const g = s.game;
  const r = s.route;
  // Runde 3, Phase 6.2: auf Ebene 3 ohne „Dorf“ – sonst passt die Zeile mit „↑ n“ und „← Karte“ nicht auf 360 px
  // (Zurück führt über das Reich ins Dorf, rechts öffnet das Haus das Dorf-Blatt)
  const out: Array<{ label: string; route: Route }> = r.level === 3 ? [] : [{ label: 'Dorf', route: { level: 1 } }];
  if (r.level !== 1) out.push({ label: g.realmById.get(r.realm)!.name, route: { level: 2, realm: r.realm } });
  if (r.level === 3) out.push({ label: g.catById.get(r.cat)!.name, route: r });
  return out;
}

function Crumbs() {
  const s = useStore();
  const cs = crumbsOf(s);
  return (
    <nav class="crumbs" aria-label="Pfad">
      {s.route.level > 1 && (
        <button class="iconbtn" aria-label="Zurück" onClick={() => s.back()} style={{ marginRight: 4 }}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
      )}
      {cs.map((c, i) => (
        <>
          {i > 0 && <span class="crumbsep">›</span>}
          <button class="crumb" aria-current={i === cs.length - 1 ? 'page' : undefined} onClick={() => s.go(c.route)}>
            {c.label}
          </button>
        </>
      ))}
      <span class="spacer" />
      <PromoteChip />
      {s.mapSlot && (
        <button
          class="chip mapback"
          onClick={() => {
            s.save();
            location.href = mapLink(s.mapSlot);
          }}
        >
          ← Karte
        </button>
      )}
      {/* Runde 3, Phase 6.2: „← Karte“ öffnet dasselbe – dann kein zweiter Karten-Knopf */}
      {!s.mapSlot && (
        <button
          class="iconbtn"
          aria-label="Karte"
          onClick={() => {
            // Erst speichern: Die Karte liest den Spielstand aus dem Speicher.
            s.save();
            location.href = mapLink(s.mapSlot);
          }}
        >
          <Icon name="map" />
        </button>
      )}
      <button class="iconbtn" aria-label="Dorf und Chronik" onClick={() => s.select({ kind: 'village' })}>
        <Icon name="village" />
      </button>
    </nav>
  );
}

/**
 * Runde 3, Phase 6.2 (Spieltest 0.10.0): „x befördern“ oben – öffnet die Bewohnerliste mit dem Filter „Beförderung
 * möglich“. Nur da, wenn jemand befördert werden kann.
 */
function PromoteChip() {
  const s = useStore();
  const n = promotable(s.game).length;
  if (!n) return null;
  return (
    <button class="chip promochip" aria-label={`${n} Bewohner ${n === 1 ? 'kann' : 'können'} befördert werden – Liste öffnen`} onClick={() => s.select({ kind: 'residents', filter: 'promote' })}>
      ↑ {n}
    </button>
  );
}

function GoalBar() {
  const s = useStore();
  const g = s.game;
  const idx = goals.findIndex((x) => !g.check(x.done));
  const last = useRef({ idx, t: 0 });
  if (idx !== last.current.idx) last.current = { idx, t: Date.now() };
  const justDone = Date.now() - last.current.t < 900;
  if (idx < 0) return null;
  const goal = goals[idx];
  const p = goal.progress ? g.condProgress(goal.progress) : null;
  const cat = goal.cat ? g.catById.get(goal.cat) : undefined;
  return (
    <button
      class={'goalbar' + (justDone ? ' done' : '')}
      aria-label={'Ziel: ' + goal.text}
      onClick={() => {
        if (goal.waves) openWaves();
        else if (goal.village) s.select({ kind: 'village' });
        else if (cat && g.isVisible(cat.id)) s.go({ level: 3, realm: cat.realm, cat: cat.id });
      }}
    >
      <Icon name="target" />
      <span>{goal.text}</span>
      {p && <span class="gp">{fmtInt(Math.min(p.cur, p.need))} / {fmtInt(p.need)}</span>}
    </button>
  );
}

function Toasts() {
  const s = useStore();
  return (
    <div class="toasts" aria-live="polite">
      {s.toasts.map((t) => (
        <button
          key={t.id}
          class="toast"
          style={{ '--c': t.color } as any}
          onClick={() => {
            s.dismissToast(t.id);
            if (t.go) s.go(t.go);
            if (t.open) s.select(t.open);
            if (t.waves) openWaves();
          }}
        >
          <i />
          <span>
            {t.text}
            {t.sub && <small>{t.sub}</small>}
          </span>
        </button>
      ))}
    </div>
  );
}

/**
 * Höhe des offenen Blatts als CSS-Variable `--sheet-h`, damit Hinweis-Toasts über dem Blatt erscheinen
 * und nie den Hauptknopf (z. B. „Leveln auf 2“) verdecken.
 */
function useSheetHeight(ref: { current: HTMLElement | null }, open: boolean) {
  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (!open || !el) {
      root.style.setProperty('--sheet-h', '0px');
      return;
    }
    const set = () => root.style.setProperty('--sheet-h', `${Math.ceil(el.getBoundingClientRect().height)}px`);
    set();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(set) : null;
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      root.style.setProperty('--sheet-h', '0px');
    };
  }, [open, ref.current]);
}

function Sheet() {
  const s = useStore();
  const sel = s.sel;
  const ref = useRef<HTMLElement | null>(null);
  useSheetHeight(ref, !!sel);
  // Runde 3, Phase 6.3: neues Blatt beginnt oben (sonst blieb z. B. die Bewohnerkarte nach dem Miliz-Blatt weggescrollt)
  const selKey = sel ? `${sel.kind}:${'id' in sel ? sel.id : ''}:${'filter' in sel ? sel.filter ?? '' : ''}` : '';
  useEffect(() => {
    if (ref.current) ref.current.scrollTop = 0;
  }, [selKey]);
  if (!sel) return null;
  let body;
  if (sel.kind === 'node') body = <NodeSheet id={sel.id} />;
  else if (sel.kind === 'village') body = <VillageSheet />;
  else if (sel.kind === 'cat') body = <CategorySheet id={sel.id} />;
  else if (sel.kind === 'settings') body = <SettingsSheet />;
  else if (sel.kind === 'res') body = <ResourceSheet id={sel.id} />;
  else if (sel.kind === 'enemies') body = <EnemySheet />;
  else if (sel.kind === 'resident') body = <ResidentSheet id={sel.id} />;
  else if (sel.kind === 'residents') body = <ResidentsSheet key={sel.filter ?? 'all'} filter={sel.filter} />;
  else if (sel.kind === 'prof') body = <ProfessionSheet id={sel.id} />;
  else if (sel.kind === 'build') body = <BuildSheet />;
  else if (sel.kind === 'buildings') body = <BuildingsSheet key={sel.filter ?? 'all'} filter={sel.filter} />;
  else body = <OfflineSheet summary={sel.summary} />;
  return (
    <>
      {sel.kind !== 'node' && <div class="scrim" onClick={() => s.select(null)} />}
      <section class="sheet" role="dialog" aria-label="Details" ref={ref}>
        <div class="grab" />
        {body}
      </section>
    </>
  );
}

function Main() {
  const s = useStore();
  const r = s.route;
  const key = r.level === 1 ? 'v' : r.level === 2 ? 'r:' + r.realm : 'c:' + r.cat;
  // Wischgeste vom linken Rand: zurück
  const start = useRef<{ x: number; y: number } | null>(null);
  const onDown = (e: PointerEvent) => {
    start.current = e.clientX < 28 ? { x: e.clientX, y: e.clientY } : null;
  };
  const onUp = (e: PointerEvent) => {
    const st = start.current;
    start.current = null;
    if (st && e.clientX - st.x > 70 && Math.abs(e.clientY - st.y) < 60) s.back();
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (s.sel) s.select(null);
        else s.back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  return (
    <main onPointerDown={onDown as any} onPointerUp={onUp as any}>
      <div key={key} class={'view ' + (s.navDir === 'in' ? 'enter' : 'back')}>
        {r.level === 1 && <VillageView />}
        {r.level === 2 && <RealmView realm={r.realm} />}
        {r.level === 3 && <CategoryView realm={r.realm} cat={r.cat} />}
      </div>
    </main>
  );
}

export function App() {
  const s = useStore();
  // Runde 3, Phase 6.1: Ladebildschirm, solange die Abwesenheit nachgerechnet wird
  if (s.loading) return <LoadingScreen />;
  if (s.screen === 'title') return <TitleScreen />;
  return (
    <>
      <header class="top">
        <ResourceBar />
        <Crumbs />
        <WaveBar />
        <BuildBar />
        <GoalBar />
      </header>
      <Main />
      <Sheet />
      <Toasts />
      {s.banner && (
        <div class="banner" key={s.banner.id} style={{ '--c': s.banner.color } as any} role="status" onClick={() => { s.banner = null; s.emit(); }}>
          <div class="banner-in">
            <span class="banner-ring" />
            <b>{s.banner.title}</b>
            <span>{s.banner.sub}</span>
          </div>
        </div>
      )}
    </>
  );
}
