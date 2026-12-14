import { defenders, growthAt, isBossWave, ownStrength, scoutReport, wallMaxHp, type KnownEnemy, type KnownWave, type WaveResult } from '../engine/combat';
import { fmt, fmtTime, D } from '../engine/num';
import type { Id } from '../engine/types';
import { resName } from './describe';
import { useState } from 'preact/hooks';
import { unitDef } from '../engine/army';
import { woundedList } from '../engine/residents';
import { WoundedList } from './wounded';
import { Icon } from './icons';
import { store, useStore } from './store';
import { wavesLink } from '../map3d/link';
import { AbilityButton } from './views/hero';
import { DamageReport } from './fort';
import { gemText } from './gear';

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

/**
 * Runde 3, Phase 2.6: Beute/Plünderung nach den Gruppen der Rohstoff-Leiste (Nahrungs-Sorten zählen zu ihrer Gruppe
 * „Nahrung“). Reihenfolge wie in der Leiste, Unbekanntes am Ende unter „Sonstiges“.
 */
export function groupByBar(groups: Array<{ id: Id; name: string; res: Id[] }>, pools: Record<Id, Id | undefined>, r: Record<Id, number>): Array<{ name: string; items: Record<Id, number> }> {
  const out = groups.map((bg) => ({ name: bg.name, items: {} as Record<Id, number> }));
  const rest: Record<Id, number> = {};
  for (const [id, v] of Object.entries(r)) {
    const key = pools[id] ?? id;
    const i = groups.findIndex((bg) => bg.res.includes(key));
    if (i >= 0) out[i].items[id] = v;
    else rest[id] = v;
  }
  if (Object.keys(rest).length) out.push({ name: 'Sonstiges', items: rest });
  return out.filter((x) => Object.keys(x.items).length > 0);
}

function GroupedList({ r }: { r: Record<Id, number> }) {
  const g = store.game;
  const pools = Object.fromEntries(g.content.resources.map((x) => [x.id, x.pool]));
  return (
    <dl class="kv wp-loot">
      {groupByBar(g.content.barGroups, pools, r).map((x) => (
        <>
          <dt>{x.name}</dt>
          <dd>{resList(x.items)}</dd>
        </>
      ))}
    </dl>
  );
}

/** Fähigkeiten des Helden (gekauft) – auslösbar nur hier, während eine Welle läuft (Spielerwunsch 0.9.3). */
function Abilities() {
  const g = store.game;
  // Runde 3, Phase 4: Stufen sind eigene Knoten (2.8) – je Fähigkeit nur die höchste gebaute Stufe, sonst stand
  // „Wirbelwind“ je Stufe einmal da
  const built = g.content.nodes.filter((n) => n.ability && (g.state.nodes[n.id]?.level ?? 0) > 0);
  const top = new Map<string, (typeof built)[number]>();
  for (const n of built) {
    const base = n.id.replace(/_t\d+$/, '');
    if ((top.get(base)?.stage ?? 0) <= (n.stage ?? 1)) top.set(base, n);
  }
  const list = [...top.values()];
  if (!list.length) return null;
  const color = g.realmById.get('hero')?.color ?? '#c0504d';
  return (
    <div class="wp-abil" aria-label="Fähigkeiten des Helden">
      {list.map((n) => (
        <div key={n.id} class="wp-abil-row" style={{ '--c': color } as any}>
          <span class="small">{n.name}</span>
          <AbilityButton id={n.id} />
        </div>
      ))}
    </div>
  );
}

