// Knoten-Blatt mit Rezept-, Werkzeug-, Auslastungs-, Fluss- und Puffer-Anzeige.
import { MilitiaControl, TrainControl } from '../army';
import { WorkersBlock } from '../guilds';
import { convertInput, mainOutput, wearOptions } from '../../engine/formulas';
import { D, fmt, fmtInt } from '../../engine/num';
import type { Id } from '../../engine/types';
import { resName, wearFromText, wearText } from '../describe';
import { store, useStore } from '../store';
import { Pips, ReqList, effectSummary, statusText, workSec } from '../views';
import { CostChips, etaText } from './cost';

export function NodeSheet({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  const cat = g.catById.get(def.category)!;
  const realm = g.realmById.get(cat.realm)!;
  const st = g.node(id);
  const info = g.buyInfo(id);
  const maxL = def.maxLevel ?? g.balance.maxLevel;
  const status = statusText(g, id);
  const nextAge = info.block?.kind === 'age' ? g.content.ages.find((a) => a.n === (info.block as any).age) : undefined;
  const label =
    info.action === 'hire'
      ? def.hireLabel ?? 'Kaufen'
      : info.action === 'tier'
        ? `${g.nodeName(id, info.nextTier)} freischalten`
        : `Leveln auf ${info.nextLevel}`;
  const eta = !info.ok && info.block?.kind === 'res' ? etaText(info.cost) : null;
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: realm.color }}>
            {realm.name} · {cat.name}
          </span>
          <h3 style={{ marginTop: 4 }}>{st.level > 0 ? g.nodeName(id) : g.baseName(id)}</h3>
          <div style={{ '--c': realm.color, marginTop: 4 } as any}>
            <Pips level={st.level} max={maxL} />
            <span class="mute small"> Level {st.level} / {maxL}</span>
          </div>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p class="mute" style={{ margin: '8px 0 0' }}>{def.desc}</p>
      {!g.isVisible(id) && (
        <>
          <p class="small" style={{ margin: '6px 0 0' }}>Noch nicht freigeschaltet.</p>
          <ReqList items={g.requirements(id)} collapsible />
        </>
      )}
      <dl class="kv">
        {st.level > 0 && (
          <>
            <dt>Jetzt</dt>
            <dd>{effectSummary(g, id, st.tier, st.level, true)}</dd>
            {g.machines[id] && (
              <>
                <dt>Zustand</dt>
                <dd>{status.text}{g.machines[id].worn ? ' – stumpf: Betriebsstoff fehlt' : ''}</dd>
                <NodeFlows id={id} />
                <BufferBars id={id} />
              </>
            )}
          </>
        )}
        {(() => {
          const e = def.effects.find((x) => x.type === 'produce' || x.type === 'convert');
          const t = e && (st.level > 0 ? wearText(g, e, st.tier, st.level, g.activeTool(id)) : wearText(g, e, info.nextTier, info.nextLevel));
          const later = e && !t && (e.type === 'produce' || e.type === 'convert') && e.wear ? e.wear : null;
          if (t) return (<><dt>Verschleiß</dt><dd class={g.machines[id]?.worn ? 'warn' : ''}>{t}</dd></>);
          if (later)
            return (
              <>
                <dt>Verschleiß</dt>
                <dd class="mute">{wearFromText(later)}: {wearOptions(later).map((o) => resName(g, o.res)).join(' oder ')}</dd>
              </>
            );
          return null;
        })()}
        {(() => {
          // Runde 3, Phase 2: Lebensraum – ein kleiner Wald bremst Jäger und Sammler (Urzeit höchstens 25 %)
          const hab = def.habitat ?? (def.effects.some((e) => e.type === 'storage' && e.group === 'forest') ? 'trees' : undefined);
          if (!hab) return null;
          const fill = def.habitat ? g.habitatFill(def) : Math.min(1, g.res(hab).div(g.cap(hab) ?? 1).toNumber());
          const brake = def.habitat ? 1 - g.habitatFactor(def) : 0;
          return (
            <>
              <dt>Wald</dt>
              <dd class={brake > 0.05 ? 'warn' : ''}>
                {fmtInt(g.res(hab))} / {fmtInt(g.cap(hab) ?? D(0))} Bäume ({Math.round(fill * 100)} %)
                {def.habitat ? (brake > 0.005 ? ` – ${Math.round(brake * 100)} % langsamer` : ' – keine Bremse') : ' – wächst 2 Bäume/min nach'}
              </dd>
            </>
          );
        })()}
        {(() => {
          const pushes = g.pushesOn(id).filter((p) => p.value > 0);
          if (!pushes.length) return null;
          return (
            <>
              <dt>Gestärkt durch</dt>
              <dd class="up">
                {pushes.map((p) => `${g.nodeName(p.src)} L${g.node(p.src).level} +${fmt(D(p.value * 100))} %`).join(' · ')}
              </dd>
            </>
          );
        })()}
        {info.action !== 'none' && (
          <>
            <dt>{info.action === 'tier' ? `Stufe ${g.nodeName(id, info.nextTier).split(' ').pop()}` : `Level ${info.nextLevel}`}</dt>
            <dd class="up">{effectSummary(g, id, info.nextTier, info.nextLevel, true)}</dd>
          </>
        )}
      </dl>
      {def.effects.some((e) => e.type === 'intel') && (
        <ul class="intel" aria-label="Aufklärung">
          {def.effects.map((e) => {
            if (e.type !== 'intel') return null;
            const have = st.level > 0 && (st.tier > 1 || st.level >= (e.level ?? 1));
            return (
              <li class={have ? 'ok' : ''}>
                {have ? '✓' : `ab Level ${e.level ?? 1}:`} {g.content.combat.intel[e.info] ?? e.info}
              </li>
            );
          })}
        </ul>
      )}
      {info.block?.kind === 'max' ? (
        <p class="mute">Höchste Stufe erreicht.</p>
      ) : (
        <>
          <CostChips cost={info.cost} />
          {info.gates && info.gates.length > 0 && (
            <>
              {info.block?.kind === 'gate' && (
                <p class="hint">
                  {info.action === 'tier' ? 'Die nächste Stufe' : `Level ${info.nextLevel}`} ist gesperrt, bis das erfüllt ist:
                </p>
              )}
              <ReqList items={info.gates} />
            </>
          )}
          {info.block?.kind === 'age' && <p class="hint">Nächste Stufe ab {nextAge?.name ?? `Zeitalter ${info.block.age}`}.</p>}
          {info.block?.kind === 'cap' && (
            <p class="hint">Das Lager ist zu klein für diese Kosten – baue zuerst mehr Lagerplatz.</p>
          )}
          {eta && <p class="mute small">Bezahlbar in etwa {eta}.</p>}
          {info.block?.kind === 'res' &&
            info.block.missing.map((r) =>
              g.consumersOf(r).filter((c) => c.id !== id).map((c) => (
                <p class="hint">
                  {resName(g, r)}: Wird gerade verbraucht von {c.name}.{' '}
                  <button class="linkbtn" onClick={() => (g.setLoad(c.id, 0), s.emit())}>{c.name} auf 0 %</button>
                </p>
              )),
            )}
          <button class="btn wide color" style={{ '--c': realm.color } as any} disabled={!info.ok} onClick={() => s.buy(id)}>
            {label}
          </button>
        </>
      )}
      <WorkersBlock key={id} id={id} />
      {st.level > 0 && <TrainControl id={id} />}
      {st.level > 0 && <MilitiaControl id={id} />}
      {st.level > 0 && g.recipesOf(def).length > 1 && <RecipeControl id={id} />}
      {st.level > 0 && <ToolControl id={id} />}
      {g.machines[id] && st.level > 0 && <LoadControl id={id} />}
    </>
  );
}

