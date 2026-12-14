// Runde 3, Phase 3.6: Bauschlange (Zeile oben und Blatt), Bauarbeiter im Rathaus-Blatt, Bau-Anzeige im Knoten-Blatt.
import { fmtTime } from '../engine/num';
import type { Id } from '../engine/types';
import { jobLevel, jobName } from '../engine/residents';
import { Icon } from './icons';
import { useStore } from './store';

function Bar({ value, waiting }: { value: number; waiting?: boolean }) {
  const p = Math.max(0, Math.min(1, value));
  return (
    <div class={'wbar build' + (waiting ? ' waiting' : '')} role="progressbar" aria-valuenow={Math.round(p * 100)} aria-valuemin={0} aria-valuemax={100}>
      <i style={{ width: `${p * 100}%` }} />
    </div>
  );
}

/** Bauplatz-Text: „Bauarbeiterin Ida (Lv 2, ×1,15)“ oder „das Dorf selbst (×0,5)“. */
function slotText(g: ReturnType<typeof useStore>['game'], i: number): string {
  const r = g.builders()[i];
  const speed = g.slotSpeed(i).toLocaleString('de-DE', { maximumFractionDigits: 2 });
  if (!r) return `das Dorf selbst · Tempo ×${speed}`;
  const job = g.nodeById.get(r.at!)?.job ?? '';
  return `${r.name}, ${jobName(g.content, job, r.female)} Lv ${jobLevel(g, r, job)} · Tempo ×${speed}`;
}

/** Zeile oben, solange gebaut wird: erster Auftrag mit Balken und Restzeit, dazu die Zahl der weiteren. */
export function BuildBar() {
  const s = useStore();
  const g = s.game;
  const q = g.state.build.queue;
  if (!q.length) return null;
  const o = q[0];
  const more = q.length - 1;
  return (
    <button class="goalbar buildline" onClick={() => s.select({ kind: 'build' })} aria-label={`Bauschlange öffnen: ${q.length} Aufträge`}>
      <Icon name="hammer" />
      <span class="bl-name">{g.nodeName(o.id)} {o.repair ? 'Reparatur' : `L${o.level}`}</span>
      <Bar value={o.done / o.total} />
      <span class="gp">{fmtTime(g.buildLeft(o.id))}{more > 0 ? ` · +${more}` : ''}</span>
    </button>
  );
}

/** Ein Auftrag in der Liste: Name, Balken, Restzeit, Bauplatz, Abbrechen. */
function OrderRow({ id, idx }: { id: Id; idx: number }) {
  const s = useStore();
  const g = s.game;
  const o = g.buildOrder(id);
  if (!o) return null;
  const running = idx < g.buildSlots();
  return (
    <li class="border-row">
      <div class="row">
        <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.jump({ kind: 'node', id })}>
          {g.nodeName(id)} {o.repair ? '– Reparatur' : `→ Level ${o.level}`}
        </button>
        <span class="mute small" style={{ marginLeft: 'auto' }}>{running ? 'noch ' : 'wartet · ca. '}{fmtTime(g.buildLeft(id))}</span>
      </div>
      <Bar value={o.done / o.total} waiting={!running} />
      <div class="row small mute">
        <span>{running ? `Bauplatz ${idx + 1}: ${slotText(g, idx)}` : `Platz ${idx + 1} in der Schlange`}</span>
        <button class="btn small" style={{ marginLeft: 'auto' }} onClick={() => (g.cancelBuild(id), s.save(), s.emit())}>Abbrechen</button>
      </div>
    </li>
  );
}

/** Blatt „Bauschlange“: alle Aufträge, Bauplätze, Hinweis aufs Rathaus. */
export function BuildSheet() {
  const s = useStore();
  const g = s.game;
  const q = g.state.build.queue;
  return (
    <>
      <div class="sh">
        <h3>Bauschlange</h3>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      {q.length ? (
        <ul class="plain">
          {q.map((o, i) => (
            <OrderRow key={o.id} id={o.id} idx={i} />
          ))}
        </ul>
      ) : (
        <p class="mute">Gerade wird nichts gebaut.</p>
      )}
      {/* Runde 3, Phase 6.2: Aufträge oben, Erklärung darunter */}
      <p class="mute small">
        {g.buildSlots()} {g.buildSlots() === 1 ? 'Bauplatz' : 'Bauplätze'} · höchstens {g.queueCap()} Aufträge. Bezahlt wird beim Auftrag, das Level
        kommt, wenn der Bau fertig ist. Abbrechen gibt alles zurück.
      </p>
      <BuildersBlock />
    </>
  );
}

