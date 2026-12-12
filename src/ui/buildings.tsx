// Gebäude-Übersicht (Spielerwunsch 0.11.0): welche Gebäude laufen und welche stehen – wie die Bewohner-Übersicht.
import { useState } from 'preact/hooks';
import type { Game } from '../engine/game';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { store, useStore } from './store';
import { LoadButton, statusText } from './views';

export type BuildingFilter = 'all' | 'stop' | 'slow' | 'run' | 'wait' | 'paused';

/** Einordnung eines gebauten Gebäudes: steht (Engpass), eingeschränkt, läuft, wartet (kein Bedarf), pausiert. */
export function buildingState(g: Game, id: Id): Exclude<BuildingFilter, 'all'> {
  const m = g.machines[id];
  if (!m) return 'run';
  if (m.limit === 'paused') return 'paused';
  if (m.limit === 'idle' || m.limit === 'stocked') return 'wait';
  if (isStalled(g, id)) return 'stop';
  if (m.limit !== 'ok' || statusText(g, id).cls !== 'ok' || g.load(id) < 1) return 'slow';
  return 'run';
}

/**
 * Steht ein Gebäude wirklich? `limit: 'input'` heißt nur „gedrosselt“ – ein Abnehmer, der den ganzen Zulauf
 * wegverarbeitet, läuft weiter. Als „steht“ zählt erst, was unter 2 % seiner möglichen Leistung arbeitet.
 */
export function isStalled(g: Game, id: Id): boolean {
  const m = g.machines[id];
  if (!m || m.limit === 'ok') return false;
  if (m.limit === 'paused' || m.limit === 'idle' || m.limit === 'stocked') return true;
  return m.actual <= m.max.toNumber() * 0.02;
}

/** Alle gebauten Gebäude mit Herstellung (in Inhalts-Reihenfolge); Startknoten wie der Wald sind kein Gebäude. */
export function builtMachines(g: Game): Id[] {
  const start = g.content.start.nodes ?? {};
  return g.activeNodes.filter((n) => g.machines[n.id] && g.node(n.id).level > 0 && !(n.id in start)).map((n) => n.id);
}

const ORDER: Record<Exclude<BuildingFilter, 'all'>, number> = { stop: 0, slow: 1, paused: 2, wait: 3, run: 4 };
const DOT: Record<Exclude<BuildingFilter, 'all'>, string> = { stop: 'var(--bad)', slow: 'var(--warn)', paused: 'var(--mute)', wait: 'var(--mute)', run: 'var(--ok)' };

export function BuildingsSheet({ filter: start }: { filter?: BuildingFilter } = {}) {
  const s = useStore();
  const g = s.game;
  const ids = builtMachines(g);
  const state = new Map(ids.map((id) => [id, buildingState(g, id)] as const));
  const count = (f: BuildingFilter) => (f === 'all' ? ids.length : ids.filter((id) => state.get(id) === f).length);
  const [filter, setFilter] = useState<BuildingFilter>(start ?? 'all');
  const shown = ids
    .filter((id) => filter === 'all' || state.get(id) === filter)
    .sort((a, b) => ORDER[state.get(a)!] - ORDER[state.get(b)!]);
  const chips: Array<[BuildingFilter, string]> = [
    ['all', 'Alle'],
    ['stop', 'Steht'],
    ['slow', 'Eingeschränkt'],
    ['run', 'Läuft'],
    ['wait', 'Kein Bedarf'],
    ['paused', 'Pausiert'],
  ];
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#8a6a4a' }}>Dorf</span>
          <h3 style={{ marginTop: 4 }}>Gebäude: {count('run')} laufen, {count('stop')} stehen</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <div class="filterchips" role="group" aria-label="Filter">
        {chips.filter(([id]) => id === 'all' || count(id) > 0).map(([id, label]) => (
          <button class={'chip fchip' + (filter === id ? ' on' : '')} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label} <small class="num">{count(id)}</small>
          </button>
        ))}
      </div>
      <p class="mute small" style={{ margin: '4px 0 0' }}>
        „Steht“: Zutat fehlt oder Lager/Nebenprodukt voll. „Eingeschränkt“: läuft gedrosselt. „Kein Bedarf“: Vorrat reicht, das Gebäude wartet. Der Regler rechts stellt die Auslastung.
      </p>
      <div class="stack tight" style={{ marginTop: 8 }}>
        {shown.map((id) => <BuildingRow id={id} st={state.get(id)!} />)}
        {!shown.length && <p class="mute small">Kein Gebäude passt zu diesem Filter.</p>}
      </div>
    </>
  );
}

function BuildingRow({ id, st }: { id: Id; st: Exclude<BuildingFilter, 'all'> }) {
  const g = store.game;
  const m = g.machines[id];
  const text = statusText(g, id).text;
  return (
    <div class="bldrow">
      <div class="slotrow">
        <button class="resrow" onClick={() => store.select({ kind: 'node', id })} aria-label={`${g.nodeName(id)}: ${text}`}>
          <span class="bdot" style={{ background: DOT[st] }} aria-hidden="true" />
          <span class="resname">
            <b>{g.nodeName(id)} <small class="num mute nowrap">Lv {g.node(id).level}</small></b>
            <small class={st === 'stop' ? 'warn' : 'mute'}>{text}</small>
          </span>
        </button>
        <LoadButton id={id} />
      </div>
      {m?.limit === 'input' && m.limitRes && (
        <button class="linkbtn bldjump" onClick={() => store.select({ kind: 'res', id: m.limitRes! })}>
          Woher kommt {resName(g, m.limitRes)}? ›
        </button>
      )}
    </div>
  );
}
