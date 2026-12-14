// Runde 3, Phase 9: Schmuck-Würfe mit Neuwürfeln, Sockel mit Edelsteinen, Ausdauer des Helden.
import { fmt, D } from '../engine/num';
import type { Gem, Id } from '../engine/types';
import { statLabel } from '../data/labels';
import { fmtStat, resName } from './describe';
import { useStore } from './store';
import { CostChips } from './sheets/cost';

type G = ReturnType<typeof useStore>['game'];

function statText(g: G, key: string, value: number) {
  const l = statLabel(key, (id) => resName(g, id), (id) => id);
  const v = fmtStat(value, l.fmt);
  return `${l.name} ${v.startsWith('+') || v.startsWith('-') || v.startsWith('−') ? '' : '+'}${v}`;
}

export function gemText(g: G, gem: Gem) {
  const k = g.content.combat.gems.find((x) => x.id === gem.kind);
  return `${k?.name ?? gem.kind}: ${k ? statText(g, k.key, gem.value) : fmt(D(gem.value))}`;
}

/** Schmuckstück: gewürfelte Boni und Neuwürfeln (Ruhm). */
export function JewelBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id);
  if (!def?.jewel) return null;
  const base = def.base ?? id;
  const rolls = g.state.hero.rolls[base] ?? [];
  const info = g.rerollInfo(base);
  return (
    <div class="jewel">
      <h4 class="foe-title">Gewürfelte Boni</h4>
      {rolls.length ? (
        <ul class="small rolls">
          {rolls.map((r) => <li>{statText(g, r.key, r.value)}</li>)}
        </ul>
      ) : (
        <p class="small mute">Noch keine – jedes Level würfelt einen Bonus.</p>
      )}
      {rolls.length > 0 && (
        <>
          <CostChips cost={info.cost} />
          <button class="btn wide" disabled={!info.ok} onClick={() => g.reroll(base) && (s.save(), s.emit())}>
            Alle neu würfeln
          </button>
        </>
      )}
    </div>
  );
}

/** Sockel an Waffe oder Rüstung: eingesetzte Edelsteine, Steine aus dem Beutel einsetzen. */
export function SocketBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id);
  if (!def?.sockets) return null;
  const base = def.base ?? id;
  const n = g.socketCount(base);
  if (!n) return null;
  const set = g.state.hero.sockets[base] ?? [];
  const bag = g.state.hero.gems;
  return (
    <div class="sockets">
      <h4 class="foe-title">Sockel ({set.length} / {n})</h4>
      {set.map((gem, i) => (
        <div class="row">
          <span class="small">{gemText(g, gem)}</span>
          <button class="btn small ghost" style={{ marginLeft: 'auto' }} onClick={() => g.unsocketGem(base, i) && (s.save(), s.emit())}>Herausnehmen</button>
        </div>
      ))}
      {set.length < n && (bag.length ? (
        bag.map((gem, i) => (
          <div class="row">
            <span class="small">{gemText(g, gem)}</span>
            <button class="btn small" style={{ marginLeft: 'auto' }} onClick={() => g.socketGem(base, i) && (s.save(), s.emit())}>Einsetzen</button>
          </div>
        ))
      ) : (
        <p class="small mute">Edelsteine findest du nach gewonnenen Wellen, sicher nach jedem Boss.</p>
      ))}
    </div>
  );
}

/** Ausdauer des Helden als Zeile (Heldentafel und Kampf). */
export function staminaText(g: G) {
  const st = g.state.hero.stamina;
  return `${Math.round(st * 100)} % (Leistung ${Math.round(g.staminaFactor() * 100)} %, leer ${Math.round(g.staminaFloor() * 100)} %)`;
}