/** Wellen-Tafel: nächste Welle, Prognose, Start, laufender Kampf, letztes Ergebnis. */
export function WavePanel() {
  const s = useStore();
  const [details, setDetails] = useState(false); // vor jedem frühen return (Reihenfolge der Hooks)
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
        {/* Runde 3, Phase 9: Ausdauer des Helden */}
        <div class="wrow"><span>Ausdauer</span><Bar value={g.state.hero.stamina} max={1} cls="hero" /><span class="num">{Math.round(g.staminaFactor() * 100)} %</span></div>
        {(b.armyMax ?? 0) > 0 && <div class="wrow"><span>Truppen</span><Bar value={b.armyHp ?? 0} max={b.armyMax!} cls="army" /><span class="num">{fmt(D(b.armyHp ?? 0))}</span></div>}
        {/* Runde 3, Phase 7 (Spieltest 0.8.0): doppeltes Tempo oder sofort auswerten */}
        <div class="wp-actions">
          <button class={'btn ghost' + (w.speed === 2 ? ' on' : '')} aria-pressed={w.speed === 2} onClick={() => { g.setWaveSpeed(w.speed === 2 ? 1 : 2); s.emit(); }}>
            <Icon name="bolt" /> Tempo ×{w.speed === 2 ? 2 : 1}
          </button>
          <button class="btn ghost" onClick={() => { g.resolveWave(); s.emit(); }}>
            Sofort auswerten
          </button>
        </div>
        <Abilities />
        {b.trial && <p class="warn small">Prüfung: {b.trial}</p>}
        {b.log.length > 1 && <p class="mute small">{b.log[0]}</p>}
      </div>
    );
  }

  // Prognose nur mit genauer Aufklärung (ab Stufe 7, Radar) – sonst weiß der Spieler nicht, wie stark die Welle ist.
  const rep = scoutReport(g);
  const p = rep.forecast;
  const est = rep.current.range;
  const boss = isBossWave(cfg, w.next);
  const resting = t < w.restUntil;
  const defs = defenders(g);
  const last = w.last;
  const loss = Math.round(g.content.combat.waves.defeatLoss * 100);
  const hasList = !!last && Object.keys(last.won ? last.loot : last.lost).length > 0;
  // Runde 3, Phase 2.6 (0.8.4, Spielerwunsch): eigene Verluste – gefallene Einheiten und verwundete Bewohner
  const fallen = Object.entries(last?.fallen ?? {}).filter(([, n]) => n > 0);
  const deadSum = fallen.reduce((a, [, n]) => a + n, 0);
  const hurt = last?.wounded ?? [];
  const lossText = last ? [deadSum > 0 ? `${deadSum} gefallen` : '', hurt.length ? `${hurt.length} ${'Bewohner'} verwundet` : ''].filter(Boolean).join(', ') : '';
  return (
    <div class="card wavepanel">
      <div class="wp-head">
        <b>Nächste: Welle {w.next}{boss ? ' · Boss' : ''}</b>
        <span class="mute small">Bestwert {w.best}</span>
      </div>
      {w.next === 1 && !last && <p class="warn small">Plünderer warten am Waldrand. Sie greifen erst an, wenn du die Welle startest.</p>}
      {p ? (
        <p class={'small ' + (p.won ? 'ok' : 'bad')}>
          {p.won
            ? `Prognose: Sieg – die Mauer hält (${Math.round(p.wallLeft * 100)} % übrig).`
            : `Prognose: Niederlage – ${p.killed} von ${p.total} Gegnern fallen. Erst stärker werden.`}
        </p>
      ) : (
        <p class="small mute">
          {est ? `Aufklärung (Stufe ${rep.stage}): etwa ${est[0]}–${est[1]} Gegner. ` : ''}Wie stark die Gegner sind, weißt du nicht{est ? ' genau' : ''}. Aufklärung bringt Wissen über sie.
        </p>
      )}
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
      <Abilities />
      {/* Runde 3, Phase 2.6 (Spieltest Bild 17/18): auf den ersten Blick nur Mauer-Leben und das letzte Ergebnis */}
      <p class="small wp-wall">
        Mauer <b>{fmt(D(wallMaxHp(g)))}</b> Leben
        {/* Runde 3, Phase 8: mehrere Mauern = Schichten, von außen nach innen */}
        {g.fortWalls().length > 1 && <span class="mute"> ({g.fortWalls().map((w) => `${g.content.combat.fort.rows.find((r) => r.id === w.row)?.name}: ${fmt(D(w.hp))}`).join(' · ')})</span>}
      </p>
      {last && (
        <p class={'small wp-last ' + (last.won ? 'ok' : 'bad')}>
          {last.won
            ? `Welle ${last.wave} abgewehrt, +${fmt(D(last.fame))} Ruhm`
            : `Welle ${last.wave} verloren – ${loss} % aller Vorräte geplündert`}
        </p>
      )}
      {last?.trial && <p class="small mute">Es war eine Prüfung: {last.trial}.</p>}
      {last && (
        <p class={'small wp-losses ' + (lossText ? 'warn' : 'mute')}>
          {lossText ? `Verluste: ${lossText}` : 'Keine eigenen Verluste.'}
        </p>
      )}
      {last?.gem && <p class="small ok">Gefunden: {gemText(g, last.gem)} – einsetzen in Waffe oder Rüstung des Helden.</p>}
      {/* Runde 3, Phase 8: Schäden auf einen Blick, die Liste mit Sprung steht in den Details */}
      {g.damaged().length > 0 && (
        <p class="small warn wp-damage">
          {g.damaged().length} {g.damaged().length === 1 ? 'Bauwerk beschädigt' : 'Bauwerke beschädigt'} – antippen in den Details, dort reparieren
          {last?.ammoShort ? ' · Munition fehlte' : ''}
        </p>
      )}
      <button class="btn ghost wp-more" aria-expanded={details} onClick={() => setDetails(!details)}>
        {details ? 'Details ausblenden' : 'Details'}
      </button>
      {details && (
        <div class="wp-details">
          <h4 class="foe-title">Schaden je Verteidiger</h4>
          <dl class="kv">
            {defs.map((d) => (
              <>
                <dt>{d.name}</dt>
                <dd>{fmt(D(d.dps || d.aura))}/s</dd>
              </>
            ))}
          </dl>
          {last && <BattleReport r={last} />}
          {last && (deadSum > 0 || hurt.length > 0 || (last.saved ?? 0) > 0) && (
            <>
              <h4 class="foe-title">Eigene Verluste in Welle {last.wave}</h4>
              <dl class="kv wp-loot">
                {fallen.map(([id, n]) => (
                  <>
                    <dt>{unitDef(g, id)?.name ?? id}</dt>
                    <dd>{n} gefallen</dd>
                  </>
                ))}
                {(last.saved ?? 0) > 0 && (
                  <>
                    <dt>Krankenhaus</dt>
                    <dd>{last.saved} gerettet</dd>
                  </>
                )}
                {hurt.length > 0 && (
                  <>
                    <dt>Verwundet</dt>
                    <dd>{hurt.join(', ')}</dd>
                  </>
                )}
              </dl>
              {hurt.length > 0 && <p class="small mute">Verwundete fallen eine Weile aus und arbeiten danach wieder.</p>}
            </>
          )}
          {woundedList(g).length > 0 && (
            <>
              <h4 class="foe-title">Verwundet – noch nicht genesen</h4>
              <WoundedList link={false} />
            </>
          )}
          {last && hasList && (
            <>
              <h4 class="foe-title">{last.won ? `Beute aus Welle ${last.wave}` : `Geplündert in Welle ${last.wave}`}</h4>
              <GroupedList r={last.won ? last.loot : last.lost} />
            </>
          )}
          {last && !last.won && <p class="small mute">+{fmt(D(last.fame))} Ruhm auch für die Niederlage.</p>}
        </div>
      )}
    </div>
  );
}

