// Gilden: Bewohner, Arbeitsplätze, Bewohnerkarte und Bewohner-Menü.
import { MissingList } from './help';
import { CostChips } from './sheets/cost';
import { useState } from 'preact/hooks';
import { D, fmt, fmtInt } from '../engine/num';
import {
  assign,
  assignedTo,
  buyResident,
  canRankUp,
  emptyRate,
  hasWorkplace,
  isWounded,
  jobCap,
  jobLevel,
  jobName,
  learnStop,
  levelProgress,
  mainJob,
  nextRank,
  profession,
  promote,
  promotionsFor,
  promotable,
  rankName,
  rankUp,
  rankUpMissing,
  residentBlock,
  residentCap,
  residentPrice,
  storeNodesFor,
  skillOf,
  skillShare,
  slotsOf,
  workInfo,
} from '../engine/residents';
import type { Game } from '../engine/game';
import type { Id, Resident } from '../engine/types';
import { resName } from './describe';
import { Icon } from './icons';
import { store, useStore } from './store';

const pct = (v: number) => `${Math.round(v * 100)} %`;
const times = (v: number) => `×${fmt(D(v))}`;

function SkillBar({ share, label }: { share: number; label?: string }) {
  return (
    <span class="skillbar" role="img" aria-label={label ?? `Fähigkeit ${pct(share)}`}>
      <i style={{ width: `${Math.max(2, Math.min(100, share * 100))}%` }} />
    </span>
  );
}

/** Kurzer Zustand eines Bewohners: Arbeitsplatz, verwundet oder ohne Arbeit. */
function whereText(r: Resident, withMain = true): string {
  const g = store.game;
  const m = mainJob(r);
  const main = m && withMain ? `${jobName(g.content, m, r.female)} · ` : '';
  if (isWounded(g, r)) return `${main}verwundet, noch ${fmtSec(r.woundedUntil! - g.state.time)}`;
  if (r.at === null) return `${main}ohne Arbeit`;
  const def = g.nodeById.get(r.at);
  if (!def) return `${main}ohne Arbeit`;
  // Runde 3, Phase 3: Arbeitet jemand außerhalb seines Hauptberufs, steht beides da (z. B. „Förster · arbeitet als Holzfäller“)
  const there = jobName(g.content, def.job!, r.female);
  return m && m !== def.job ? `${main}hilft als ${there} · ${g.nodeName(r.at)}` : `${there} · ${g.nodeName(r.at)}`;
}

/** Runde 3, Phase 3: Startlinie (Wurzel-Beruf) eines Bewohners – erster Eintrag der Laufbahn. */
function rootOf(r: Resident): Id | undefined {
  return r.career?.[0]?.job;
}

function fmtSec(s: number): string {
  const m = Math.floor(s / 60);
  const sec = Math.max(0, Math.round(s % 60));
  return m > 0 ? `${m} min ${sec} s` : `${sec} s`;
}

/** Zeile in Bewohnerlisten: Name, Ort, Fähigkeit im aktuellen Beruf. Antippen öffnet die Karte. */
export function ResidentRow({ r, job }: { r: Resident; job?: Id }) {
  const g = store.game;
  const j = job ?? (r.at ? g.nodeById.get(r.at)?.job : undefined);
  return (
    <button class="resrow" onClick={() => store.select({ kind: 'resident', id: r.id })} aria-label={`${r.name}: ${whereText(r)}`}>
      <span class={'resico' + (isWounded(g, r) ? ' hurt' : '')} aria-hidden="true">{r.female ? '♀' : '♂'}</span>
      <span class="resname">
        <b>{r.name}</b>
        <small class="mute">{whereText(r)}</small>
      </span>
      {j && (
        <span class="resskill">
          <small class="num">Lv {jobLevel(g, r, j)}{jobLevel(g, r, j) >= 5 ? ' ★' : ''}</small>
          <SkillBar share={skillShare(g, r, j)} label={`Bewohner-Level ${jobLevel(g, r, j)} als ${jobName(g.content, j, r.female)}`} />
        </span>
      )}
    </button>
  );
}

