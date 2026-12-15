// Runde 3, Phase 5: Energie verteilen (Ochsen; später Wasser, Wind, Dampf, Strom). Die Regel steht in der Engine
// (src/engine/game/energy.ts), hier nur die Anzeige: Tafel im Kategorie-Blatt „Energie“, kurze Leiste über dem Baum
// und der Block „Energie“ im Knoten-Blatt („mit Ochse 150 %, ohne 100 %“).
import { D, fmt } from '../engine/num';
import type { Id } from '../engine/types';
import { Icon } from './icons';
import { resName } from './describe';
import { useStore } from './store';

const pct = (v: number) => `${Math.round(v * 100)} %`;

/** Kopfzeile einer Energie-Art: Einheiten, eingesetzt, frei, Unterhalt, Versorgung. */
function EnergyHead({ kind }: { kind: Id }) {
  const g = useStore().game;
  const def = g.energyDef(kind)!;
  const supply = g.energySupply(kind);
  const used = g.energyUsers(kind).length;
  const ratio = g.energyRatio(kind);
  const swing = g.energySwing(kind);
  const upkeep = Object.entries(g.energyUpkeep(kind)).filter(([, v]) => v > 0);
  return (
    <div class="en-head">
      <span class="en-icon" style={{ color: def.color }}><Icon name={def.icon} /></span>
      <div>
        <b>{def.units}: {supply}</b> <span class="mute small">· eingesetzt {Math.min(used, supply)}{used > supply ? ` (für ${used} Gebäude)` : ''} · frei {g.energyFree(kind)}</span>
        <div class="mute small">
          {upkeep.length ? `Unterhalt −${upkeep.map(([r, v]) => `${fmt(D(v))} ${resName(g, r)}`).join(', ')}/min` : 'kein Unterhalt'}
          {used > 0 && ratio / swing < 0.995 && <span class="warn"> · Versorgung {pct(ratio / swing)}</span>}
          {def.swing && <span class={swing < 0.8 ? 'warn' : ''}> · Wind gerade {pct(swing)}</span>}
        </div>
      </div>
    </div>
  );
}

/**
 * Tafel „Energie verteilen“ (Kategorie-Blatt): je Gebäude mit Anschluss eine Zeile mit großem Schalter (≥ 44 px, mit dem
 * Daumen gut zu treffen). Darüber „Automatisch verteilen“.
 */