/**
 * Runde 3, Phase 7: Kampfbericht nach der Welle – Schaden je Schadensart und was an Rüstung, Schild oder Immunität
 * abprallte (die einzige Stelle, an der der Spieler etwas über Konter erfährt, AS), dazu Verschleiß und Feldküche.
 */
function BattleReport({ r }: { r: WaveResult }) {
  const g = store.game;
  const types = g.content.combat.dmgTypes;
  const ids = [...new Set([...Object.keys(r.dealt ?? {}), ...Object.keys(r.blocked ?? {})])].filter((id) => (r.dealt?.[id] ?? 0) + (r.blocked?.[id] ?? 0) >= 0.5);
  const worn = Object.entries(r.worn ?? {}).filter(([, v]) => v > 0);
  if (!ids.length && !worn.length && !r.unequipped && !r.eaten && !r.hungry && !r.damaged?.length && !r.ammoShort) return null;
  return (
    <>
      {ids.length > 0 && (
        <>
          <h4 class="foe-title">Kampfbericht Welle {r.wave}</h4>
          <dl class="kv wp-report">
            {ids.map((id) => {
              const dealt = r.dealt?.[id] ?? 0;
              const blocked = r.blocked?.[id] ?? 0;
              const share = dealt + blocked > 0 ? Math.round((blocked / (dealt + blocked)) * 100) : 0;
              return (
                <>
                  <dt>{types[id]?.name ?? id}</dt>
                  <dd>
                    {fmt(D(dealt))} Schaden{share > 0 ? <span class={share >= 50 ? ' bad' : ' mute'}> · {share} % abgeprallt</span> : ''}
                  </dd>
                </>
              );
            })}
          </dl>
        </>
      )}
      {(worn.length > 0 || (r.unequipped ?? 0) > 0 || (r.eaten ?? 0) > 0 || r.hungry) && (
        <dl class="kv wp-loot">
          {worn.length > 0 && (<><dt>Verschleiß</dt><dd>{resList(Object.fromEntries(worn))} ersetzt</dd></>)}
          {(r.unequipped ?? 0) > 0 && (<><dt>Ohne Ersatz</dt><dd class="warn">{r.unequipped} Soldaten kämpfen jetzt ohne Ausrüstung</dd></>)}
          {(r.eaten ?? 0) > 0 && !r.hungry && (<><dt>Feldküche</dt><dd>{fmt(D(r.eaten!))} Nahrung</dd></>)}
          {r.hungry && (
            <>
              <dt>Feldküche</dt>
              <dd class="warn">{(r.eaten ?? 0) > 0 ? `${fmt(D(r.eaten!))} Nahrung – reichte nicht` : 'Keine Nahrung'}, die Soldaten kämpften hungrig (−{Math.round((1 - g.balance.army.hungryAtk) * 100)} % Angriff)</dd>
            </>
          )}
        </dl>
      )}
      {/* Runde 3, Phase 8: Schäden an Mauern, Türmen und Gebäuden, fehlende Munition */}
      <DamageReport damaged={r.damaged} ammoShort={r.ammoShort} />
    </>
  );
}

