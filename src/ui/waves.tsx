import { defenders, isBossWave, wallMaxHp } from '../engine/combat';
import { fmt, fmtTime, D } from '../engine/num';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { Icon } from './icons';
import { store, useStore } from './store';

function Bar({ value, max, cls }: { value: number; max: number; cls: string }) {
  const p = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  return (
    <div class={'wbar ' + cls} role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${p * 100}%` }} />
    </div>
  );
}

function resList(r: Record<Id, number>) {
  return Object.entries(r)
    .map(([id, v]) => `${fmt(D(v))} ${resName(store.game, id)}`)
    .join(', ');
}

/** Wellen-Tafel: nächste Welle, Prognose, Start, laufender Kampf, letztes Ergebnis. */
export function WavePanel() {
  const s = useStore();
  const g = s.game;
  const w = g.state.waves;
  const cfg = g.content.combat.waves;
  if (!g.state.flags.waveSeen) return null;
  const b = w.battle;
  const t = g.state.time;

  if (b) {
    const alive = b.enemies.filter((e) => e.hp > 0 && e.spawnAt <= b.t);
    return (
      <div class="card wavepanel fighting" aria-live="polite">
        <div class="wp-head">
          <b>Welle {b.wave} läuft{isBossWave(cfg, b.wave) ? ' · Boss' : ''}</b>
          <span class="mute small">{b.killed} / {b.total} besiegt</span>
        </div>
        <div class="lane" aria-label="Schlachtfeld">
          <span class="lane-wall" />
          {alive.map((e, i) => (
            <span
              key={i}
              class={'foe' + (e.flying ? ' fly' : '') + (e.boss ? ' boss' : '') + (e.dist <= 0 ? ' at' : '')}
              style={{ left: `${(e.dist / cfg.distance) * 100}%`, opacity: 0.4 + 0.6 * (e.hp / Math.abs(e.max)) }}
              title={e.name}
            />
          ))}
        </div>
        <div class="wrow"><span>Mauer</span><Bar value={b.wallHp} max={b.wallMax} cls="wall" /><span class="num">{fmt(D(b.wallHp))}</span></div>
        <div class="wrow"><span>Held</span><Bar value={b.heroHp} max={b.heroMax} cls="hero" /><span class="num">{b.heroDown ? 'verwundet' : fmt(D(b.heroHp))}</span></div>
        {(b.armyMax ?? 0) > 0 && <div class="wrow"><span>Truppen</span><Bar value={b.armyHp ?? 0} max={b.armyMax!} cls="army" /><span class="num">{fmt(D(b.armyHp ?? 0))}</span></div>}
        {b.log.length > 1 && <p class="mute small">{b.log[0]}</p>}
      </div>
    );
  }

  const p = g.predictWave();
  const boss = isBossWave(cfg, w.next);
  const resting = t < w.restUntil;
  const defs = defenders(g);
  const last = w.last;
  return (
    <div class="card wavepanel">
      <div class="wp-head">
        <b>Nächste: Welle {w.next}{boss ? ' · Boss' : ''}</b>
        <span class="mute small">Bestwert {w.best}</span>
      </div>
      {w.comesAt !== null && <p class="warn small">Die Plünderer kommen in {fmtTime(Math.max(0, w.comesAt - t))}.</p>}
      <p class={'small ' + (p.won ? 'ok' : 'bad')}>
        {p.won
          ? `Prognose: Sieg – die Mauer hält (${Math.round(p.wallLeft * 100)} % übrig).`
          : `Prognose: Niederlage – ${p.killed} von ${p.total} Gegnern fallen. Erst stärker werden.`}
      </p>
      <div class="wp-actions">
        <button class="btn color" style={{ '--c': '#c0504d' } as any} disabled={resting} onClick={() => { g.startWave(); s.emit(); }}>
          <Icon name="sword" /> {resting ? `Ruhe ${fmtTime(w.restUntil - t)}` : `Welle ${w.next} starten`}
        </button>
        {g.canAutoWave() && (
          <button class={'btn ghost' + (w.auto ? ' on' : '')} aria-pressed={w.auto} onClick={() => { g.setAutoWaves(!w.auto); s.emit(); }}>
            <Icon name="wave" /> Automatik {w.auto ? 'an' : 'aus'}
          </button>
        )}
      </div>
      <div class="wp-defs small">
        {defs.map((d) => (
          <span key={d.id}>{d.name} <b>{fmt(D(d.dps || d.aura))}</b>/s</span>
        ))}
        <span>Mauer <b>{fmt(D(wallMaxHp(g)))}</b></span>
      </div>
      {last && (
        <p class="mute small">
          Welle {last.wave}: {last.won ? 'abgewehrt' : 'verloren'}, +{fmt(D(last.fame))} Ruhm
          {last.won && Object.keys(last.loot).length > 0 && `, Beute: ${resList(last.loot)}`}
          {!last.won && Object.keys(last.lost).length > 0 && `. Geplündert: ${resList(last.lost)}`}
        </p>
      )}
    </div>
  );
}

/** Kurze Leiste oben, solange ein Kampf läuft oder eine Welle angekündigt ist. */
export function WaveBar() {
  const s = useStore();
  const g = s.game;
  const w = g.state.waves;
  const r = s.route;
  if (r.level === 3 && r.realm === 'defense') return null;
  if (!w.battle && w.comesAt === null) return null;
  const go = () => s.go({ level: 3, realm: 'defense', cat: 'def_walls' });
  if (w.battle) {
    const b = w.battle;
    return (
      <button class="goalbar wavebar fighting" onClick={go} aria-label={`Welle ${b.wave} läuft, zur Verteidigung`}>
        <Icon name="sword" />
        <span>Welle {b.wave}</span>
        <Bar value={b.wallHp} max={b.wallMax} cls="wall" />
        <span class="gp">{b.killed}/{b.total}</span>
      </button>
    );
  }
  return (
    <button class="goalbar wavebar" onClick={go}>
      <Icon name="wave" />
      <span>Angriff in {fmtTime(Math.max(0, (w.comesAt ?? 0) - g.state.time))} – Verteidigung vorbereiten</span>
    </button>
  );
}
