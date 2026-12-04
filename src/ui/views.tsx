import { useEffect, useRef, useState } from 'preact/hooks';
import { HousePanel, JobResidents, WorkerBadge } from './guilds';
import { armyCap, armyUsed } from '../engine/army';
import { heroStats, unitStats } from '../engine/combat';
import type { Game } from '../engine/game';
import { convertInput, feedsInto } from '../engine/formulas';
import { fmt, fmtInt, D } from '../engine/num';
import type { Id, NodeDef } from '../engine/types';
import { condText, describeEffect, resName } from './describe';
import type { ReqItem } from '../engine/game';
import { Icon } from './icons';
import { RadialTree, type RItem, type RRing } from './RadialTree';
import { store, useStore } from './store';
import { WavePanel } from './waves';
import { ResearchList, ResearchQueue } from './research';

// ------------------------------------------------------------ Hilfen

export function catHasNew(g: Game, catId: Id): boolean {
  const v = g.state.viewed;
  if (!v[catId] && g.isVisible(catId)) return true;
  return (
    (g.nodesOfCat.get(catId) ?? []).some((n) => g.isVisible(n.id) && !v[n.id]) ||
    (g.researchOfCat.get(catId) ?? []).some((r) => g.isVisible(r.id) && !v[r.id] && !g.isResearched(r.id))
  );
}

export function realmHasNew(g: Game, realmId: Id): boolean {
  if (!g.state.viewed[realmId] && g.isVisible(realmId)) return true;
  return (g.catsOfRealm.get(realmId) ?? []).some((c) => g.isVisible(c.id) && catHasNew(g, c.id));
}

function levelsIn(g: Game, nodes: NodeDef[]): number {
  let s = 0;
  for (const n of nodes) {
    const st = g.state.nodes[n.id];
    if (st) s += (st.tier - 1) * (n.maxLevel ?? g.balance.maxLevel) + st.level;
  }
  return s;
}

/** Nebel: Nur die Zeitalter-Ringe, in denen man schon ist, werden gezeichnet. */
function rings(g: Game, maxRing: number): RRing[] {
  const out: RRing[] = [];
  const last = Math.max(1, Math.min(maxRing, g.state.age));
  for (let n = 1; n <= last; n++) {
    const a = g.content.ages.find((x) => x.n === n);
    out.push({ n, name: a?.name ?? `Epoche ${n}`, state: 'open', showLabel: true });
  }
  // Runde 3: Eine gesperrte nächste Epoche (Epoche 10 bis Phase 13) ist als Ring mit Schloss zu sehen – „kommt später“
  const next = g.content.ages.find((x) => x.n === g.state.age + 1);
  if (next?.locked && maxRing >= next.n) out.push({ n: next.n, name: `${next.name} – kommt später`, state: 'locked', showLabel: true });
  return out;
}

/** Winkel gleichmäßig verteilt, oben frei für die Ring-Beschriftung. */
function spread(i: number, n: number): number {
  return -90 + (360 / n) * (i + 0.5);
}

/**
 * Ringe verzahnen: Jeder Zeitalter-Ring verteilt seine Kategorien gleichmäßig über den Kreis, damit die vielen
 * Kategorien des inneren Rings nicht alle nebeneinander liegen (Beschriftungen überlappen sonst). Reihenfolge je Ring bleibt.
 */
function interleaveRings<T extends { ring: number }>(list: T[]): T[] {
  const byRing = new Map<number, T[]>();
  for (const c of list) byRing.set(c.ring, [...(byRing.get(c.ring) ?? []), c]);
  const keyed = list.map((c) => {
    const group = byRing.get(c.ring)!;
    return { c, pos: (group.indexOf(c) + 0.5) / group.length };
  });
  return keyed.sort((a, b) => a.pos - b.pos || a.c.ring - b.c.ring).map((x) => x.c);
}

// ------------------------------------------------------------ Ebene 1: Dorf

export function VillageView() {
  const s = useStore();
  const g = s.game;
  const realms = g.content.realms;
  const items: RItem[] = [];
  realms.forEach((r, i) => {
    const vis = g.isVisible(r.id);
    const tease = !vis && g.isTeased(r.id);
    if (!vis && !tease) return;
    const cats = g.catsOfRealm.get(r.id) ?? [];
    const lv = levelsIn(g, cats.flatMap((c) => g.nodesOfCat.get(c.id) ?? []));
    items.push({
      id: r.id,
      label: r.name,
      sub: vis ? (lv ? `${lv} Level` : r.desc.split(',')[0]) : undefined,
      color: r.color,
      icon: r.icon,
      ring: r.ring,
      angle: spread(i, realms.length),
      tease,
      badge: vis && realmHasNew(g, r.id),
    });
  });
  const age = g.content.ages.find((a) => a.n === g.state.age);
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  const fit = Math.min(g.content.ages.length, Math.max(2, g.state.age, nextLocked, ...items.map((i) => i.ring)));
  const ai = g.ageInfo();
  return (
    <RadialTree
      ariaLabel="Dorf mit seinen Reichen"
      center={{ label: 'Dorf', sub: age?.name, color: age?.color ?? '#8a7a64', badge: ai.ok }}
      onCenter={() => s.select({ kind: 'village' })}
      items={items}
      rings={rings(g, fit)}
      fitRing={fit}
      onItem={(id) => s.go({ level: 2, realm: id })}
    />
  );
}