/** Wechsel in den Wellen-Reiter (Karte mit Wellen-Tafel); vorher speichern, die Karte liest den Spielstand. */
export function openWaves() {
  store.save();
  location.href = wavesLink();
}

/**
 * Reiter „Wellen“ (Spielerwunsch 0.9.3): eine Zeile oben, sobald Wellen bekannt sind. Antippen öffnet die Karte mit
 * der Wellen-Tafel – über dem Verteidigungs-Baum nahm die Tafel zu viel Platz weg.
 */
export function WaveBar() {
  const s = useStore();
  const g = s.game;
  const w = g.state.waves;
  if (!g.state.flags.waveSeen) return null;
  const pending = w.next === 1 && !w.last;
  const go = openWaves;
  if (w.battle) {
    const b = w.battle;
    return (
      <button class="goalbar wavebar fighting" onClick={go} aria-label={`Welle ${b.wave} läuft – Wellen öffnen`}>
        <Icon name="sword" />
        <span>Welle {b.wave}</span>
        <Bar value={b.wallHp} max={b.wallMax} cls="wall" />
        <span class="gp">{b.killed}/{b.total}</span>
      </button>
    );
  }
  if (pending) {
    return (
      <button class="goalbar wavebar" onClick={go} aria-label="Wellen öffnen: Plünderer am Waldrand">
        <Icon name="wave" />
        <span>Plünderer am Waldrand – vorbereiten, dann unter „Wellen“ starten</span>
        <span class="gp">Wellen ›</span>
      </button>
    );
  }
  const rest = g.state.time < w.restUntil;
  return (
    <button class="goalbar wavebar idle" onClick={go} aria-label={`Wellen öffnen: nächste Welle ${w.next}`}>
      <Icon name="wave" />
      <span>Wellen · nächste: Welle {w.next}{isBossWave(g.content.combat.waves, w.next) ? ' · Boss' : ''}</span>
      <span class="gp">{rest ? `Ruhe ${fmtTime(w.restUntil - g.state.time)}` : w.auto ? 'Automatik' : 'bereit ›'}</span>
    </button>
  );
}