/**
 * Rezeptwahl (Phase 4c): Werkbank, Gießerei und Zeugschmiede stellen eines nach dem anderen her. Automatik = das
 * Werkzeug, das am weitesten unter seinem Bedarf liegt; liegt alles darüber, wartet das Glied.
 */
function RecipeControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  const st = g.node(id);
  const running = g.machines[id]?.recipe;
  const pick = (r: number | undefined) => (g.setRecipe(id, r), s.emit());
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        Herstellen <span class="mute small">– Automatik macht, was am knappsten ist, und wartet, wenn der Vorrat reicht.</span>
      </p>
      <div class="pick" role="radiogroup" aria-label="Rezept">
        <button role="radio" aria-checked={st.recipe === undefined} class={st.recipe === undefined ? 'on' : ''} onClick={() => pick(undefined)}>
          <b>Automatik</b>
          <span class="mute small">{running !== undefined && running >= 0 ? `macht gerade: ${resName(g, Object.keys((def.effects[running] as any).output)[0])}` : 'Vorrat reicht – wartet'}</span>
        </button>
      </div>
      {/* Runde 3, Phase 2.6 (Bild 2–4): Rezepte in aufklappbaren Gruppen statt einer langen Liste */}
      {recipeGroups(g, def).map((grp) => (
        <details class="rgroup" open={grp.items.some((i) => i === st.recipe || i === running)}>
          <summary>
            {grp.name} <span class="mute small">({grp.items.length})</span>
          </summary>
          <div class="pick" role="radiogroup" aria-label={`Rezept: ${grp.name}`}>
            {grp.items.map((i) => {
              const e = def.effects[i];
              if (e.type !== 'convert') return null;
              const out = Object.keys(e.output)[0];
              const on = st.recipe === i;
              return (
                <button role="radio" aria-checked={on} class={on ? 'on' : ''} onClick={() => pick(i)}>
                  <b>{resName(g, out)}{running === i ? ' · läuft' : ''}</b>
                  <span class="mute small">
                    {Object.entries(convertInput(e, st.tier)).map(([r, a]) => `${a} ${resName(g, r)}`).join(' + ')} · Vorrat {fmtInt(g.res(out))} / Bedarf {fmtInt(D(g.stockNeed(out)))}
                  </span>
                </button>
              );
            })}
          </div>
        </details>
      ))}
    </div>
  );
}