/** Knotenblatt: Arbeitsplätze, Aufschlüsselung „Grundrate × Beruf × Bewohner“ und Einteilen. */
export function WorkersBlock({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  const [choose, setChoose] = useState(false);
  if (!def.job || g.node(id).level <= 0) return null;
  const w = workInfo(g, id);
  const m = g.machines[id];
  const job = def.job;
  // Glieder ohne Herstellung (z. B. Bürgerwehr): nur Plätze und Einteilen, keine Rechnung
  const unit = def.effects.find((e) => e.type === 'produce' || e.type === 'convert');
  const label = unit?.type === 'produce' ? resName(g, unit.res) : 'Gänge';
  const base = m ? m.max.toNumber() * 60 / w.factor : 0;
  const here = assignedTo(g, id);
  const free = w.slots - here.length;
  const u = emptyRate(g, id);
  const prof = g.content.professions.find((p) => p.id === job)!;
  const paused = g.load(id) <= 0;
  return (
    <div class="workers">
      <h4>{unit ? 'Arbeiter' : 'Eingeteilt'} <span class="mute small">{here.length} / {w.slots} · Beruf {prof.name}</span></h4>
      {/* Runde 3, Phase 3 (Bild 16): Arbeitsplatz-Stufe (Gebäude) und Bewohner-Level (Person) klar getrennt */}
      <p class="mute small" style={{ margin: '0 0 4px' }}>
        Lv = Bewohner-Level als {prof.name} (1–5, ab 4 Hauptberuf).{prof.epoch && !prof.root ? ` Ohne Beförderung zum ${prof.name} nur Hilfskraft (Level 1).` : ''}
        {def.team ? ' Teamjob: je Platz Hauptkraft und Gehilfe, einer allein arbeitet nicht.' : ''}
      </p>
      {paused && (
        <p class="hint">
          {here.length
            ? 'Pausiert – die hier Eingeteilten arbeiten und lernen nicht. Abziehen, um sie woanders einzusetzen.'
            : g.state.residents.auto
              ? 'Pausiert – die Bewohner sind frei und arbeiten woanders. Läuft das Glied wieder, setzt die Automatik freie Bewohner ein.'
              : 'Pausiert – hier arbeitet niemand.'}
        </p>
      )}
      {!paused && unit && <p class="calc num">
        {w.working.length === w.slots ? (
          <>Grundrate {fmt(D(base))} {label}/min × Gilde {times(w.jobMult)} × Bewohner-Level {times(w.avgSkill)} = <b>{fmt(D(base * w.factor))}</b></>
        ) : w.working.length === 0 ? (
          <>Grundrate {fmt(D(base))} {label}/min × ohne Bewohner {pct(u)} = <b>{fmt(D(base * w.factor))}</b></>
        ) : (
          <>Grundrate {fmt(D(base))} {label}/min × ({w.working.length} besetzt: Gilde {times(w.jobMult)} × Bewohner-Level {times(w.avgSkill)}, {w.slots - w.working.length} leer: {pct(u)}) = <b>{fmt(D(base * w.factor))}</b></>
        )}
      </p>}
      <div class="stack tight">
        {here.map((r) => (
          <div class="slotrow">
            <ResidentRow r={r} job={job} />
            <button class="btn small" aria-label={`${r.name} abziehen`} onClick={() => (assign(g, r.id, null), s.save(), s.emit())}>Abziehen</button>
          </div>
        ))}
        {Array.from({ length: Math.max(0, free) }, () => (
          <div class="slotrow empty">
            <span class="mute">{paused ? 'Leerer Platz' : <>Leerer Platz – arbeitet mit {pct(u)}</>}</span>
            <button class="btn small color" style={{ '--c': '#5f8a3a' } as any} onClick={() => setChoose(!choose)}>Einteilen</button>
          </div>
        ))}
      </div>
      {choose && free > 0 && <ChooseResident id={id} onDone={() => setChoose(false)} />}
    </div>
  );
}

/** Auswahl für einen leeren Platz: freie Bewohner zuerst, sonst Umsetzen; sortiert nach Fähigkeit im Beruf. */
function ChooseResident({ id, onDone }: { id: Id; onDone: () => void }) {
  const s = useStore();
  const g = s.game;
  const job = g.nodeById.get(id)!.job!;
  const list = g.state.residents.list
    .filter((r) => r.at !== id)
    .sort((a, b) => Number(a.at !== null) - Number(b.at !== null) || jobLevel(g, b, job) - jobLevel(g, a, job) || skillShare(g, b, job) - skillShare(g, a, job));
  if (!list.length) return <p class="hint">Alle Bewohner arbeiten hier. Nimm im Wohnhaus neue auf.</p>;
  return (
    <div class="choose" role="list">
      <p class="mute small">Wen einteilen? Bewohner-Level als {profession(g.content, job)!.name}:</p>
      {list.map((r) => (
        <div class="slotrow" role="listitem">
          <ResidentRow r={r} job={job} />
          <button
            class="btn small color"
            style={{ '--c': '#5f8a3a' } as any}
            aria-label={`${r.name} einteilen`}
            onClick={() => {
              assign(g, r.id, id);
              s.save();
              s.emit();
              onDone();
            }}
          >
            {r.at === null ? 'Einteilen' : 'Umsetzen'}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Kurzanzeige auf der Knotenkarte. */
export function WorkerBadge({ id }: { id: Id }) {
  const g = store.game;
  const slots = slotsOf(g, id);
  if (!slots) return null;
  const n = assignedTo(g, id).filter((r) => !isWounded(g, r)).length;
  const lack = n < slots;
  return (
    <span class={'workbadge' + (lack ? ' lack' : '')} title={lack ? 'Arbeitsplatz leer: weniger Leistung' : 'Alle Plätze besetzt'}>
      <Icon name="hero" /> {n}/{slots}
    </span>
  );
}

/** Kauf-Knopf für einen neuen Bewohner (Wohnhaus-Tafel und Bewohner-Menü). */
function BuyResident() {
  const s = useStore();
  const g = s.game;
  const price = residentPrice(g);
  const cost = price.cost;
  const block = residentBlock(g);
  const cb = g.state.residents.capBuys;
  // Käufe zum Höchstpreis, die schon zählen (nach einem Lagerausbau beginnt es neu)
  const capLeft = cb.n > 0 && !Object.entries(cb.caps).some(([r, c]) => (g.cap(r)?.toNumber() ?? 0) > c) ? cb.n : 0;
  const costTxt = Object.entries(cost).map(([r, v]) => `${fmt(v)} ${resName(g, r)}`).join(', ') || 'gratis';
  return (
    <>
      <button
        class="btn wide color"
        style={{ '--c': '#5f8a3a' } as any}
        disabled={!!block}
        onClick={() => {
          const r = buyResident(g);
          if (r) {
            s.save();
            s.emit();
          }
        }}
      >
        Bewohner aufnehmen <small>({costTxt})</small>
      </button>
      {block?.kind === 'cap' && <p class="hint">Kein Platz mehr – baue das Wohnhaus aus (jedes Level schafft mehr Platz: +5, +6, +7 …).</p>}
      {/* 0.9.10: Höchstpreis – nach 3 Bewohnern zum Höchstpreis ein Lager ausbauen */}
      {block?.kind === 'store' && <StoreHint res={block.res} />}
      {!block && price.capped.length > 0 && (
        <p class="hint">
          Höchstpreis (60 % des Lagers): noch {Math.max(1, g.balance.residents.capBuys - capLeft)} Bewohner, dann muss ein Lager für {price.capped.map((r) => resName(g, r)).join(', ')} wachsen.
        </p>
      )}
      {/* Runde 3, Phase 3.5: was fehlt und woher – antippen springt zur Quelle */}
      {block?.kind === 'res' && <MissingList cost={cost} />}
    </>
  );
}

/** 0.9.10: Welches Lager wachsen muss – antippen springt hin. */
function StoreHint({ res }: { res: string[] }) {
  const g = useStore().game;
  const nodes = [...new Map(res.flatMap((r) => storeNodesFor(g, r)).map((n) => [n.id, n])).values()].slice(0, 3);
  return (
    <div class="missing">
      <p class="hint">
        Drei Bewohner zum Höchstpreis aufgenommen – baue zuerst ein Lager für {res.map((r) => resName(g, r)).join(', ')} aus (ein Level oder eine Forschung, die mehr Platz gibt).
      </p>
      {nodes.map((n) => (
        <button class="missrow" key={n.id} onClick={() => store.jump({ kind: 'node', id: g.stageNow(n.id).id })}>
          {g.nodeName(g.stageNow(n.id).id)} <span aria-hidden="true">›</span>
        </button>
      ))}
    </div>
  );
}

function AutoToggle() {
  const s = useStore();
  const rs = s.game.state.residents;
  return (
    <label class="toggle">
      <input
        type="checkbox"
        checked={rs.auto}
        onChange={(e) => {
          rs.auto = (e.target as HTMLInputElement).checked;
          s.save();
          s.emit();
        }}
      />
      <span>Automatisch einteilen <small class="mute">– freie Bewohner auf leere Plätze; wen du selbst einteilst, bleibt</small></span>
    </label>
  );
}

/**
 * Runde 3, Phase 3: Arbeitsplatz-Zähler – Plätze besetzt / frei und Bewohner ohne Arbeit. Erklärt auch „0/1 · arbeitet“
 * (ein leerer Platz läuft mit 15 %, die Start-Tätigkeiten mit 50 %).
 */
export function jobCounts(g: Game): { slots: number; filled: number; free: number; idle: number; wounded: number } {
  let slots = 0;
  let filled = 0;
  for (const n of g.activeNodes) {
    const k = slotsOf(g, n.id);
    if (!k) continue;
    slots += k;
    filled += Math.min(k, assignedTo(g, n.id).length);
  }
  const list = g.state.residents.list;
  const wounded = list.filter((r) => isWounded(g, r)).length;
  const idle = list.filter((r) => r.at === null && !isWounded(g, r)).length;
  return { slots, filled, free: slots - filled, idle, wounded };
}

function JobCounter() {
  const g = useStore().game;
  const c = jobCounts(g);
  return (
    <p class="small jobcount" aria-label="Arbeitsplätze">
      Arbeitsplätze <b>{c.filled}</b> / {c.slots} besetzt · <b>{c.free}</b> frei · <b>{c.idle}</b> ohne Arbeit
      {c.wounded ? ` · ${c.wounded} verwundet` : ''}
      {c.free > 0 && <span class="mute"> – freie Plätze arbeiten trotzdem, nur langsam ({pct(g.balance.residents.unstaffed)}, Jäger, Sammler und Holzfäller {pct(0.5)}).</span>}
    </p>
  );
}

/** Ebene 3 „Wohnhaus“: Bewohner aufnehmen, Zahlen, alle Bewohner. */
export function HousePanel() {
  const s = useStore();
  const g = s.game;
  const list = g.state.residents.list;
  return (
    <div class="card housepanel">
      <div class="sh">
        <h3>Bewohner {fmtInt(D(list.length))} / {residentCap(g)}</h3>
        <button class="btn small" onClick={() => s.select({ kind: 'residents' })}>Alle Bewohner</button>
      </div>
      <JobCounter />
      <p class="mute small">Jedes Glied hat je Stufe einen Arbeitsplatz. Kein Unterhalt. Bewohner lernen bei der Arbeit (Level 1–5), ab Level 4 haben sie einen Hauptberuf und können befördert werden.</p>
      <BuyResident />
      <AutoToggle />
    </div>
  );
}

/** Ebene 3 einer Berufs-Gilde: Wer arbeitet in diesem Beruf, wer kann es am besten. */
export function JobResidents({ job }: { job: Id }) {
  const g = useStore().game;
  const working = g.state.residents.list.filter((r) => r.at && g.nodeById.get(r.at)?.job === job);
  const others = g.state.residents.list
    .filter((r) => !working.includes(r) && (r.xp[job] ?? 0) > 0)
    .sort((a, b) => jobLevel(g, b, job) - jobLevel(g, a, job) || (b.xp[job] ?? 0) - (a.xp[job] ?? 0))
    .slice(0, 3);
  const prof = profession(g.content, job)!;
  return (
    <div class="card jobres">
      <h3>{prof.name} bei der Arbeit <span class="mute small">{working.length}</span></h3>
      {working.length ? working.map((r) => <ResidentRow r={r} job={job} />) : <p class="mute small">Niemand arbeitet gerade in diesem Beruf.</p>}
      {others.length > 0 && (
        <>
          <p class="mute small" style={{ margin: '8px 0 2px' }}>Kennen den Beruf auch:</p>
          {others.map((r) => <ResidentRow r={r} job={job} />)}
        </>
      )}
    </div>
  );
}

type Filter = 'all' | 'promote' | 'idle' | Id;

/** Bewohner-Menü: alle auf einen Blick, mit Arbeitsplatz-Zähler und Filtern (Linie, Beförderung, ohne Arbeit). */
export function ResidentsSheet({ filter: start }: { filter?: Filter } = {}) {
  const s = useStore();
  const g = s.game;
  const list = g.state.residents.list;
  const [filter, setFilter] = useState<Filter>(start ?? 'all');
  const roots = g.content.professions.filter((p) => p.root);
  // Runde 3, Phase 6.3: auch Milizionäre, die einen Rang aufsteigen können
  const canPromote = (r: Resident) => promotionsFor(g, r).length > 0 || canRankUp(g, r);
  const shown = list.filter((r) =>
    filter === 'all' ? true : filter === 'promote' ? canPromote(r) : filter === 'idle' ? r.at === null : rootOf(r) === filter,
  );
  const chips: Array<[Filter, string, number]> = [
    ['all', 'Alle', list.length],
    ['promote', 'Beförderung möglich', list.filter(canPromote).length],
    ['idle', 'Ohne Arbeit', list.filter((r) => r.at === null).length],
    ...roots.map((p): [Filter, string, number] => [p.id, `Linie ${p.name}`, list.filter((r) => rootOf(r) === p.id).length]),
  ];
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#5f8a3a' }}>Gilden</span>
          <h3 style={{ marginTop: 4 }}>Bewohner {list.length} / {residentCap(g)}</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      {/* Runde 3, Phase 6.2: Handlung oben – aufnehmen vor der Liste */}
      <BuyResident />
      <JobCounter />
      <div class="filterchips" role="group" aria-label="Filter">
        {chips.filter(([id, , n]) => id === 'all' || n > 0).map(([id, label, n]) => (
          <button class={'chip fchip' + (filter === id ? ' on' : '')} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {label} <small class="num">{n}</small>
          </button>
        ))}
      </div>
      <p class="mute small" style={{ margin: '4px 0 0' }}>Herkunft aller Bewohner: Wurzel (Einstieg als Jäger, Sammler oder Holzfäller). „Linie“ = Startberuf, in dem jemand zuerst Level 4 erreicht hat.</p>
      <div class="stack tight" style={{ marginTop: 8 }}>
        {shown.map((r) => <ResidentRow r={r} />)}
        {!shown.length && <p class="mute small">Niemand passt zu diesem Filter.</p>}
      </div>
      <AutoToggle />
    </>
  );
}

/** Runde 3, Phase 6.3: was ein Bewohner an seinem Platz gerade lernt (oder warum nicht). */
const LEARN_STOP: Record<string, string> = {
  none: 'lernt gerade',
  cap: 'lernt hier nicht weiter (Grenze)',
  max: 'ausgelernt',
  locked: 'lernt nichts mehr (fertiger Bauarbeiter)',
  wounded: 'verwundet – lernt nicht',
  idle: 'Gebäude steht – lernt nicht',
  build: 'lernt nur beim Bauen',
};

const ORIGIN: Record<string, string> = { root: 'Wurzel', seedling: 'Setzling', graft: 'Pfropfreis' };

/** Eine Berufszeile auf der Bewohnerkarte: Level als Zahl, Balken zum nächsten Level, Grenze und Meister. */
function JobLine({ r, job }: { r: Resident; job: Id }) {
  const g = store.game;
  const p = profession(g.content, job)!;
  const lvl = jobLevel(g, r, job);
  const cap = jobCap(g, r, job);
  const cur = r.at && g.nodeById.get(r.at)?.job === job;
  const main = mainJob(r) === job;
  const master = lvl >= 5;
  const note = master
    ? 'Meister'
    : lvl >= cap
      ? cap === g.balance.residents.outsideCap
        ? 'Hilfskraft – erst nach einer Beförderung mehr'
        : `Grenze Level ${cap} (Hauptberuf ist ${jobName(g.content, mainJob(r)!, r.female)})`
      : `${Math.round(levelProgress(g, r, job) * 100)} % bis Level ${lvl + 1}`;
  return (
    <div class={'skillrow' + (cur ? ' cur' : '') + (master ? ' master' : '')}>
      <b>{r.female ? p.female : p.name}{main ? ' · Hauptberuf' : ''}</b>
      <span class="num lvl">Level {lvl}{master ? ' ★' : ''}</span>
      <SkillBar share={lvl >= cap ? 1 : levelProgress(g, r, job)} label={`${p.name}: Level ${lvl}, ${note}`} />
      <small class="mute">{note} · Leistung {times(skillOf(g, r, job))}{cur ? ` · ${LEARN_STOP[learnStop(g, r) ?? 'none']}` : ''}</small>
    </div>
  );
}

/** Bewohnerkarte: Herkunft, Laufbahn, Beförderung, Arbeitsplatz und Berufe (Bild 7: nur Beherrschtes sofort). */
export function ResidentSheet({ id }: { id: number }) {
  const s = useStore();
  const g = s.game;
  const r = g.state.residents.list.find((x) => x.id === id);
  const [pickOpen, setPickOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  if (!r) return null;
  const places = g.activeNodes.filter((n) => slotsOf(g, n.id) > 0);
  const career = r.career ?? [];
  const opts = promotionsFor(g, r);
  // Beherrscht: Laufbahn und alles ab Level 2; bekannt: Berufe mit Tätigkeit, die er noch nicht kann (aufklappbar)
  const withWork = g.content.professions.filter((p) => g.isVisible('gj_' + p.id));
  const mastered = withWork.filter((p) => career.some((c) => c.job === p.id) || jobLevel(g, r, p.id) >= 2 || (r.at && g.nodeById.get(r.at)?.job === p.id));
  const known = withWork.filter((p) => !mastered.includes(p));
  // Nächste Schritte im Baum (ohne spätere Epochen zu verraten): Nachfolger der Laufbahn-Berufe
  const next = career.flatMap((c) =>
    g.content.professions.filter((p) => p.from?.includes(c.job) && !career.some((x) => x.job === p.id) && (p.epoch ?? 99) <= g.state.age + 1),
  );
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#5f8a3a' }}>Bewohner{r.female ? 'in' : ''}</span>
          <h3 style={{ marginTop: 4 }}>{r.name} <span class="mute small">{r.female ? 'Frau' : 'Mann'}</span></h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      {/* Runde 3, Phase 6.2: Befördern oben, direkt unter dem Namen */}
      {opts.length > 0 && (
        <div class="promo card">
          <b>Kann befördert werden</b>
          {opts.map((o) => (
            <button
              class="btn wide color"
              style={{ '--c': '#5f8a3a', marginTop: 4 } as any}
              onClick={() => {
                if (promote(g, r.id, o.job)) {
                  navigator.vibrate?.(30);
                  s.save();
                  // Runde 3, Phase 6.2: gleich weiter zum nächsten Kandidaten (in Listenreihenfolge nach diesem)
                  const cands = promotable(g);
                  const nxt = cands.find((c) => c.id > r.id) ?? cands[0];
                  if (nxt) s.select({ kind: 'resident', id: nxt.id });
                  else s.emit();
                }
              }}
            >
              Befördern zu {jobName(g.content, o.job, r.female)} <small>(aus {jobName(g.content, o.from, r.female)} Level {jobLevel(g, r, o.from)})</small>
            </button>
          ))}
          <p class="mute small" style={{ margin: '6px 0 0' }}>
            Der neue Beruf wird Hauptberuf (Level 1). Jede Verzweigung ist eine Wahl: aus einem Beruf nur einmal.
          </p>
        </div>
      )}
      {canRankUp(g, r) && (() => {
        // Runde 3, Phase 6.3: Miliz-Rang
        const k = nextRank(g, r)!;
        const missing = rankUpMissing(g, r);
        return (
          <div class="promo card">
            <b>Miliz: kann {rankName(g, k.rank, r.female)} werden</b>
            <span class="mute small"> · {r.battles ?? 0} Wellen mitgekämpft, +{Math.round(k.bonus * 100)} % Angriff und Leben</span>
            {k.cost && <CostChips cost={Object.fromEntries(Object.entries(k.cost).map(([res, v]) => [res, D(v)]))} />}
            <button
              class="btn wide color"
              style={{ '--c': '#5f8a3a', marginTop: 4 } as any}
              disabled={missing.length > 0}
              onClick={() => {
                if (rankUp(g, r.id)) {
                  navigator.vibrate?.(30);
                  const cands = promotable(g);
                  const nxt = cands.find((c) => c.id > r.id) ?? cands[0];
                  if (nxt) s.select({ kind: 'resident', id: nxt.id });
                  else s.emit();
                }
              }}
            >
              Befördern zu {rankName(g, k.rank, r.female)}
            </button>
          </div>
        );
      })()}
      {(() => {
        const others = promotable(g).filter((x) => x.id !== r.id);
        if (!others.length) return null;
        const nxt = others.find((x) => x.id > r.id) ?? others[0];
        return (
          <p class="small promo-next">
            {others.length === 1 ? 'Noch 1 Bewohner kann' : `Noch ${others.length} Bewohner können`} befördert werden.{' '}
            <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.select({ kind: 'resident', id: nxt.id })}>Weiter mit {nxt.name} ›</button>
          </p>
        );
      })()}
      <dl class="kv">
        <dt>Herkunft</dt>
        <dd>{ORIGIN[r.origin ?? 'root']}{rootOf(r) ? ` · Linie ${jobName(g.content, rootOf(r)!, r.female)}` : ''}</dd>
        <dt>Hauptberuf</dt>
        <dd>{mainJob(r) ? `${jobName(g.content, mainJob(r)!, r.female)} (Level ${jobLevel(g, r, mainJob(r)!)})` : `noch keiner – wer zuerst Level ${g.balance.residents.mainLevel} erreicht`}</dd>
        {career.length > 1 && (
          <>
            <dt>Laufbahn</dt>
            <dd>{career.map((c) => jobName(g.content, c.job, r.female)).join(' → ')}</dd>
          </>
        )}
        <dt>Arbeit</dt>
        <dd>{whereText(r, false)}</dd>
      </dl>
      {!opts.length && next.length > 0 && (
        <p class="mute small">
          Nächste Schritte:{' '}
          {next.map((p, i) => (
            <>
              {i > 0 && ', '}
              {g.isVisible('gj_' + p.id) || hasWorkplace(g, p.id) ? (r.female ? p.female : p.name) : '???'}
            </>
          ))}{' '}
          – ab Level {g.balance.residents.mainLevel} im Vorberuf{next.some((p) => !hasWorkplace(g, p.id)) ? ' und sobald es dafür eine Tätigkeit gibt' : ''}.
        </p>
      )}
      {r.fixed && <p class="mute small">Selbst eingeteilt – die Automatik versetzt {r.female ? 'sie' : 'ihn'} nicht.</p>}
      <button class="btn wide" onClick={() => setPickOpen(!pickOpen)}>Arbeitsplatz wechseln</button>
      {pickOpen && (
        <div class="choose" role="list">
          {places.map((n) => {
            const full = assignedTo(g, n.id).length >= slotsOf(g, n.id) && r.at !== n.id;
            return (
              <button
                class={'placerow' + (r.at === n.id ? ' cur' : '')}
                role="listitem"
                disabled={full}
                onClick={() => {
                  assign(g, r.id, n.id);
                  setPickOpen(false);
                  s.save();
                  s.emit();
                }}
              >
                <span>
                  <b>{g.nodeName(n.id)}</b>
                  <small class="mute">{jobName(g.content, n.job!, r.female)} · {assignedTo(g, n.id).length}/{slotsOf(g, n.id)} besetzt</small>
                </span>
                <span class="num">Lv {jobLevel(g, r, n.job!)}</span>
              </button>
            );
          })}
          {r.at !== null && (
            <button class="placerow" role="listitem" onClick={() => (assign(g, r.id, null), setPickOpen(false), s.save(), s.emit())}>
              <span><b>Ohne Arbeit</b><small class="mute">frei für die Automatik</small></span>
            </button>
          )}
        </div>
      )}
      <h4 style={{ margin: '14px 0 4px' }}>Berufe</h4>
      <p class="mute small" style={{ marginTop: 0 }}>
        Bewohner-Level 1–5 je Tätigkeit (nicht die Stufe des Gebäudes). Ab Level {g.balance.residents.mainLevel} Hauptberuf, andere Tätigkeiten dann nur bis Level {g.balance.residents.sideCap}.
      </p>
      <div class="skills">
        {mastered.map((p) => <JobLine r={r} job={p.id} />)}
        {!mastered.length && <p class="mute small">Noch kein Beruf gelernt.</p>}
      </div>
      {known.length > 0 && (
        <>
          <button class="btn ghost wide" style={{ marginTop: 8 }} aria-expanded={moreOpen} onClick={() => setMoreOpen(!moreOpen)}>
            {moreOpen ? 'Weitere Berufe ausblenden' : `Weitere bekannte Berufe (${known.length})`}
          </button>
          {moreOpen && <div class="skills" style={{ marginTop: 6 }}>{known.map((p) => <JobLine r={r} job={p.id} />)}</div>}
        </>
      )}
    </>
  );
}