/** „???“ mit Hinweis, ab welcher Aufklärungsstufe dieses Wissen kommt (antippbar). Runde 3, Phase 9. */
function Locked({ info }: { info: Id }) {
  const s = useStore();
  const g = s.game;
  const stage = g.content.combat.intelStage[info];
  const node = g.content.nodes.find((n) => n.scout?.stage === stage);
  const known = !!node && g.isVisible(node.id);
  const name = g.content.combat.intel[info] ?? info;
  // Noch unbekannte Knoten nicht verraten (Nebel): dann nur die Stufe.
  const where = node && known ? `Stufe ${stage} (${node.name})` : `Aufklärungsstufe ${stage}`;
  return (
    <button
      class="locked"
      onClick={() => {
        if (node && known) s.jump({ kind: 'node', id: node.id });
        else if (g.isVisible('def_scout')) s.go({ level: 3, realm: 'defense', cat: 'def_scout' });
      }}
    >
      <b>???</b> <span>{name} – ab {where}</span>
    </button>
  );
}

function val(v: number | undefined, f: (x: number) => string) {
  return v === undefined ? '???' : f(v);
}

function EnemyTable({ groups }: { groups: KnownEnemy[] }) {
  const c = store.game.content.combat;
  // Runde 3, Phase 7: Rüstungsart, Klasse und Eigenschaften als Namen – keine Konter-Hinweise (AS: der Spieler lernt)
  const traitText = (t: Id[]) => (t.length ? t.map((x) => c.traits[x]?.name ?? x).join(', ') : '–');
  return (
    <div class="foes">
      {groups.map((e) => (
        <div key={e.type + (e.boss ? ':b' : '')} class={'foecard' + (e.boss ? ' boss' : '')}>
          <div class="foe-h">
            <b>{e.count > 1 || e.approx ? `${e.approx ? 'ca. ' : ''}${e.count} × ` : ''}{e.name}</b>
            <span class="mute small">{e.boss ? 'Boss' : e.flying === undefined ? '' : e.flying ? 'fliegend' : 'am Boden'}</span>
          </div>
          {e.approx ? null : (
          <dl class="foe-kv">
            {e.at !== undefined && (<><dt>Ankunft</dt><dd class="wide">{e.at < 1 ? 'gleich zu Beginn' : `nach ${fmtTime(e.at)}`} von {dirName(e.dir ?? 180)}</dd></>)}
            <dt>Leben</dt><dd>{val(e.hp, (x) => fmt(D(x)))}</dd>
            <dt>Schaden</dt><dd>{val(e.dmg, (x) => `${fmt(D(x))}/s`)}</dd>
            <dt>Tempo</dt><dd>{val(e.speed, (x) => `${fmt(D(x))} m/s`)}</dd>
            <dt>Rüstung</dt><dd>{e.armor === undefined ? '???' : c.armors[e.armor]?.name ?? e.armor}</dd>
            <dt>Klasse</dt><dd class="wide">{e.cls === undefined ? '???' : c.classes[e.cls] ?? e.cls}</dd>
            <dt>Eigenschaften</dt><dd class="wide">{e.traits === undefined ? '???' : traitText(e.traits)}</dd>
          </dl>
          )}
        </div>
      ))}
    </div>
  );
}

const DIRS = ['Norden', 'Nordosten', 'Osten', 'Südosten', 'Süden', 'Südwesten', 'Westen', 'Nordwesten'];
function dirName(a: number) {
  return DIRS[Math.round((((a % 360) + 360) % 360) / 45) % 8];
}