/**
 * Bauarbeiter (im Rathaus-Blatt und in der Bauschlange): Plätze je Epoche, wer baut, Tempo; ohne Rathaus oder ohne
 * Bauarbeiter baut das Dorf selbst auf einem Platz mit halbem Tempo.
 */
export function BuildersBlock() {
  const s = useStore();
  const g = s.game;
  const hall = g.content.nodes.find((n) => n.builders && g.isActive(n.id));
  const crew = g.builders();
  const b = g.balance.build;
  const next = b.slots.findIndex((n, i) => i + 1 > g.state.age && n > b.slots[Math.min(g.state.age, b.slots.length) - 1]);
  return (
    <div class="builders">
      <h4>Bauarbeiter</h4>
      {!hall ? (
        <p class="mute small">Noch kein Rathaus: Das Dorf baut selbst auf einem Bauplatz mit halbem Tempo. Im Rathaus lassen sich Bauarbeiter einteilen.</p>
      ) : (
        <>
          <p class="mute small">
            Jeder Bauarbeiter ist ein Bauplatz und baut nach seinem Level schneller (Lv 1 ×{b.levelSpeed[0]} … Lv 5 ×{b.levelSpeed[b.levelSpeed.length - 1].toLocaleString('de-DE')}). Er lernt nur beim
            Bauen. Wer Level 5 erreicht, lernt nichts anderes mehr. Ohne Bauarbeiter baut das Dorf selbst mit ×{b.noBuilder.toLocaleString('de-DE')}.
          </p>
          <ul class="plain">
            {crew.length ? (
              crew.map((r, i) => (
                <li key={r.id} class="row">
                  <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.select({ kind: 'resident', id: r.id })}>{r.name}</button>
                  <span class="mute small" style={{ marginLeft: 'auto' }}>{slotText(g, i).split(', ')[1]}</span>
                </li>
              ))
            ) : (
              <li class="mute small">Noch niemand eingeteilt – unten unter „Arbeiter“ einen Bewohner wählen.</li>
            )}
          </ul>
          {next >= 0 && <p class="mute small">Mehr Bauplätze ab {g.content.ages.find((a) => a.n === next + 1)?.name ?? `Epoche ${next + 1}`} ({b.slots[next]}).</p>}
        </>
      )}
    </div>
  );
}

/** Im Knoten-Blatt: läuft ein Bau, Balken und Restzeit mit Abbrechen; sonst die Bauzeit des nächsten Levels. */
export function NodeBuild({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const o = g.buildOrder(id);
  if (o) {
    const idx = g.state.build.queue.indexOf(o);
    const running = idx < g.buildSlots();
    return (
      <div class="nodebuild">
        <div class="row">
          <Icon name="hammer" />
          <b>{o.repair ? (running ? 'Wird repariert' : 'Reparatur wartet in der Bauschlange') : running ? `Wird gebaut: Level ${o.level}` : `Wartet in der Bauschlange: Level ${o.level}`}</b>
          <span class="mute small" style={{ marginLeft: 'auto' }}>{running ? 'noch ' : 'ca. '}{fmtTime(g.buildLeft(id))}</span>
        </div>
        <Bar value={o.done / o.total} waiting={!running} />
        <div class="row">
          <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.select({ kind: 'build' })}>Bauschlange ›</button>
          <button class="btn small" style={{ marginLeft: 'auto' }} onClick={() => (g.cancelBuild(id), s.save(), s.emit())}>Abbrechen</button>
        </div>
      </div>
    );
  }
  return null;
}

/** Bauzeit des nächsten Levels als kurzer Text („Bauzeit 1:30 · Bauplatz frei“), oder null ohne Bauzeit. */
export function buildTimeText(g: ReturnType<typeof useStore>['game'], id: Id, level: number): string | null {
  const sec = g.buildTime(id, level);
  if (!sec) return null;
  const speed = g.slotSpeed(Math.min(g.state.build.queue.length, g.buildSlots() - 1));
  return `Bauzeit ${fmtTime(sec / speed)}`;
}
