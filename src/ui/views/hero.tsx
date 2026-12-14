// Wahlen, Fähigkeiten und Helden-Tafel.
import { staminaText } from '../gear';
import { useState } from 'preact/hooks';
import { heroStats } from '../../engine/combat';
import { fmt, D } from '../../engine/num';
import type { Id } from '../../engine/types';
import { Icon } from '../icons';
import { store, useStore } from '../store';

export function ChoiceCard({ id, color }: { id: Id; color: string }) {
  const s = useStore();
  const g = s.game;
  const ch = g.choiceById.get(id)!;
  const chosen = g.chosen(id);
  const [pick, setPick] = useState<Id | null>(null);
  return (
    <div class="card choicecard" style={{ '--c': color } as any}>
      <h3>{ch.name}</h3>
      <p class="mute small" style={{ margin: '2px 0 8px' }}>{ch.desc}</p>
      <div class="options">
        {ch.options.map((o) => {
          const isChosen = chosen === o.id;
          const dim = chosen && !isChosen;
          return (
            <button
              class={'option' + (isChosen ? ' chosen' : '') + (pick === o.id ? ' pick' : '') + (dim ? ' dim' : '')}
              disabled={!!chosen}
              aria-pressed={isChosen || pick === o.id}
              onClick={() => setPick(o.id)}
            >
              <span class="odisc"><Icon name={o.icon} /></span>
              <b>{o.name}</b>
              <small>{o.desc}</small>
              {isChosen && <span class="tagline">gewählt</span>}
            </button>
          );
        })}
      </div>
      {!chosen && (
        <button
          class="btn wide color"
          style={{ marginTop: 10 }}
          disabled={!pick}
          onClick={() => {
            if (pick && g.choose(id, pick)) {
              navigator.vibrate?.(30);
              s.save();
              s.emit();
            }
          }}
        >
          {pick ? `${ch.options.find((o) => o.id === pick)!.name} wählen – endgültig bis zum Prestige` : 'Wähle eine Option'}
        </button>
      )}
    </div>
  );
}

export function AbilityButton({ id }: { id: Id }) {
  const s = store;
  const g = s.game;
  const def = g.nodeById.get(id)!;
  const active = g.isAbilityActive(id);
  const cd = g.abilityCooldown(id);
  const until = g.state.abilities[id]?.until ?? 0;
  const left = Math.max(0, until - g.state.time);
  const a = g.state.abilities[id];
  const total = a ? a.ready - (a.until - def.ability!.duration) : def.ability!.cooldown;
  const frac = active ? left / def.ability!.duration : cd > 0 ? 1 - cd / total : 1;
  // Runde 3, Phase 2.5: nur während einer laufenden Welle auslösbar
  const noWave = !g.state.waves.battle && !active && cd <= 0;
  return (
    <button
      class={'abilbtn' + (active ? ' active' : cd > 0 ? ' cooling' : noWave ? '' : ' ready')}
      disabled={active || cd > 0 || noWave}
      aria-label={`${def.name} auslösen`}
      style={{ '--p': `${(frac * 100).toFixed(1)}%` } as any}
      onClick={(e) => {
        e.stopPropagation();
        if (g.activateAbility(id)) {
          navigator.vibrate?.(20);
          s.emit();
        }
      }}
    >
      <Icon name="bolt" />
      {active ? `aktiv ${Math.ceil(left)} s` : cd > 0 ? `${Math.ceil(cd)} s` : noWave ? 'in der Welle' : 'Auslösen'}
    </button>
  );
}

export function HeroPanel() {
  const g = store.game;
  const h = heroStats(g, g.content.combat.hero);
  const cls = g.chosen('heroClass') === 'melee' ? 'Nahkämpfer' : 'Fernkämpfer';
  const rows: Array<[string, string]> = [
    ['Schaden/s', fmt(D(h.dps))],
    ['Treffer', fmt(D(h.atk))],
    ['Angriffe/s', fmt(D(h.aps))],
    ['Ziele', String(Math.floor(h.targets))],
    ['Leben', fmt(D(h.hp))],
    ['Rüstung', fmt(D(h.armor))],
    ['Reichweite', fmt(D(h.range))],
    ['Krit.', `${Math.round(h.crit * 100)} %`],
    // Runde 3, Phase 9: Ausdauer (sinkt im Kampf, füllt sich zwischen den Wellen)
    ['Ausdauer', staminaText(g)],
  ];
  return (
    <div class="card heropanel">
      <div class="hp-head">
        <b>{cls}</b>
        <span class="mute small">{h.antiAir ? 'trifft Fliegende' : 'trifft keine Fliegenden'}</span>
      </div>
      <dl>
        {rows.map(([k, v]) => (
          <>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </>
        ))}
      </dl>
    </div>
  );
}
