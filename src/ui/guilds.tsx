// Gilden: Bewohner, Arbeitsplätze, Bewohnerkarte und Bewohner-Menü.
import { useState } from 'preact/hooks';
import { D, fmt, fmtInt } from '../engine/num';
import {
  assign,
  assignedTo,
  buyResident,
  isWounded,
  jobName,
  residentBlock,
  residentCap,
  residentCost,
  skillOf,
  skillShare,
  slotsOf,
  workInfo,
} from '../engine/residents';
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
function whereText(r: Resident): string {
  const g = store.game;
  if (isWounded(g, r)) return `verwundet, noch ${fmtSec(r.woundedUntil! - g.state.time)}`;
  if (r.at === null) return 'ohne Arbeit';
  const def = g.nodeById.get(r.at);
  return def ? `${jobName(g.content, def.job!, r.female)} · ${g.nodeName(r.at)}` : 'ohne Arbeit';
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
          <small class="num">{times(skillOf(g, r, j))}</small>
          <SkillBar share={skillShare(g, r, j)} />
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
  const u = g.balance.residents.unstaffed;
  const prof = g.content.professions.find((p) => p.id === job)!;
  const paused = g.load(id) <= 0;
  return (
    <div class="workers">
      <h4>{unit ? 'Arbeiter' : 'Eingeteilt'} <span class="mute small">{here.length} / {w.slots} · Beruf {prof.name}</span></h4>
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
          <>Grundrate {fmt(D(base))} {label}/min × Beruf {times(w.jobMult)} × Bewohner {times(w.avgSkill)} = <b>{fmt(D(base * w.factor))}</b></>
        ) : w.working.length === 0 ? (
          <>Grundrate {fmt(D(base))} {label}/min × ohne Bewohner {pct(u)} = <b>{fmt(D(base * w.factor))}</b></>
        ) : (
          <>Grundrate {fmt(D(base))} {label}/min × ({w.working.length} besetzt: Beruf {times(w.jobMult)} × Bewohner {times(w.avgSkill)}, {w.slots - w.working.length} leer: {pct(u)}) = <b>{fmt(D(base * w.factor))}</b></>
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
    .sort((a, b) => Number(a.at !== null) - Number(b.at !== null) || skillOf(g, b, job) - skillOf(g, a, job));
  if (!list.length) return <p class="hint">Alle Bewohner arbeiten hier. Nimm im Wohnhaus neue auf.</p>;
  return (
    <div class="choose" role="list">
      <p class="mute small">Wen einteilen? Fähigkeit als {g.content.professions.find((p) => p.id === job)!.name}:</p>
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
  const cost = residentCost(g);
  const block = residentBlock(g);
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
      {block?.kind === 'cap' && <p class="hint">Kein Platz mehr – baue das Wohnhaus aus (jedes Level +5).</p>}
      {block?.kind === 'res' && <p class="mute small">Es fehlt: {block.missing.map((r) => resName(g, r)).join(', ')}.</p>}
    </>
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

/** Ebene 3 „Wohnhaus“: Bewohner aufnehmen, Zahlen, alle Bewohner. */
export function HousePanel() {
  const s = useStore();
  const g = s.game;
  const list = g.state.residents.list;
  const open = g.content.nodes.reduce((sum, n) => sum + Math.max(0, slotsOf(g, n.id) - assignedTo(g, n.id).length), 0);
  return (
    <div class="card housepanel">
      <div class="sh">
        <h3>Bewohner {fmtInt(D(list.length))} / {residentCap(g)}</h3>
        <button class="btn small" onClick={() => s.select({ kind: 'residents' })}>Alle Bewohner</button>
      </div>
      <p class="mute small">
        Jedes Kettenglied hat je Stufe einen Arbeitsplatz. Ein leerer Platz leistet nur {pct(g.balance.residents.unstaffed)}.
        {open > 0 ? ` Gerade sind ${open} Plätze leer.` : ' Alle Plätze sind besetzt.'} Kein Unterhalt.
      </p>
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
    .sort((a, b) => (b.xp[job] ?? 0) - (a.xp[job] ?? 0))
    .slice(0, 3);
  const prof = g.content.professions.find((p) => p.id === job)!;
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

/** Bewohner-Menü: alle auf einen Blick. */
export function ResidentsSheet() {
  const s = useStore();
  const g = s.game;
  const list = g.state.residents.list;
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#5f8a3a' }}>Gilden</span>
          <h3 style={{ marginTop: 4 }}>Bewohner {list.length} / {residentCap(g)}</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <div class="stack tight" style={{ marginTop: 8 }}>
        {list.map((r) => <ResidentRow r={r} />)}
      </div>
      <BuyResident />
      <AutoToggle />
    </>
  );
}

/** Bewohnerkarte: Arbeitsplatz wechseln, Fähigkeit je Beruf (unbekannte Berufe als „???“ mit Hinweis). */
export function ResidentSheet({ id }: { id: number }) {
  const s = useStore();
  const g = s.game;
  const r = g.state.residents.list.find((x) => x.id === id);
  const [pickOpen, setPickOpen] = useState(false);
  if (!r) return null;
  const places = g.content.nodes.filter((n) => slotsOf(g, n.id) > 0);
  const jobs = g.content.professions.filter((p) => g.catById.has('gj_' + p.id));
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: '#5f8a3a' }}>Bewohner{r.female ? 'in' : ''}</span>
          <h3 style={{ marginTop: 4 }}>{r.name} <span class="mute small">{r.female ? 'Frau' : 'Mann'}</span></h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <dl class="kv">
        <dt>Arbeit</dt>
        <dd>{whereText(r)}</dd>
      </dl>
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
                <span class="num">{times(skillOf(g, r, n.job!))}</span>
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
      <h4 style={{ margin: '14px 0 4px' }}>Fähigkeiten</h4>
      <p class="mute small" style={{ marginTop: 0 }}>Gelernt wird nur im ausgeübten Beruf – erst schnell, dann langsamer.</p>
      <div class="skills">
        {jobs.map((p) => {
          const known = g.isVisible('gj_' + p.id);
          if (!known) {
            // Runde 3, Phase 2.5: Berufe späterer Epochen nicht verraten – nur den nächsten Schritt (Bild 7)
            if (!g.withinReach('gj_' + p.id)) return null;
            const hint = g.catById.get('gj_' + p.id)?.hint;
            return (
              <div class="skillrow fog">
                <b>???</b>
                <small class="mute">{hint}</small>
              </div>
            );
          }
          const cur = r.at && g.nodeById.get(r.at)?.job === p.id;
          return (
            <div class={'skillrow' + (cur ? ' cur' : '')}>
              <b>{r.female ? p.female : p.name}</b>
              <span class="num">{times(skillOf(g, r, p.id))}</span>
              <SkillBar share={skillShare(g, r, p.id)} label={`${p.name}: ${pct(skillShare(g, r, p.id))}`} />
              <small class="mute">{fmt(D(r.xp[p.id] ?? 0))} min Erfahrung{cur ? ' · lernt gerade' : ''}</small>
            </div>
          );
        })}
      </div>
    </>
  );
}
