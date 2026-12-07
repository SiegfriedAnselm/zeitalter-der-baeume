// Ebene 3: Kategorie als Kette/Liste mit Knotenkarten, Pfeilen und Beständen.
import { useEffect, useRef } from 'preact/hooks';
import { HousePanel, JobResidents, WorkerBadge } from '../guilds';
import { armyCap, armyUsed } from '../../engine/army';
import { unitStats } from '../../engine/combat';
import type { Game } from '../../engine/game';
import { convertInput, feedsInto } from '../../engine/formulas';
import { fmt, fmtInt, D } from '../../engine/num';
import type { Id, NodeDef } from '../../engine/types';
import { condText, resName } from '../describe';
import { Icon } from '../icons';
import { store, useStore } from '../store';
import { WavePanel } from '../waves';
import { ResearchList, ResearchQueue } from '../research';
import { Pips, statusText, LoadButton, ReqList, effectSummary } from './common';
import { ChoiceCard, AbilityButton, HeroPanel } from './hero';

function isMachine(n: NodeDef) {
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}

function outputs(n: NodeDef): Id[] {
  const out: Id[] = [];
  for (const e of n.effects) {
    if (e.type === 'produce') out.push(e.res);
    if (e.type === 'convert') out.push(...Object.keys(e.output));
  }
  return out;
}

/** Ausstoß je Arbeitsgang (1 bei reiner Produktion). */
function outAmount(n: NodeDef, res: Id): number {
  for (const e of n.effects) {
    if (e.type === 'produce' && e.res === res) return 1;
    if (e.type === 'convert' && e.output[res] !== undefined) return e.output[res];
  }
  return 1;
}

/** Tatsächlicher Ausstoß, z. B. „12 Stämme/min“. */
function outRateText(g: Game, n: NodeDef): string {
  const m = g.machines[n.id];
  // Runde 3, Phase 2.6: bei Werkstätten das laufende Rezept, nicht das erste
  const run = m?.recipe !== undefined && m.recipe >= 0 ? n.effects[m.recipe] : undefined;
  const res = run?.type === 'convert' ? Object.keys(run.output)[0] : outputs(n)[0];
  if (!m || !res) return '';
  return `${fmt(D(m.actual * 60 * outAmount(n, res)))} ${resName(g, res)}/min`;
}

function inputs(n: NodeDef): Id[] {
  const out: Id[] = [];
  for (const e of n.effects) if (e.type === 'convert') out.push(...Object.keys(convertInput(e, store.game.node(n.id).tier)));
  return out;
}