/** Rezepte einer Werkstatt nach Art des Ergebnisses: Werkzeuge, Waffen, sonst die Gruppe der Rohstoff-Leiste. */
function recipeGroups(g: typeof store.game, def: ReturnType<typeof store.game.nodeById.get> & object): Array<{ name: string; items: number[] }> {
  const groups = new Map<string, number[]>();
  for (const i of g.recipesOf(def)) {
    const e = def.effects[i];
    if (e.type !== 'convert') continue;
    const out = g.resById.get(Object.keys(e.output)[0]);
    const bar = g.content.barGroups.find((b) => out && b.res.includes(out.id));
    // Werkstatt-Güter, die weder Werkzeug noch Waffe sind (Pfeilspitzen), sind Bauteile
    const name = out?.weapon ? 'Waffen' : out?.group === 'tools' ? 'Werkzeuge' : bar?.id === 'workshop' ? 'Bauteile' : bar?.name ?? 'Sonstiges';
    groups.set(name, [...(groups.get(name) ?? []), i]);
  }
  return [...groups.entries()].map(([name, items]) => ({ name, items }));
}

/**
 * Werkzeugwahl (Phase 4c): billiges Grundwerkzeug, das oft ersetzt wird, oder ein besseres, das länger hält und einen
 * Bonus gibt. Automatik = das beste vorhandene.
 */
function ToolControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  const st = g.node(id);
  const e = g.mainEffect(def);
  if (!e || (e.type !== 'produce' && e.type !== 'convert') || !e.wear || !e.wear.alts?.length) return null;
  const opts = wearOptions(e.wear);
  const active = g.activeTool(id);
  const pick = (r: Id | undefined) => (g.setTool(id, r), s.emit());
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        Werkzeug <span class="mute small">– billig und oft ersetzen oder teuer, langlebig und schneller.</span>
      </p>
      <div class="pick" role="radiogroup" aria-label="Werkzeug">
        <button role="radio" aria-checked={!st.tool} class={!st.tool ? 'on' : ''} onClick={() => pick(undefined)}>
          <b>Automatik</b>
          <span class="mute small">{active ? `nutzt gerade: ${resName(g, active.res)}` : `das beste vorhandene (${wearFromText(e.wear)})`}</span>
        </button>
        {opts.map((o) => {
          const on = st.tool === o.res;
          return (
            <button role="radio" aria-checked={on} class={on ? 'on' : ''} onClick={() => pick(o.res)}>
              <b>{resName(g, o.res)}{o.bonus ? ` +${Math.round(o.bonus * 100)} %` : ''}</b>
              <span class="mute small">hält {fmt(D(o.per * g.balance.wearPerMult))} {resName(g, mainOutput(e)?.res ?? '')} · Vorrat {fmtInt(g.res(o.res))}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Auslastungsregler 0 / 25 / 50 / 75 / 100 % (0 % = Pause). */
function LoadControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const load = g.load(id);
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        Auslastung <span class="mute small">– weniger Auslastung hält Rohstoffe zurück, z. B. zum Bezahlen.</span>
      </p>
      <div class="seg" role="radiogroup" aria-label="Auslastung">
        {g.balance.loadSteps.map((v) => (
          <button role="radio" aria-checked={Math.abs(load - v) < 1e-6} class={Math.abs(load - v) < 1e-6 ? 'on' : ''} onClick={() => (g.setLoad(id, v), s.emit())}>
            {v === 0 ? 'Pause' : `${Math.round(v * 100)} %`}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Verbrauch und Herstellung eines Kettenglieds pro Minute (tatsächlich) und Bearbeitungszeit. */
function NodeFlows({ id }: { id: Id }) {
  const g = store.game;
  const def = g.nodeById.get(id)!;
  const m = g.machines[id];
  if (!m) return null;
  const rows: Array<[string, string]> = [];
  // Runde 3, Phase 2.6 (Bild 3): nur das laufende Rezept, keine „0 …/min“-Zeilen – steht das Glied, sagt es der Zustand
  if (m.actual * 60 < 0.005) return null;
  const multi = g.recipesOf(def).length > 1;
  def.effects.forEach((e, i) => {
    if (multi && e.type === 'convert' && i !== m.recipe) return;
    if (e.type === 'produce') rows.push(['Liefert', `${fmt(D(m.actual * 60))} ${resName(g, e.res)}/min (max. ${fmt(m.max.mul(60))})`]);
    if (e.type === 'convert') {
      rows.push(['Verbraucht', Object.entries(convertInput(e, g.node(id).tier)).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min']);
      rows.push(['Liefert', Object.entries(e.output).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min']);
    }
    // Nebenprodukte (Runde 3): fester Anteil je Arbeitsgang, bis Phase 6 nur Zusatzertrag
    if ((e.type === 'produce' || e.type === 'convert') && e.byproducts)
      rows.push(['Nebenprodukt', Object.entries(e.byproducts).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min']);
  });
  const ws = workSec(g, def);
  if (ws !== null) rows.push(['Bearbeitung', `${fmt(D(ws))} s je Stück (Auslastung 100 %)`]);
  return (
    <>
      {rows.map(([k, v]) => (
        <>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </>
      ))}
    </>
  );
}

/**
 * Puffer je Gebäude (Runde 3): zwei kleine Balken – Eingang (Inputs, die das Gebäude schon geholt hat) und Ausgang
 * (fertige Ware, die nicht mehr ins Lager passt). Der Inhalt zählt nicht zum Lagerbestand.
 */
function BufferBars({ id }: { id: Id }) {
  const g = store.game;
  const b = g.buffers(id);
  const bar = (label: string, slots: typeof b.in) => {
    if (!slots.length) return null;
    const amount = slots.reduce((x, y) => x + y.amount, 0);
    const cap = slots.reduce((x, y) => x + y.cap, 0);
    const pct = cap > 0 ? Math.min(100, (amount / cap) * 100) : 0;
    const text = slots.map((x) => `${fmt(D(x.amount))}/${fmt(D(x.cap))} ${resName(g, x.res)}`).join(', ');
    return (
      <>
        <dt>{label}</dt>
        <dd>
          <div class="bufbar" role="meter" aria-label={`${label}: ${text}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
            <span style={{ width: `${pct}%` }} />
          </div>
          <span class="mute small">{text}</span>
        </dd>
      </>
    );
  };
  return (
    <>
      {bar('Eingangspuffer', b.in)}
      {bar('Ausgangspuffer', b.out)}
    </>
  );
}
