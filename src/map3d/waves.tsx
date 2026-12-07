// Wellen-Reiter auf der 3D-Karte (Spielerwunsch 0.9.3): die echte Wellen-Tafel statt der Probe-Welle.
// Auf der Karte läuft das Spiel weiter (gleicher Store wie im Skillbaum), gespeichert wird beim Verlassen.
import { render } from 'preact';
import { useState } from 'preact/hooks';
import '../ui/styles.css';
import { store, useStore } from '../ui/store';
import { EnemySheet, WavePanel } from '../ui/waves';
import { nodeLink } from './link';

const OPEN_KEY = 'zeitalter-der-baeume/map-waves-open';

/** Sprünge aus der Tafel (z. B. „???“ → Aufklärungs-Knoten) führen zurück in den Skillbaum. */
function leaveTo(node: string) {
  store.save();
  location.href = nodeLink(node, 'wellen');
}

function Overlay() {
  const s = useStore();
  const g = s.game;
  const [open, setOpen] = useState(() => new URLSearchParams(location.search).has('wellen') || localStorage.getItem(OPEN_KEY) !== '0');
  if (s.screen !== 'game' || !g.state.flags.waveSeen) return null;
  const b = g.state.waves.battle;
  const toggle = () => {
    localStorage.setItem(OPEN_KEY, open ? '0' : '1');
    setOpen(!open);
  };
  return (
    <>
      <div class={'map-waves' + (open ? ' open' : '')}>
        <button class={'map-btn map-waves-toggle' + (b ? ' fighting' : '')} aria-expanded={open} onClick={toggle}>
          {b ? `Welle ${b.wave} läuft · ${b.killed}/${b.total}` : `Wellen · nächste: Welle ${g.state.waves.next}`}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        {open && <WavePanel />}
      </div>
      {s.sel?.kind === 'enemies' && (
        <>
          <div class="scrim" onClick={() => s.select(null)} />
          <section class="sheet" role="dialog" aria-label="Gegner">
            <div class="grab" />
            <EnemySheet />
          </section>
        </>
      )}
    </>
  );
}

/**
 * Startet das Spiel auf der Karte und zeigt die Wellen-Tafel. `onBattle` meldet den Beginn (Anzahl Gegner) und das
 * Ende eines Kampfs, damit die Karte Gegner über die Südstraße schicken und wieder abräumen kann.
 */
export function mountWaves(el: HTMLElement, onBattle: (start: boolean, count: number) => void) {
  if (store.hasSave) {
    store.start();
    store.continueGame();
    if (store.sel?.kind !== 'enemies') store.sel = null; // Offline-Blatt gibt es nur im Skillbaum
  }
  let wave = store.game.state.waves.battle?.wave ?? 0;
  if (wave) onBattle(true, store.game.state.waves.battle!.total);
  store.subscribe(() => {
    const st = store.game.state.waves.battle;
    if (st && st.wave !== wave) {
      wave = st.wave;
      onBattle(true, st.total);
    } else if (!st && wave) {
      wave = 0;
      onBattle(false, 0);
    }
    // Sprünge aus der Tafel: Knoten → Skillbaum; Kategorie ohne Knoten → ihr erster sichtbarer Knoten
    queueMicrotask(() => {
      const sel = store.sel;
      if (sel?.kind === 'node') return leaveTo(sel.id);
      const r = store.route;
      if (r.level === 3) {
        const first = store.game.content.nodes.find((n) => n.category === r.cat && store.game.isVisible(n.id));
        store.route = { level: 1 };
        if (first) leaveTo(first.id);
      }
    });
  });
  if (import.meta.env?.DEV) (window as any).__store = store;
  render(<Overlay />, el);
}