function NodeCard({ n, color }: { n: NodeDef; color: string }) {
  const s = store;
  const g = s.game;
  const st = g.node(n.id);
  const info = g.buyInfo(n.id);
  const m = g.machines[n.id];
  const fresh = Date.now() - (s.fresh.get(n.id) ?? 0) < 1500;
  const pulsing = Date.now() - (s.pulse.get(n.id) ?? 0) < 700;
  const selected = s.sel?.kind === 'node' && s.sel.id === n.id;
  const status = statusText(g, n.id);
  const maxL = n.maxLevel ?? g.balance.maxLevel;
  // Runde 3, Phase 2.6: nur der Effekt (aktives Rezept, ohne Querverbindungen); Beschreibung, Rezepte, Puffer und
  // „Gebraucht für“ stehen im Blatt (Antippen der Karte). Noch nicht gekauft: was Level 1 bringt.
  const fx = st.level > 0 ? effectSummary(g, n.id, st.tier, st.level, true) : effectSummary(g, n.id, 1, 1, true);
  const rate = m ? m.max.toNumber() : 0;
  // Fortschrittsbalken: bei langsamer Produktion „nächste Einheit“, sonst Auslastung
  const slow = rate > 0 && rate < 1.5;
  const prog = !m || st.level <= 0 ? null : slow ? m.progress : Math.min(1, m.actual / Math.max(1e-9, rate));
  const btn = info.action === 'hire' ? n.hireLabel ?? 'Kaufen' : info.action === 'tier' ? `Stufe ${g.nodeName(n.id, info.nextTier).split(' ').pop()}` : 'Leveln';
  const ageBlock = info.block?.kind === 'age' ? g.content.ages.find((a) => a.n === (info.block as { age: number }).age) : undefined;
  const gateMiss = info.block?.kind === 'gate' ? info.block.items.find((x) => !x.ok) : undefined;
  const costTxt = ageBlock
    ? `ab ${ageBlock.name}`
    : gateMiss
      ? `Hürde: ${gateMiss.kind === 'any' ? 'eins von mehreren' : condText(g, gateMiss.cond).text}`
      : Object.entries(info.cost)
        .map(([r, v]) => `${fmt(v)} ${resName(g, r)}`)
        .join(', ');
  const isConv = n.effects.some((e) => e.type === 'convert');
  // Rätselhilfe: Wer frisst den Rohstoff, der für den Bau fehlt?
  const eater =
    info.action === 'hire' && info.block?.kind === 'res'
      ? info.block.missing.map((r) => ({ r, by: g.consumersOf(r)[0] })).find((x) => x.by && x.by.id !== n.id)
      : undefined;
  return (
    <div
      class={`card ncard${st.level > 0 ? ' hired' : ''}${selected ? ' sel' : ''}${fresh ? ' new' : ''}${pulsing ? ' lvlup' : ''}${info.ok ? ' can' : ''}`}
      style={{ '--c': color } as any}
      role="button"
      tabIndex={0}
      aria-label={`${g.nodeName(n.id)}, Level ${st.level}`}
      onClick={() => s.select({ kind: 'node', id: n.id })}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), s.select({ kind: 'node', id: n.id }))}
    >
      <div class="disc">
        <Icon name={n.icon} />
        {st.level > 0 && m && slow && <Floaty g={g} n={n} />}
      </div>
      <div>
        <div class="title">
          <h3>{st.level > 0 ? g.nodeName(n.id) : g.baseName(n.id)}</h3>
          <Pips level={st.level} max={maxL} />
        </div>
        <div class="fx">{fx}</div>
      </div>
      <div class="buy">
        {info.block?.kind !== 'max' && (
          <button
            class="lvlbtn"
            disabled={!info.ok}
            aria-label={`${btn}: ${costTxt || 'kostenlos'}`}
            onClick={(e) => {
              e.stopPropagation();
              s.buy(n.id);
            }}
          >
            {btn}
            <small>{costTxt || 'kostenlos'}</small>
          </button>
        )}
      </div>
      {st.level > 0 && (m || isConv || n.ability) && (
        <div class={'status ' + status.cls} style={{ gridColumn: '2 / -1' }}>
          {!n.ability && <span class="dotlive" />}
          {!n.ability && <span class="stxt">{status.text}</span>}
          {n.job && <WorkerBadge id={n.id} />}
          {m && m.limit !== 'paused' && st.level > 0 && <span class="mute num">· {outRateText(g, n)}</span>}
          {n.ability && <AbilityButton id={n.id} />}
          {m && <LoadButton id={n.id} />}
        </div>
      )}
      {eater && (
        <div class="eater" style={{ gridColumn: '1 / -1' }}>
          Der {eater.by.name} verbraucht alle {resName(g, eater.r)}.{' '}
          <button
            class="linkbtn"
            onClick={(e) => {
              e.stopPropagation();
              g.setLoad(eater.by.id, 0);
              s.emit();
            }}
          >
            {eater.by.name} auf 0 %
          </button>
        </div>
      )}
      {prog !== null && (
        <div class={'prog' + (slow ? '' : ' smooth')}>
          <i style={{ width: `${(prog * 100).toFixed(1)}%` }} />
        </div>
      )}
    </div>
  );
}

/** „+1 Baum“, sobald eine ganze Einheit fertig ist (nur bei langsamer Produktion). */
function Floaty({ g, n }: { g: Game; n: NodeDef }) {
  const res = outputs(n)[0];
  const made = Math.floor(g.stat('made:' + res).toNumber());
  const prev = useRef(made);
  const items = useRef<Array<{ id: number; text: string }>>([]);
  if (made > prev.current) {
    const diff = made - prev.current;
    items.current = [...items.current.slice(-2), { id: Date.now() + Math.random(), text: `+${diff}` }];
  }
  prev.current = made;
  const now = Date.now();
  items.current = items.current.filter((x) => now - x.id < 1000);
  return (
    <>
      {items.current.map((x) => (
        <span key={x.id} class="floaty" aria-hidden="true">
          {x.text}
        </span>
      ))}
    </>
  );
}

