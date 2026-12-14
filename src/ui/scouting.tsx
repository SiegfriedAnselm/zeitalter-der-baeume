// Runde 3, Phase 9: Aufklärungsstufe im Knoten-Blatt (Versorgung, Ausfall).
import { fmt, D } from '../engine/num';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { useStore } from './store';

/** Aufklärungsstufe: was sie zeigt, Versorgung je Minute, ob sie gerade wirkt. */
export function ScoutBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id);
  if (!def?.scout) return null;
  const built = g.isBuilt(id);
  const cur = g.scoutStage();
  const short = g.scoutShort(id);
  const active = built && cur.stage === def.scout.stage;
  return (
    <dl class="kv">
      <dt>Stufe</dt>
      <dd>{def.scout.stage}{active ? ' – wirkt gerade' : built && cur.stage < def.scout.stage ? ' – wirkt nicht' : ''}</dd>
      <dt>Versorgung</dt>
      <dd class={short.length ? 'warn' : ''}>
        {Object.entries(def.scout.upkeep).map(([r, v]) => `${fmt(D(v))} ${resName(g, r)}/min`).join(', ')}
        {short.length > 0 && built ? ` – fehlt: ${short.map((r) => resName(g, r)).join(', ')} (Aufklärung sinkt eine Stufe)` : ''}
      </dd>
      {built && cur.stage > def.scout.stage && (<><dt>Jetzt</dt><dd class="mute">Eine höhere Stufe wirkt – diese verbraucht nichts.</dd></>)}
    </dl>
  );
}

