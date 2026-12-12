// Rohstoff-Blatt mit Nahrungssorten und Ess-Reihenfolge.
import { D, fmt, fmtInt, fmtTime } from '../../engine/num';
import type { Id } from '../../engine/types';
import { Icon } from '../icons';
import { useStore } from '../store';
import { HelpBox, HelpButton, SourceList, WhereLine, useHelp } from '../help';

/** Rohstoff-Blatt: Bestand, Herstellung, Verbrauch und „Wird gebraucht für“. */
/** Runde 3, Phase 2: Sorten eines Vorrats (Nahrung) mit Nährwert und der Reihenfolge beim Essen. */
function PoolSorts({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const order = g.eatOrder(id).filter((r) => g.isResourceKnown(r));
  const chosen = !!g.state.eatOrder?.[id]?.length;
  const move = (i: number) => {
    const o = [...order];
    [o[i - 1], o[i]] = [o[i], o[i - 1]];
    g.setEatOrder(id, o);
    s.emit();
  };
  return (
    <>
      <p style={{ margin: '10px 0 4px' }}>Sorten – gegessen wird in dieser Reihenfolge</p>
      <ol class="eatorder">
        {order.map((r, i) => {
          const d = g.resById.get(r)!;
          const cap = g.cap(r);
          return (
            <li>
              <button class="linkbtn" onClick={() => s.select({ kind: 'res', id: r })}>
                <span style={{ color: d.color }}><Icon name={d.icon} /></span> {d.name}
              </button>
              <span class="mute small">
                {fmtInt(g.res(r))}{cap ? ` / ${fmtInt(cap)}` : ''} × {d.nutrition ?? 1} = {fmtInt(g.res(r).mul(d.nutrition ?? 1))}
              </span>
              {i > 0 ? (
                <button class="btn ghost eatup" aria-label={`${d.name} früher essen`} onClick={() => move(i)}>↑</button>
              ) : (
                <span style={{ width: 44 }} />
              )}
              {/* Runde 3, Phase 5: Verderb je Sorte (eigene Zeile unter der Sorte) */}
              {g.spoilHalfSec(r) > 0 && (
                <span class="spoil small eat-spoil">
                  verdirbt: Hälfte in {fmtTime(g.spoilHalfSec(r))}{g.spoilPerMin(r) >= 0.05 ? ` · −${fmt(D(g.spoilPerMin(r)))}/min` : ''}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      <p class="mute small" style={{ margin: '4px 0' }}>
        {chosen ? 'Eigene Reihenfolge.' : 'Automatik: was am schnellsten verdirbt, zuerst (bei Gleichstand der kleinere Nährwert).'}
        {chosen && (
          <>
            {' '}
            <button class="linkbtn" onClick={() => { g.setEatOrder(id, undefined); s.emit(); }}>Zurück zur Automatik</button>
          </>
        )}
      </p>
    </>
  );
}

/** Verderb im Rohstoff-Blatt: Haltbarkeit („verdirbt: Hälfte in 30 min“) und Verlust je Minute; beim Vorrat die Summe. */
function SpoilRows({ id }: { id: Id }) {
  const g = useStore().game;
  const def = g.resById.get(id)!;
  const from = g.balance.spoil?.fromAge ?? 99;
  const fromName = g.content.ages.find((a) => a.n === from)?.name ?? `Epoche ${from}`;
  if (g.isPool(id)) {
    const sorts = g.eatOrder(id).filter((r) => g.isResourceKnown(r) && g.resById.get(r)?.shelfMin);
    if (!sorts.length) return null;
    if (g.state.age < from) return (<><dt>Verderb</dt><dd class="mute">verdirbt ab der {fromName}</dd></>);
    const loss = sorts.reduce((s, r) => s + g.spoilPerMin(r) * (g.resById.get(r)?.nutrition ?? 1), 0);
    const into = g.balance.spoil?.into;
    return (
      <>
        <dt>Verderb</dt>
        <dd class={loss >= 0.05 ? 'warn' : ''}>
          −{fmt(D(loss))} {def.name}/min{into && g.isResourceKnown(into) ? ` (wird zu ${g.resById.get(into)!.name})` : ''}
        </dd>
      </>
    );
  }
  if (!def.shelfMin) return null;
  if (g.state.age < from) return (<><dt>Haltbarkeit</dt><dd class="mute">verdirbt ab der {fromName}</dd></>);
  const half = g.spoilHalfSec(id);
  const loss = g.spoilPerMin(id);
  return (
    <>
      <dt>Haltbarkeit</dt>
      <dd>verdirbt: Hälfte in {fmtTime(half)}{g.spoilMult(id) < 0.995 ? ` (Lager: −${Math.round((1 - g.spoilMult(id)) * 100)} % Verderb)` : ''}</dd>
      <dt>Verderb</dt>
      <dd class={loss >= 0.05 ? 'warn' : ''}>{loss < 0.005 ? '0' : '−' + fmt(D(loss))}/min</dd>
    </>
  );
}

/**
 * Runde 3, Phase 6.2 (Spieltest 0.10.0): „Gelagert in“ – Lagergebäude mit ihrem Platz und der Füllstand, jedes
 * antippbar (Sprung zum Knoten). Beim Vorrat (Nahrung) die Sorten, die je ein eigenes Lager haben.
 */
function StoredIn({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const cap = g.cap(id);
  if (g.isPool(id)) {
    const sorts = g.eatOrder(id).filter((r) => g.isResourceKnown(r));
    return (
      <>
        <p class="hl">Gelagert in</p>
        <p class="mute small">Jede Sorte hat ihr eigenes Lager:</p>
        <div class="usechips">
          {sorts.map((r) => (
            <button class="usechip" onClick={() => s.select({ kind: 'res', id: r })}>{g.resById.get(r)!.name}</button>
          ))}
        </div>
      </>
    );
  }
  const info = g.storedIn(id);
  if (!info || !cap) return null;
  const fill = cap.gt(0) ? Math.min(100, Math.round(g.res(id).div(cap).toNumber() * 100)) : 0;
  const built = info.slots.filter((x) => x.active && x.amount.gt(0));
  const later = info.slots.filter((x) => !x.active && g.isVisible(x.id) && !g.supersededBy(x.id));
  return (
    <>
      <p class="hl">Gelagert in</p>
      <p class="small" style={{ margin: '0 0 4px' }}>
        Füllstand {fmtInt(g.res(id))} / {fmtInt(cap)} ({fill} %)
      </p>
      <div class="bufbar" role="meter" aria-label={`Füllstand ${resLabel(g, id)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={fill}>
        <span style={{ width: `${fill}%` }} />
      </div>
      <div class="usechips" style={{ marginTop: 6 }}>
        <span class="usechip dim">Grundplatz {fmtInt(D(info.base))}</span>
        {built.map((x) => (
          <button class="usechip" onClick={() => s.jump({ kind: 'node', id: x.id })}>
            {g.nodeName(x.id)} +{fmtInt(x.amount)}
          </button>
        ))}
        {info.bonus > 0.0005 && <span class="usechip dim">Bonus +{Math.round(info.bonus * 100)} %</span>}
      </div>
      {later.length > 0 && (
        <>
          <p class="mute small" style={{ margin: '6px 0 2px' }}>Mehr Platz bringen:</p>
          <div class="usechips">
            {later.map((x) => (
              <button class="usechip" onClick={() => s.jump({ kind: 'node', id: x.id })}>{g.baseName(x.id)}</button>
            ))}
          </div>
        </>
      )}
      {!built.length && !later.length && <p class="mute small">Noch kein Lagergebäude bekannt.</p>}
    </>
  );
}

const resLabel = (g: ReturnType<typeof useStore>['game'], id: Id) => g.resById.get(id)?.name ?? id;

export function ResourceSheet({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.resById.get(id)!;
  const cap = g.cap(id);
  const made = (g.made[id] ?? 0) * 60;
  const used = (g.used[id] ?? 0) * 60;
  const net = (g.net[id] ?? 0) * 60;
  const uf = g.usedFor(id);
  const [help, toggleHelp] = useHelp('res:' + id);
  const visibleInputs = uf.inputs.filter((n) => g.isVisible(n));
  const visibleCosts = uf.costs.filter((n) => g.isVisible(n) && !uf.inputs.includes(n));
  const hidden = [...uf.inputs, ...uf.costs].filter((n) => !g.isVisible(n)).length;
  const chip = (nid: Id) => (
    <button class="usechip" onClick={() => s.jump({ kind: 'node', id: nid })}>
      {g.node(nid).level > 0 ? g.nodeName(nid) : g.nodeById.get(nid)!.name}
    </button>
  );
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: def.color ?? 'var(--mute)' }}>{def.item ? 'Gegenstand' : 'Rohstoff'}</span>
          <h3 style={{ marginTop: 4 }}>{def.name}</h3>
        </div>
        <div class="hbtns">
          <HelpButton open={help} onToggle={toggleHelp} />
          <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
        </div>
      </div>
      {/* Runde 3, Phase 3.5: alle Quellen hinter dem ? – oben nur „Woher?“ */}
      {help && (
        <HelpBox>
          <p class="hl">Woher bekommt man {def.name}?</p>
          <SourceList res={id} />
          {g.isPool(id) && <p class="mute small">Kosten in {def.name} werden aus den Sorten bezahlt.</p>}
          <StoredIn id={id} />
        </HelpBox>
      )}
      <dl class="kv">
        <WhereLine res={id} />
        <dt>Bestand</dt>
        <dd>{fmtInt(g.res(id))}{cap ? ` / ${fmtInt(cap)}` : ''}</dd>
        <dt>Herstellung</dt>
        <dd class="up">+{fmt(D(made))}/min</dd>
        <dt>Verbrauch</dt>
        <dd>{used < 0.005 ? '0' : '−' + fmt(D(used))}/min</dd>
        <dt>Netto</dt>
        <dd>{net >= 0 ? '+' : ''}{fmt(D(net))}/min</dd>
        {def.sockets ? (
          <>
            <dt>Sockel</dt>
            <dd title="Edelsteine kommen später">{def.sockets} (leer)</dd>
          </>
        ) : null}
        {/* Runde 3, Phase 5: Verderb – „verdirbt in …“ und Verlust je Minute */}
        <SpoilRows id={id} />
        {def.reserve ? (
          <>
            <dt>Reserve</dt>
            <dd>{def.reserve} bleiben immer übrig</dd>
          </>
        ) : null}
        {def.raw ? (
          <>
            <dt>Lieferung</dt>
            <dd>{fmt(D(g.delivery() * 100))} % kommen in der Stadt an</dd>
          </>
        ) : null}
      </dl>
      {g.isPool(id) && <PoolSorts id={id} />}
      {/* Runde 3, Phase 2.6 (Bild 1): „Wird gebraucht für“ aufklappbar statt einer langen Liste */}
      <details class="rgroup">
        <summary>Wird gebraucht für <span class="mute small">({visibleInputs.length + visibleCosts.length}{hidden ? ` + ${hidden} unbekannt` : ''})</span></summary>
      <div class="usechips">
        {visibleInputs.map(chip)}
        {visibleCosts.map(chip)}
        {uf.ages.filter((a) => a <= g.state.age + 1 && a > g.state.age).map((a) => (
          <button class="usechip" onClick={() => s.select({ kind: 'village' })}>Aufstieg: {g.content.ages.find((x) => x.n === a)?.name}</button>
        ))}
        {hidden > 0 && <span class="usechip dim">+ {hidden} noch unbekannt</span>}
        {!visibleInputs.length && !visibleCosts.length && !hidden && <span class="mute small">Noch nichts.</span>}
      </div>
      </details>
      {uf.wear.some((n) => g.isVisible(n)) && (
        <details class="rgroup">
          <summary>Verschleiß – wird abgenutzt von <span class="mute small">({uf.wear.filter((n) => g.isVisible(n)).length})</span></summary>
          <div class="usechips">{uf.wear.filter((n) => g.isVisible(n)).map(chip)}</div>
        </details>
      )}
    </>
  );
}