function TeaseCard({ n }: { n: NodeDef }) {
  const g = store.game;
  const p = g.condProgress(n.unlock);
  const reqs = g.requirements(n.id);
  return (
    <div class="card ncard tease" aria-label="Unbekannter Knoten">
      <div class="disc">?</div>
      <div>
        <h3>???</h3>
        {/* Runde 3, Phase 2.6 (Bild 5/6): kurz „Noch nicht freigeschaltet“, Voraussetzungen hinter einem Knopf */}
        <div class="small">Noch nicht freigeschaltet</div>
        {n.hint && <div class="small mute">{n.hint}</div>}
        <ReqList items={reqs} collapsible />
      </div>
      {p && (
        <div class="prog smooth" style={{ '--c': 'var(--mute)' } as any}>
          <i style={{ width: `${Math.min(100, (p.cur / p.need) * 100).toFixed(1)}%` }} />
        </div>
      )}
    </div>
  );
}

function Arrow({ g, from, to, color }: { g: Game; from: NodeDef; to: NodeDef; color: string }) {
  const outs = outputs(from);
  const ins = inputs(to);
  const res = outs.find((r) => ins.includes(r));
  const m = g.machines[from.id];
  const rate = m && res ? m.actual * 60 * outAmount(from, res) : 0;
  const on = rate > 0.01;
  const starved = g.machines[to.id]?.limit === 'input';
  return (
    <div class={'arrow' + (on ? ' on' : '') + (starved ? ' starved' : '')} style={{ '--c': color } as any} aria-hidden="true">
      <svg viewBox="0 0 24 46">
        <line class="flow" x1="12" y1="2" x2="12" y2="38" />
        <path d="M5 34l7 9 7-9" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
      </svg>
      <span class="num">
        {res ? resName(g, res) : ''}
        {on ? ` · ${fmt(D(rate))}/min` : ''}
      </span>
    </div>
  );
}