export function EnergyPanel({ kind }: { kind: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.energyDef(kind);
  if (!def || g.state.age < def.age) return null;
  const hooks = g.energyHooks(kind);
  const free = g.energyFree(kind);
  const ratio = g.energyRatio(kind);
  return (
    <section class="en-panel" aria-label={`${def.name} verteilen`}>
      <EnergyHead kind={kind} />
      <p class="mute small" style={{ margin: '6px 0' }}>{def.desc}</p>
      <button class="btn wide" disabled={!free && !hooks.some((n) => g.energyOf(n.id) === kind && !g.isActive(g.stageNow(n.id).id))} onClick={() => (g.autoEnergy(kind), s.emit())}>
        Automatisch verteilen
      </button>
      <ul class="en-list">
        {hooks.map((n) => {
          const built = g.isBuilt(n.id);
          const cur = g.stageNow(n.id);
          const on = g.energyOf(n.id) === kind;
          const bonus = g.energyBonus(cur.id, kind);
          const canOn = built && !on && free >= 1;
          return (
            <li class={on ? 'on' : ''}>
              <button class="linkbtn en-name" onClick={() => s.jump({ kind: 'node', id: cur.id })}>
                <b>{built ? g.nodeName(cur.id) : g.baseName(n.id)}</b>
                <span class="mute small">
                  {!built ? 'noch nicht gebaut' : on ? `läuft mit ${pct(1 + bonus * ratio)}` : `+${Math.round(bonus * 100)} % mit ${def.unit}`}
                </span>
              </button>
              <button
                class={`en-toggle${on ? ' on' : ''}`}
                role="switch"
                aria-checked={on}
                aria-label={`${def.unit} für ${g.baseName(n.id)} ${on ? 'abziehen' : (def.verbs?.[0] ?? 'einspannen')}`}
                disabled={!on && !canOn}
                onClick={() => (g.setEnergy(n.id, on ? undefined : kind), s.emit())}
              >
                <Icon name={def.icon} />
                <span>{on ? 'an' : 'aus'}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {!hooks.length && <p class="mute small">Noch kein Gebäude mit Anschluss sichtbar.</p>}
      {free < 1 && hooks.some((n) => g.isBuilt(n.id) && g.energyOf(n.id) !== kind) && (
        <p class="hint">Kein freier {def.unit}. {def.moreHint ?? ''} Oder ein anderes Gebäude abziehen.</p>
      )}
    </section>
  );
}

/** Kurze Leiste über dem Energie-Baum: „Ochsen 3 · eingesetzt 2 · frei 1 – Verteilen ›“. */
export function EnergyStrip({ kind, onOpen }: { kind: Id; onOpen: () => void }) {
  const g = useStore().game;
  const def = g.energyDef(kind);
  if (!def || g.state.age < def.age) return null;
  const supply = g.energySupply(kind);
  const used = Math.min(g.energyUsers(kind).length, supply);
  return (
    <button class="en-strip" onClick={onOpen}>
      <span style={{ color: def.color }}><Icon name={def.icon} /></span>
      <span>
        <b>{def.units} {used} / {supply}</b> <span class="mute small">eingesetzt · {g.energizedCount(kind)} Gebäude mit Energie{def.swing ? ` · Wind ${pct(g.energySwing(kind))}` : ''}</span>
      </span>
      <span class="en-strip-go">Verteilen ›</span>
    </button>
  );
}

/** Block im Knoten-Blatt: „Energie: mit Ochse 150 %, ohne 100 %“ und der Schalter für dieses Gebäude. */
export function EnergyControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  if (!def.energy) return null;
  const kinds = Object.keys(def.energy).map((k) => g.energyDef(k)).filter((k) => !!k && g.state.age >= k.age);
  if (!kinds.length) return null;
  const built = g.isActive(id);
  return (
    <div class="en-node">
      {kinds.map((k) => {
        const on = g.energyOf(id) === k!.id;
        const bonus = g.energyBonus(id, k!.id);
        const ratio = g.energyRatio(k!.id);
        const free = g.energyFree(k!.id);
        return (
          <div>
            <p style={{ margin: '0 0 4px' }}>
              Energie ({k!.name}): <b>mit {k!.unit} {pct(1 + bonus)}, ohne 100 %</b>
              {on && ratio < 0.995 && <span class="warn small"> · gerade {pct(1 + bonus * ratio)} (Versorgung {pct(ratio)})</span>}
            </p>
            <div class="en-row">
              <button
                class={`en-toggle wide${on ? ' on' : ''}`}
                role="switch"
                aria-checked={on}
                disabled={!built || (!on && free < 1)}
                onClick={() => (g.setEnergy(id, on ? undefined : k!.id), s.emit())}
              >
                <Icon name={k!.icon} />
                <span>{on ? `${k!.unit} ${k!.verbs?.[1] ?? 'eingespannt'} – abziehen` : built ? `${k!.unit} ${k!.verbs?.[0] ?? 'einspannen'} (${free} frei)` : 'erst bauen'}</span>
              </button>
              <button
                class="btn ghost en-more"
                onClick={() => {
                  const cat = g.content.categories.find((c) => c.energy === k!.id)?.id;
                  if (!cat || !g.isVisible(cat)) return;
                  s.jump({ kind: 'cat', id: cat });
                  s.select({ kind: 'cat', id: cat });
                }}
              >
                Alle ›
              </button>
            </div>
            {!on && built && free < 1 && (
              <p class="mute small" style={{ margin: '4px 0 0' }}>
                Kein freier {k!.unit} – unter Wirtschaft › {g.content.categories.find((c) => c.energy === k!.id)?.name ?? k!.name} umverteilen. {k!.moreHint ?? ''}
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
