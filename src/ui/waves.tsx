import { defenders, isBossWave, nextBossWave, ownStrength, wallMaxHp, waveGroups, type EnemyGroup } from '../engine/combat';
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
      {w.next === 1 && !last && <p class="warn small">Plünderer warten am Waldrand. Sie greifen erst an, wenn du die Welle startest.</p>}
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
        <button class="btn ghost" onClick={() => s.select({ kind: 'enemies' })}>
          <Icon name="target" /> Gegner
        </button>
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
  // Angekündigt, aber noch nicht gestartet: nur bis zur ersten Welle als Hinweis zeigen
  const pending = !!g.state.flags.waveSeen && w.next === 1 && !w.last;
  if (!w.battle && !pending) return null;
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
      <span>Plünderer am Waldrand – vorbereiten, dann „Welle 1 starten“</span>
    </button>
  );
}

function pct(v: number) {
  return `${Math.round(v * 100)} %`;
}

function EnemyTable({ groups }: { groups: EnemyGroup[] }) {
  return (
    <div class="foes">
      {groups.map((e) => (
        <div key={e.type + (e.boss ? ':b' : '')} class={'foecard' + (e.boss ? ' boss' : '')}>
          <div class="foe-h">
            <b>{e.count > 1 ? `${e.count} × ` : ''}{e.name}</b>
            <span class="mute small">{e.boss ? 'Boss' : e.flying ? 'fliegend' : 'am Boden'}</span>
          </div>
          <dl class="foe-kv">
            <dt>Leben</dt><dd>{fmt(D(e.hp))}</dd>
            <dt>Schaden</dt><dd>{fmt(D(e.dmg))}/s</dd>
            <dt>Tempo</dt><dd>{fmt(D(e.speed))} m/s</dd>
            <dt>Rüstung</dt><dd>{e.armor > 0 ? pct(e.armor) : '–'}</dd>
            <dt>Fliegend</dt><dd>{e.flying ? 'ja' : 'nein'}</dd>
          </dl>
        </div>
      ))}
    </div>
  );
}

/** Blatt „Gegner“: aktuelle und nächste Welle je Gegnertyp, Boss, Wachstum und eigene Stärke – alles aus Daten und Engine. */
export function EnemySheet() {
  const s = useStore();
  const g = s.game;
  const w = g.state.waves;
  const cfg = g.content.combat.waves;
  const cur = w.battle?.wave ?? w.next;
  const nxt = cur + 1;
  const bossAt = nextBossWave(cfg, cur);
  const boss = waveGroups(g, bossAt).find((e) => e.boss);
  const own = ownStrength(g);
  const sum = (gs: EnemyGroup[]) => gs.reduce((a, e) => a + e.count, 0);
  const curG = waveGroups(g, cur).filter((e) => !e.boss);
  const nxtG = waveGroups(g, nxt).filter((e) => !e.boss);
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#c0504d' }}>Gegner</span>
          <h3 style={{ marginTop: 4 }}>Wer angreift</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p class="small mute">
        Je Welle werden Leben und Schaden aller Gegner ×{cfg.growth.toLocaleString('de-DE')} stärker (+{Math.round((cfg.growth - 1) * 100)} %),
        dazu kommt etwa jede {Math.round(1 / cfg.countPerWave)}. Welle ein Gegner mehr (höchstens {cfg.maxCount}).
        Alle {cfg.bossEvery} Wellen kommt ein Boss.
      </p>
      <h4 class="foe-title">{w.battle ? 'Laufende' : 'Nächste'} Welle {cur} · {sum(curG)} Gegner{isBossWave(cfg, cur) ? ' + Boss' : ''}</h4>
      <EnemyTable groups={curG} />
      <h4 class="foe-title">Danach: Welle {nxt} · {sum(nxtG)} Gegner{isBossWave(cfg, nxt) ? ' + Boss' : ''}</h4>
      <EnemyTable groups={nxtG} />
      {boss && (
        <>
          <h4 class="foe-title">Boss in Welle {bossAt}</h4>
          <EnemyTable groups={[boss]} />
        </>
      )}
      <h4 class="foe-title">Deine Stärke</h4>
      <dl class="kv">
        <dt>Held</dt>
        <dd>{fmt(D(own.heroDps))}/s · {fmt(D(own.heroHp))} Leben{own.heroAntiAir ? ' · trifft Fliegende' : ''}</dd>
        <dt>Türme{own.towerCount > 1 ? ` (${own.towerCount})` : ''}</dt>
        <dd>{own.towerCount ? `${fmt(D(own.towerDps))}/s` : 'keine'}</dd>
        {own.trapDps > 0 && (<><dt>Fallen</dt><dd>{fmt(D(own.trapDps))}/s</dd></>)}
        {own.armyHp > 0 && (<><dt>Truppen</dt><dd>{fmt(D(own.armyDps))}/s · {fmt(D(own.armyHp))} Leben</dd></>)}
        <dt>Mauer</dt>
        <dd>{fmt(D(own.wallHp))} Leben</dd>
      </dl>
    </>
  );
}