function Stocks({ g, resIds, color }: { g: Game; resIds: Id[]; color: string }) {
  return (
    <div class="stocks">
      {resIds.map((r) => {
        const v = g.res(r);
        const cap = g.cap(r);
        const full = cap ? v.gte(cap.mul(0.999)) : false;
        const net = (g.net[r] ?? 0) * 60;
        const def = g.resById.get(r);
        return (
          <button
            class={'stock' + (full ? ' full' : '')}
            style={{ '--c': def?.color ?? color } as any}
            aria-label={`${def?.name}: ${fmtInt(v)}${cap ? ' von ' + fmtInt(cap) : ''}, Details`}
            onClick={() => store.select({ kind: 'res', id: r })}
          >
            <div class="row1">
              <span>{def?.name}</span>
              <b>
                {fmtInt(v)}
                {cap && <span class="mute small"> / {fmtInt(cap)}</span>}
              </b>
            </div>
            <div class="flows num">
              <span class="in">+{fmt(D((g.made[r] ?? 0) * 60))}</span>
              <span class="out">{(g.used[r] ?? 0) * 60 < 0.005 ? '0' : '−' + fmt(D((g.used[r] ?? 0) * 60))}</span>
              <span class="mute">/min</span>
            </div>
            <div class={'rate' + (net < -0.01 ? ' neg' : '')}>
              netto {Math.abs(net) < 0.01 ? '±0' : `${net > 0 ? '+' : ''}${fmt(D(net))}`}/min
              {full && ' · voll'}
            </div>
            {cap && (
              <div class="fill">
                <i style={{ width: `${Math.min(100, v.div(cap).toNumber() * 100).toFixed(1)}%` }} />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Engpass-Hinweis für eine Kette: das erste Glied, das wartet oder staut. */
function bottleneck(g: Game, chain: NodeDef[]): string | null {
  for (const n of chain) {
    const m = g.machines[n.id];
    if (!m || g.node(n.id).level <= 0 || !g.isVisible(n.id)) continue;
    if (m.limit === 'input') return `Engpass: ${n.name} wartet auf ${resName(g, m.limitRes!)}.`;
  }
  for (const n of chain) {
    const m = g.machines[n.id];
    if (!m || g.node(n.id).level <= 0 || !g.isVisible(n.id)) continue;
    if (m.limit === 'output') {
      const r = g.resById.get(m.limitRes!);
      const grp = g.content.storageGroups.find((x) => x.id === r?.storage);
      return `Engpass: ${grp?.name ?? 'Lager'} voll (${r?.name}) – ${n.name} staut.`;
    }
  }
  return null;
}

export function CategoryView({ realm, cat }: { realm: Id; cat: Id }) {
  const s = useStore();
  const g = s.game;
  const c = g.catById.get(cat)!;
  const r = g.realmById.get(realm)!;
  const nodes = g.nodesOfCat.get(cat) ?? [];
  const shown = nodes.filter((n) => g.isVisible(n.id) || g.isTeased(n.id));
  const chain = c.layout === 'chain' ? shown.filter(isMachine) : [];
  const rest = shown.filter((n) => !chain.includes(n));

  // Sichtbare Knoten als gesehen markieren
  const seenRef = useRef('');
  useEffect(() => {
    const ids = [...shown.filter((n) => g.isVisible(n.id)).map((n) => n.id), ...(g.researchOfCat.get(cat) ?? []).filter((x) => g.isVisible(x.id)).map((x) => x.id)];
    const key = ids.join(',');
    if (key !== seenRef.current) {
      seenRef.current = key;
      for (const id of ids) g.state.viewed[id] = true;
    }
  });

  const resIds: Id[] = [];
  for (const n of nodes)
    if (g.isVisible(n.id) && g.node(n.id).level > 0)
      for (const id of [...inputs(n), ...outputs(n)]) if (!resIds.includes(id) && g.isResourceKnown(id)) resIds.push(id);

  const card = (n: NodeDef) => (g.isVisible(n.id) ? <NodeCard key={n.id} n={n} color={r.color} /> : <TeaseCard key={n.id} n={n} />);

  return (
    <div class="cat">
      <div class="cat-head">
        <h2 style={{ color: r.color }}>{c.name}</h2>
        <span class="mute small">{c.desc}</span>
      </div>
      {resIds.length > 0 && <Stocks g={g} resIds={resIds} color={r.color} />}
      {chain.length > 0 && (() => {
        const b = bottleneck(g, chain);
        return <div class={'bottleneck' + (b ? '' : ' none')} role="status">{b ?? ' '}</div>;
      })()}
      {realm === 'hero' && g.chosen('heroClass') && <HeroPanel />}
      {realm === 'defense' && <WavePanel />}
      {c.residents && <HousePanel />}
      {c.job && <JobResidents job={c.job} />}
      {(g.researchOfCat.get(cat) ?? []).length > 0 && (
        <>
          <ResearchQueue />
          <ResearchList cat={cat} color={r.color} />
        </>
      )}
      {(g.choicesOfCat.get(cat) ?? []).filter((ch) => g.isVisible(ch.id)).map((ch) => (
        <ChoiceCard key={ch.id} id={ch.id} color={r.color} />
      ))}
      {chain.length > 0 && (
        <div>
          {chain.map((n, i) => (
            <div key={n.id}>
              {i > 0 && !feedsInto(chain[i - 1], n) && <div class="chain-gap" aria-hidden="true" />}
              {i > 0 && feedsInto(chain[i - 1], n) && g.isVisible(n.id) && <Arrow g={g} from={chain[i - 1]} to={n} color={r.color} />}
              {i > 0 && feedsInto(chain[i - 1], n) && !g.isVisible(n.id) && <div class="arrow" aria-hidden="true"><svg viewBox="0 0 24 46"><line class="flow" x1="12" y1="2" x2="12" y2="40" /></svg></div>}
              {card(n)}
            </div>
          ))}
        </div>
      )}
      {rest.length > 0 && (
        <>
          {chain.length > 0 && <div class="section">Ausbau</div>}
          <div class="stack">
            {rest.map((n, i) => {
              const first = n.group && n.group !== rest[i - 1]?.group;
              const stats = first && g.isVisible(n.id) ? <UnitHead key={'h:' + n.group} id={n.group!} /> : null;
              const sep = first && i > 0 ? <div key={'s:' + n.group} class="groupsep" /> : null;
              return [sep, card(n), stats];
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** Kopf einer Einheiten-Gruppe: Truppgröße und aktuelle Werte. */
function UnitHead({ id }: { id: Id }) {
  const g = store.game;
  const u = g.content.combat.units.find((x) => x.id === id);
  if (!u) return null;
  const us = unitStats(g, u);
  const queued = g.state.army.queue.filter((o) => o.unit === u.id).reduce((n, o) => n + o.n, 0);
  return (
    <div class="unithead">
      <span class="mute small">
        Trupp <b>{us.size}</b>{queued ? ` (+${queued} in Ausbildung)` : ''} · {g.nodeById.get(u.building)?.name} {armyUsed(g, u.building)} / {armyCap(g, u.building)} Plätze · Angriff <b>{fmt(D(us.atk))}</b> · Verteidigung <b>{fmt(D(us.def))}</b> · Leben <b>{fmt(D(us.hp))}</b> · Tempo <b>{fmt(D(us.speed))}</b>
        {u.range ? ` · ${u.range} m` : ''}{u.antiAir ? ' · trifft Fliegende' : ''}
      </span>
    </div>
  );
}