// ------------------------------------------------------------ Ebene 2: Reich

export function RealmView({ realm }: { realm: Id }) {
  const s = useStore();
  const g = s.game;
  const r = g.realmById.get(realm)!;
  const cats = g.catsOfRealm.get(realm) ?? [];
  const items: RItem[] = [];
  // Gleichmäßig über die Kategorien der schon erreichten Zeitalter verteilt (Plätze ändern sich nur beim
  // Aufstieg, wenn ohnehin ein neuer Ring erscheint), Abstand nach Zeitalter-Ring.
  const placed = interleaveRings(cats.filter((c) => c.ring <= g.state.age || g.isVisible(c.id)));
  placed.forEach((c, i) => {
    const vis = g.isVisible(c.id);
    const tease = !vis && g.isTeased(c.id);
    if (!vis && !tease) return;
    const nodes = g.nodesOfCat.get(c.id) ?? [];
    const lv = levelsIn(g, nodes);
    const rlist = g.researchOfCat.get(c.id) ?? [];
    const rdone = rlist.filter((x) => g.isResearched(x.id)).length;
    items.push({
      id: c.id,
      label: c.name,
      sub: vis ? (rlist.length ? `${rdone} erforscht` : lv ? `${lv} Level` : 'neu') : undefined,
      color: r.color,
      icon: c.icon,
      ring: c.ring,
      angle: spread(i, Math.max(2, placed.length)),
      tease,
      badge: vis && catHasNew(g, c.id),
    });
  });
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  const fit = Math.min(g.content.ages.length, Math.max(2, g.state.age, nextLocked, ...items.map((i) => i.ring)));
  if (!items.length) {
    return (
      <div class="cat">
        <h2 style={{ color: r.color }}>{r.name}</h2>
        <p class="mute">{r.desc}</p>
        <div class="goal"><Icon name="question" /><span>Hier ist noch nichts gewachsen. Kümmere dich zuerst um die Rohstoffe.</span></div>
      </div>
    );
  }
  return (
    <RadialTree
      ariaLabel={`Reich ${r.name}`}
      center={{ label: r.name, sub: r.desc.split(',')[0], color: r.color }}
      onCenter={() => s.go({ level: 1 })}
      items={items}
      rings={rings(g, fit)}
      fitRing={fit}
      onItem={(id) => s.go({ level: 3, realm, cat: id })}
    />
  );
}

// ------------------------------------------------------------ Ebene 3: Kategorie

function isMachine(n: NodeDef) {
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}

/** Bearbeitungszeit je Stück in Sekunden (nur Verarbeiter), bei aktuellem Level. */
export function workSec(g: Game, n: NodeDef): number | null {
  const m = g.machines[n.id];
  if (!m || !n.effects.some((e) => e.type === 'convert') || m.max.lte(0)) return null;
  return 1 / m.max.toNumber();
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
  const res = outputs(n)[0];
  if (!m || !res) return '';
  return `${fmt(D(m.actual * 60 * outAmount(n, res)))} ${resName(g, res)}/min`;
}

function inputs(n: NodeDef): Id[] {
  const out: Id[] = [];
  for (const e of n.effects) if (e.type === 'convert') out.push(...Object.keys(convertInput(e, store.game.node(n.id).tier)));
  return out;
}

