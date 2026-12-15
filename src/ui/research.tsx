import { MissingToggle } from './help';
import type { Game } from '../engine/game';
import { D, fmt, fmtTime } from '../engine/num';
import type { Id, ResearchDef } from '../engine/types';
import { describeEffect } from './describe';
import { Icon } from './icons';
import { store, useStore } from './store';

/** Warteschlange der Forschung mit Fortschritt der laufenden. */
export function ResearchQueue() {
  const s = useStore();
  const g = s.game;
  const rs = g.state.research;
  const speed = g.researchSpeed();
  if (!rs.queue.length)
    return (
      <div class="card rqueue">
        <b>Forschung</b>
        <p class="mute small">Nichts in Arbeit. Wähle unten eine Forschung – Wissen wird sofort bezahlt, dann läuft die Zeit. Eine forscht, eine wartet; jede Forschung lässt sich weiter leveln.</p>
      </div>
    );
  return (
    <div class="card rqueue">
      <div class="wp-head">
        <b>Forschung</b>
        <span class="mute small">{i18nQueue(rs.queue.length, g.balance.researchQueue)} · Tempo {Math.round(speed * 100)} %</span>
      </div>
      {rs.queue.map((id, i) => {
        const r = g.researchById.get(id)!;
        const total = g.researchTime(id);
        const done = i === 0 ? rs.progress : 0;
        const left = (total - done) / speed;
        return (
          <div class="rq-row" key={id}>
            <span class="rq-name">{i === 0 ? '▶ ' : `${i + 1}. `}{r.name}{g.researchLevel(id) > 0 ? ` ${g.researchLevel(id) + 1}` : ''}{g.researchLevel(id) === 0 && rs.eureka[id] !== undefined && <span class="eureka"> Heureka</span>}</span>
            <div class="wbar research"><i style={{ width: `${(done / total) * 100}%` }} /></div>
            <span class="num small">{fmtTime(left)}</span>
            <button class="xbtn" aria-label={`${r.name} abbrechen (Wissen zurück)`} onClick={() => { g.cancelResearch(id); s.emit(); }}>×</button>
          </div>
        );
      })}
    </div>
  );
}

/** Runde 3, Phase 4: 1 aktiv + 1 wartend. */
function i18nQueue(n: number, cap: number): string {
  return n >= cap ? 'aktiv + wartend' : n === 1 ? 'aktiv, Platz frei' : `${n} / ${cap}`;
}

/** 'done' = Höchstlevel erreicht; 'more' = erforscht, weiteres Level möglich (Runde 3, Phase 4). */
function researchState(g: Game, r: ResearchDef): 'done' | 'more' | 'queued' | 'open' | 'tease' {
  if (g.state.research.queue.includes(r.id)) return 'queued';
  const lv = g.researchLevel(r.id);
  if (lv >= g.researchMaxLevel(r.id)) return 'done';
  if (lv > 0) return 'more';
  return g.isVisible(r.id) ? 'open' : 'tease';
}

export function ResearchCard({ id, color }: { id: Id; color: string }) {
  const g = store.game;
  const r = g.researchById.get(id)!;
  const state = researchState(g, r);
  const info = g.researchInfo(id);
  const eureka = g.state.research.eureka[id] !== undefined;
  const lv = g.researchLevel(id);
  const max = g.researchMaxLevel(id);
  const fxAt = (L: number) => g.researchEffects(id, L).map((e) => describeEffect(g, e, 1, 1)).filter(Boolean).join(' · ');
  const fx = fxAt(Math.max(1, lv));
  const time = fmtTime(g.researchTime(id) / g.researchSpeed());
  // Runde 3, Phase 10: ab der Renaissance kostet jedes Level auch Bücher
  const price = (info.books > 0 ? `${fmt(info.cost)} Wissen + ${fmt(info.books)} Bücher` : `${fmt(info.cost)} Wissen`);
  if (state === 'tease') {
    const reqs = (r.requires ?? []).filter((q) => !g.isResearched(q)).map((q) => g.researchById.get(q)!.name);
    const ageName = r.ring > g.state.age ? g.content.ages.find((a) => a.n === r.ring)?.name : undefined;
    return (
      <div class="card ncard tease rcard">
        <div class="disc">?</div>
        <div>
          <h3>{r.name}</h3>
          <div class="fx mute">
            Braucht {[...reqs, ...(ageName ? [ageName] : [])].join(' und ')}.
          </div>
        </div>
      </div>
    );
  }
  const btn =
    state === 'done' ? 'Erforscht' : state === 'queued' ? 'In Arbeit' : info.why === 'full' ? 'Schlange voll' : state === 'more' ? `Level ${lv + 1}` : 'Erforschen';
  const known = state === 'done' || state === 'more' || (state === 'queued' && lv > 0);
  return (
    <div class={`card ncard rcard${known ? ' hired' : ''}${info.ok ? ' can' : ''}`} style={{ '--c': color } as any}>
      <div class="disc"><Icon name={r.icon ?? 'book'} /></div>
      <div>
        <div class="title"><h3>{r.name}</h3>{lv > 0 && <span class="lvl num">L{lv}/{max}</span>}</div>
        <div class="fx">{known ? fx : r.desc}</div>
        {state === 'more' && <div class="small mute">Level {lv + 1}: {fxAt(lv + 1)}</div>}
        {state === 'open' && (info.why === 'res' || info.why === 'books') && (
          <MissingToggle cost={{ knowledge: D(info.cost), ...(info.books > 0 ? { books: D(info.books) } : {}) }} />
        )}
        {lv === 0 && state !== 'done' && r.eureka && (
          <div class={'small ' + (eureka ? 'ok' : 'mute')}>
            {eureka ? '✓ Heureka: ' : 'Heureka: '}{r.eureka.text}{eureka ? ' – halbe Zeit' : ' → halbe Zeit'}
          </div>
        )}
      </div>
      <div class="buy">
        {state !== 'done' && (
          <button
            class="lvlbtn"
            disabled={!info.ok}
            aria-label={`${btn}: ${price}, ${time}`}
            onClick={() => { g.queueResearch(id); store.emit(); }}
          >
            {btn}
            <small>{state === 'queued' ? time : `${price} · ${time}`}</small>
          </button>
        )}
        {state === 'done' && <span class="ok small">✓</span>}
      </div>
    </div>
  );
}

/** Forschungen einer Kategorie: offene zuerst, dann angedeutete, erledigte am Ende. */
export function ResearchList({ cat, color }: { cat: Id; color: string }) {
  const g = store.game;
  const list = (g.researchOfCat.get(cat) ?? []).filter((r) => g.isVisible(r.id) || g.isTeased(r.id) || g.isResearched(r.id));
  const order = { queued: 0, open: 1, more: 2, tease: 3, done: 4 };
  list.sort((a, b) => order[researchState(g, a)] - order[researchState(g, b)]);
  return <div class="stack">{list.map((r) => <ResearchCard key={r.id} id={r.id} color={color} />)}</div>;
}