/** Runde 3, Phase 9: Schätzung der Aufklärung (Spanne, häufigste Klasse, Anteile) bzw. genaue Gegnerliste. */
function WaveBlock({ title, kw, known, stage }: { title: string; kw: KnownWave; known: Record<Id, boolean>; stage: number }) {
  const c = store.game.content.combat;
  const exact = kw.groups && !kw.range ? kw.groups.reduce((a, e) => a + e.count, 0) : null;
  const r = kw.range;
  const rangeText = r ? (stage >= 3 ? `${Math.round((r[0] + r[1]) / 2)} ± ${Math.ceil((r[1] - r[0]) / 2)}` : `${r[0]}–${r[1]}`) : '';
  return (
    <>
      <h4 class="foe-title">
        {title} {kw.wave}{exact !== null ? ` · ${exact} Gegner` : r ? ` · ${rangeText} Gegner` : ''}{kw.boss ? ' + Boss' : ''}
      </h4>
      {!r && !kw.groups && <p class="small mute">Eine Welle kommt.</p>}
      {r && <p class="small">Geschätzt {rangeText} Gegner{stage < 4 ? ', Typ unbekannt' : ''}.</p>}
      {kw.mostly && <p class="small">Größtenteils vermutlich {c.classes[kw.mostly] ?? kw.mostly}.</p>}
      {kw.shares && <p class="small">{kw.shares.map((x) => `ca. ${Math.round(x.share * 100)} % ${c.classes[x.cls] ?? x.cls}`).join(', ')}.</p>}
      {kw.groups && <EnemyTable groups={kw.groups} />}
      {!known.range && <Locked info="range" />}
      {known.range && !known.count && <Locked info="count" />}
      {!known.vitals && <Locked info="vitals" />}
    </>
  );
}

/**
 * Blatt „Gegner“: zeigt nur, was die Aufklärung freigeschaltet hat (aus `scoutReport`), den Rest als „???“
 * mit Sprung zum passenden Aufklärungs-Knoten. Die eigene Stärke ist immer sichtbar.
 */
export function EnemySheet() {
  const s = useStore();
  const g = s.game;
  const w = g.state.waves;
  const cfg = g.content.combat.waves;
  const r = scoutReport(g);
  const own = ownStrength(g);
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#c0504d' }}>Gegner</span>
          <h3 style={{ marginTop: 4 }}>Was die Aufklärung weiß</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p class="small mute">
        Je Welle werden Leben und Schaden aller Gegner ×{growthAt(g, g.state.age).toLocaleString('de-DE')} stärker (+{(Math.round((growthAt(g, g.state.age) - 1) * 1000) / 10).toLocaleString('de-DE')} %),
        mit jeder neuen Epoche einmal ×{g.balance.waveAgeJump.toLocaleString('de-DE')}. Dazu kommt etwa jede {Math.round(1 / cfg.countPerWave)}. Welle ein Gegner mehr (höchstens {cfg.maxCount}).
        Alle {cfg.bossEvery} Wellen kommt ein Boss.
      </p>
      <p class="small">
        {r.stage > 0 ? `Aufklärung Stufe ${r.stage}, Level ${r.level}${r.stage < 7 ? ' – alles sind Schätzungen, Getarnte siehst du nicht.' : '.'}` : 'Ohne Aufklärung weißt du nur: Eine Welle kommt.'}
      </p>
      <WaveBlock title={w.battle ? 'Laufende Welle' : 'Nächste Welle'} kw={r.current} known={r.known} stage={r.stage} />
      {r.forecast ? (
        <p class={'small ' + (r.forecast.won ? 'ok' : 'bad')}>
          Prognose: {r.forecast.won ? `Sieg, die Mauer hält (${Math.round(r.forecast.wallLeft * 100)} % übrig)` : `Niederlage, ${r.forecast.killed} von ${r.forecast.total} Gegnern fallen`}.
        </p>
      ) : (
        !w.battle && <Locked info="forecast" />
      )}
      {r.next.length ? r.next.map((kw) => <WaveBlock title="Danach: Welle" kw={kw} known={r.known} stage={r.stage} />) : (
        <>
          <h4 class="foe-title">Die Wellen danach</h4>
          <Locked info="next" />
        </>
      )}
      {r.boss ? (
        <>
          <h4 class="foe-title">Boss in Welle {r.boss.wave}</h4>
          <EnemyTable groups={[r.boss.enemy]} />
        </>
      ) : (
        <>
          <h4 class="foe-title">Nächster Boss</h4>
          <Locked info="boss" />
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