export function Pips({ level, max }: { level: number; max: number }) {
  return (
    <span class="pips" aria-label={`Level ${level} von ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i class={i < level ? 'on' : ''} />
      ))}
    </span>
  );
}

export function statusText(g: Game, id: Id): { cls: string; text: string } {
  const m = g.machines[id];
  const st = g.node(id);
  if (st.level <= 0) return { cls: 'idle', text: 'nicht besetzt' };
  if (!m) return { cls: 'ok', text: 'aktiv' };
  switch (m.limit) {
    case 'paused':
      return { cls: 'paused', text: 'pausiert (0 %)' };
    case 'input': {
      const r = g.resById.get(m.limitRes!);
      const reserve = r?.reserve && g.res(r.id).lte(r.reserve + 0.5) ? ` (${r.reserve} bleiben stehen)` : '';
      return { cls: 'input', text: `wartet auf ${resName(g, m.limitRes!)}${reserve}` };
    }
    case 'output': {
      const r = g.resById.get(m.limitRes!);
      const grp = g.content.storageGroups.find((x) => x.id === r?.storage);
      return { cls: 'output', text: grp ? `${grp.name} voll (${r!.name})` : `Lager voll: ${resName(g, m.limitRes!)}` };
    }
    case 'idle':
      return { cls: 'idle', text: 'bereit' };
    case 'stocked':
      return { cls: 'output', text: 'Vorrat reicht – wartet' };
    default:
      if (m.worn) return { cls: 'input', text: `arbeitet stumpf (${Math.round(g.balance.wearMissing * 100)} %)` };
      // Runde 3: Lager voll, die Ware geht in den Ausgangspuffer – das Gebäude läuft noch, bis der Puffer voll ist
      if (m.buffering) return { cls: 'output', text: `Lager voll – Puffer füllt sich (${resName(g, m.buffering)})` };
      return { cls: 'ok', text: 'arbeitet' };
  }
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
  const fx = st.level > 0 ? n.effects.map((e) => describeEffect(g, e, st.tier, st.level)).filter(Boolean).join(' · ') : n.desc;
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
          <h3>{st.level > 0 ? g.nodeName(n.id) : n.name}</h3>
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
          {!n.ability && status.text}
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

/** Auslastungsregler auf der Karte: Antippen schaltet 100 → 75 → 50 → 25 → 0 → 100 %. */
export function LoadButton({ id }: { id: Id }) {
  const g = store.game;
  const load = g.load(id);
  const steps = g.balance.loadSteps;
  const i = steps.findIndex((x) => Math.abs(x - load) < 1e-6);
  const next = i <= 0 ? steps[steps.length - 1] : steps[i - 1];
  const def = g.nodeById.get(id)!;
  return (
    <button
      class={'loadbtn' + (load <= 0 ? ' off' : load < 1 ? ' part' : '')}
      aria-label={`Auslastung ${def.name}: ${Math.round(load * 100)} %, antippen für ${Math.round(next * 100)} %`}
      onClick={(e) => {
        e.stopPropagation();
        g.setLoad(id, next);
        store.emit();
      }}
    >
      <span class="lb-bar" style={{ '--p': `${load * 100}%` } as any} />
      <b class="num">{Math.round(load * 100)} %</b>
    </button>
  );
}

/** „Benötigt“-Liste: Häkchen = erfüllt, rot = fehlt; Einträge springen zum passenden Knoten. */
export function ReqList({ items }: { items: ReqItem[] }) {
  const g = store.game;
  if (!items.length) return null;
  const row = (it: ReqItem, key: number) => {
    if (it.kind === 'any')
      return (
        <li key={key} class={it.ok ? 'ok' : 'no'}>
          <span class="rq-mark" aria-hidden="true">{it.ok ? '✓' : '✗'}</span>
          <span>{it.need && it.need > 1 ? `mindestens ${it.need} davon:` : 'eins davon:'}</span>
          <ul class="reqs inner">{it.items.map(row)}</ul>
        </li>
      );
    const { text, target } = condText(g, it.cond);
    const prog = !it.ok && it.need !== undefined && it.need > 1 && it.cur !== undefined ? ` (${fmtInt(Math.min(it.cur, it.need))} / ${fmtInt(it.need)})` : '';
    const label = `${text}${prog}`;
    return (
      <li key={key} class={it.ok ? 'ok' : 'no'}>
        <span class="rq-mark" aria-hidden="true">{it.ok ? '✓' : '✗'}</span>
        {target ? (
          <button
            class="rq-link"
            aria-label={`${it.ok ? 'erfüllt' : 'fehlt'}: ${label} – hinspringen`}
            onClick={(e) => {
              e.stopPropagation();
              store.jump(target);
            }}
          >
            {label}
          </button>
        ) : (
          <span aria-label={`${it.ok ? 'erfüllt' : 'fehlt'}: ${label}`}>{label}</span>
        )}
      </li>
    );
  };
  return (
    <div class="reqbox">
      <div class="small mute">Benötigt</div>
      <ul class="reqs">{items.map(row)}</ul>
    </div>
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
        <div class="small mute">{n.hint ?? 'Noch verborgen.'}</div>
        <ReqList items={reqs} />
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
        return b ? <div class="bottleneck" role="status">{b}</div> : null;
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

// ------------------------------------------------------------ Wahlen, Fähigkeiten, Held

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
  const frac = active ? left / def.ability!.duration : cd > 0 ? 1 - cd / def.ability!.cooldown : 1;
  return (
    <button
      class={'abilbtn' + (active ? ' active' : cd > 0 ? ' cooling' : ' ready')}
      disabled={active || cd > 0}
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
      {active ? `aktiv ${Math.ceil(left)} s` : cd > 0 ? `${Math.ceil(cd)} s` : 'Auslösen'}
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
