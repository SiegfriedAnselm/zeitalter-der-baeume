// Knoten-Blatt mit Rezept-, Werkzeug-, Auslastungs-, Fluss- und Puffer-Anzeige.
import { MilitiaControl, TrainControl, UnitHead } from '../army';
import { inputs, outputs } from './category';
import { WorkersBlock } from '../guilds';
import { convertInput, mainOutput, wearOptions } from '../../engine/formulas';
import { D, fmt, fmtInt } from '../../engine/num';
import type { Id } from '../../engine/types';
import { resName, wearFromText, wearText } from '../describe';
import { store, useStore } from '../store';
import { Pips, ReqList, effectSummary, statusText, workSec } from '../views';
import { CostChips, etaText } from './cost';
import { HelpBox, HelpButton, RecipeLights, SourceChip, sourceLabels, useHelp } from '../help';
import { jobName } from '../../engine/residents';
import { BuildersBlock, NodeBuild, buildTimeText } from '../build';
import { EnergyControl } from '../energy';
import { isStalled } from '../buildings';
import { RepairBlock, SlotBlock } from '../fort';
import { ScoutBlock } from '../scouting';
import { JewelBlock, SocketBlock } from '../gear';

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
  const [help, toggleHelp] = useHelp('node:' + id);
  // Runde 3, Phase 2.7: „???“ im Baum antippen – nur Hinweis und Voraussetzungen, kein Name
  if (!g.isVisible(id))
    return (
      <>
        <div class="sh">
          <div>
            <span class="tag" style={{ background: realm.color }}>{realm.name} · {cat.name}</span>
            <h3 style={{ marginTop: 4 }}>???</h3>
          </div>
          <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
        </div>
        <p class="small" style={{ margin: '8px 0 0' }}>Noch nicht freigeschaltet.</p>
        {def.hint && <p class="mute small" style={{ margin: '4px 0 0' }}>{def.hint}</p>}
        <ReqList items={g.requirements(id)} collapsible />
      </>
    );
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: realm.color }}>
            {realm.name} · {cat.name}
          </span>
          <h3 style={{ marginTop: 4 }}>{st.level > 0 || (def.stage ?? 1) > 1 ? g.nodeName(id) : g.baseName(id)}</h3>
          <div style={{ '--c': realm.color, marginTop: 4 } as any}>
            <Pips level={st.level} max={maxL} />
            <span class="mute small"> Level {st.level} / {maxL}</span>
          </div>
        </div>
        <div class="hbtns">
          <HelpButton open={help} onToggle={toggleHelp} />
          <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
        </div>
      </div>
      {/* Runde 3, Phase 6.2: Hilfe direkt unter dem ?-Knopf (zu ist sie 0 px hoch und verschiebt nichts) */}
      {help && <NodeHelp id={id} />}
      {/* Runde 3, Phase 3.6: im Bau – Balken, Restzeit, Abbrechen (oben, gut sichtbar) */}
      <NodeBuild id={id} />
      {/* Runde 3, Phase 8: Schaden nach der Welle und Reparatur */}
      <RepairBlock id={id} />
      {/* Runde 3, Phase 6.2: abgelöste Stufe – grau im Baum, hier der Sprung zum Nachfolger */}
      {st.off && (() => {
        const by = g.supersededBy(id);
        return (
          <p class="hint retired-note">
            Abgelöst durch{' '}
            {by ? (
              <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.jump({ kind: 'node', id: by })}>{g.nodeName(by)}</button>
            ) : 'die nächste Stufe'}
            {' '}– diese Stufe wirkt nicht mehr.
          </p>
        );
      })()}
      {!st.off && (
        <>
      {info.block?.kind === 'max' ? (
        (() => {
          // Runde 3, Phase 2.9: statt „Höchste Stufe erreicht“ der Nachfolger (nächste Stufe bzw. nächste Einheit)
          const next = g.successor(id);
          if (!next) return <p class="mute">Höchste Stufe erreicht.</p>;
          const known = g.isVisible(next);
          return (
            <p class="mute">
              Weiter mit{' '}
              <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => (known ? s.jump({ kind: 'node', id: next }) : s.select({ kind: 'node', id: next }))}>
                {known ? g.nodeName(next) : '???'}
              </button>
              {!known && g.nodeById.get(next)?.hint ? ` – ${g.nodeById.get(next)!.hint}` : ''}
            </p>
          );
        })()
      ) : (
        <>
          {/* Runde 3, Phase 3.6: im Bau – Balken, Restzeit, Abbrechen statt Kaufknopf */}
          {info.action !== 'none' && info.block?.kind !== 'building' && (
            <p class="small up nextfx">
              <b>{info.action === 'tier' ? `Stufe ${g.nodeName(id, info.nextTier).split(' ').pop()}` : `Level ${info.nextLevel}`}:</b>{' '}
              {effectSummary(g, id, info.nextTier, info.nextLevel, true)}
            </p>
          )}
          {info.block?.kind !== 'building' && <CostChips key={id} cost={info.cost} />}
          {info.block?.kind !== 'building' && (
            <button class="btn wide color" style={{ '--c': realm.color } as any} disabled={!info.ok} onClick={() => s.buy(id)}>
              {label}
              {buildTimeText(g, id, info.nextLevel) && <small class="btn-sub"> · {buildTimeText(g, id, info.nextLevel)}</small>}
            </button>
          )}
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
          {info.block?.kind === 'queue' && (
            <p class="hint">
              Die Bauschlange ist voll ({g.queueCap()} Aufträge).{' '}
              <button class="linkbtn" onClick={() => s.select({ kind: 'build' })}>Bauschlange ›</button> Mehr Bauplätze: Bauarbeiter im Rathaus.
            </p>
          )}
          {info.block?.kind === 'res' &&
            info.block.missing.map((r) =>
              g.consumersOf(r).filter((c) => c.id !== id).map((c) => {
                // Spielerwunsch 0.11.0: Ein Abnehmer, der selbst steht, verbraucht gerade nichts – das sagen statt „verbraucht“
                const cm = g.machines[c.id];
                // Mehrere Rezepte: Das laufende Rezept nimmt das Gut gar nicht (Grobschmiede macht gerade Eisenbarren)
                const ce = cm?.recipe !== undefined ? c.effects[cm.recipe] : undefined;
                if (ce?.type === 'convert' && convertInput(ce, g.node(c.id).tier)[r] === undefined && !isStalled(g, c.id)) {
                  const made = mainOutput(ce);
                  return (
                    <p class="hint">
                      {resName(g, r)}: {c.name} verbraucht es nur abwechselnd{made ? ` – stellt gerade ${resName(g, made.res)} her` : ''}.
                    </p>
                  );
                }
                if (cm && isStalled(g, c.id)) {
                  const why = statusText(g, c.id).text;
                  return (
                    <p class="hint">
                      {resName(g, r)}: {c.name} würde es verbrauchen, steht aber selbst ({why}).{' '}
                      {cm.limit === 'input' && cm.limitRes && (
                        <button class="linkbtn" onClick={() => s.select({ kind: 'res', id: cm.limitRes! })}>{resName(g, cm.limitRes)} ›</button>
                      )}
                    </p>
                  );
                }
                return (
                  <p class="hint">
                    {resName(g, r)}: Wird gerade verbraucht von {c.name}.{' '}
                    <button class="linkbtn" onClick={() => (g.setLoad(c.id, 0), s.emit())}>{c.name} auf 0 %</button>
                  </p>
                );
              }),
            )}
        </>
      )}
        </>
      )}
      {st.level > 0 && def.towerSlot && <SlotBlock id={id} />}
      {def.scout && <ScoutBlock id={id} />}
      {st.level > 0 && def.jewel && <JewelBlock id={id} />}
      {st.level > 0 && def.sockets && <SocketBlock id={id} />}
      {st.level > 0 && <TrainControl id={id} />}
      {st.level > 0 && <MilitiaControl id={id} />}
      <p class="mute" style={{ margin: '8px 0 0' }}>{def.desc}</p>
      {/* Runde 3, Phase 4: Rezept-Ampel (grün/gelb/rot je Zutat, Sprung zum ersten fehlenden Knoten) */}
      {g.isVisible(id) && <RecipeLights id={id} />}
      <dl class="kv">
        {st.level > 0 && !st.off && (
          <>
            <dt>Jetzt</dt>
            <dd>{effectSummary(g, id, st.tier, st.level, true)}</dd>
            {g.machines[id] && (
              <>
                <dt>Zustand</dt>
                <dd>{status.text}{g.machines[id].worn ? ' – stumpf: Betriebsstoff fehlt' : ''}</dd>
                <NodeFlows id={id} />
                <ChainLinks id={id} />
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
      {/* Runde 3, Phase 6.2: abgelöste Stufe – keine Arbeiter, Energie, Werkzeug, Auslastung (alles wandert zum Nachfolger) */}
      {!st.off && (
        <>
      {def.builders && st.level > 0 && <BuildersBlock />}
      <WorkersBlock key={id} id={id} />
      {/* Spielerwunsch 0.9.3: Im Helden-Ast wird nur gelevelt, ausgelöst wird in der Wellen-Tafel */}
      {st.level > 0 && def.ability && <p class="small mute sheet-ability">Auslösen im Kampf: oben unter „Wellen“, solange eine Welle läuft.</p>}
      {(() => {
        // Runde 3, Phase 2.7: Werte des Trupps (früher Kopf der Einheiten-Gruppe in der Liste)
        const u = g.content.combat.units.find((x) => x.node === id);
        return u && g.isVisible(id) ? <UnitHead id={u.id} /> : null;
      })()}
      <GroupMembers id={id} color={realm.color} />
      {st.level > 0 && g.recipesOf(def).length > 1 && <RecipeControl id={id} />}
      {/* Runde 3, Phase 5: Energie – „mit Ochse 150 %, ohne 100 %“ und Schalter */}
      <EnergyControl id={id} />
      {st.level > 0 && <ToolControl id={id} />}
      {g.machines[id] && st.level > 0 && <LoadControl id={id} />}
      {st.level > 0 && g.canDump(id) && <DumpControl id={id} />}
        </>
      )}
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
  // Runde 3, Phase 5: Brennstoff statt Werkzeug (Holz oder Holzkohle, PK 0.2)
  const fuel = opts.every((o) => !g.resById.get(o.res)?.item);
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        {fuel ? 'Brennstoff' : 'Werkzeug'} <span class="mute small">{fuel ? '– Holz ist billig, Holzkohle hält länger und brennt heißer.' : '– billig und oft ersetzen oder teuer, langlebig und schneller.'}</span>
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

/**
 * Runde 3, Phase 6: Nebenprodukte blockieren ab der Eisenzeit. Ablassen verwirft sie – das Gebäude läuft weiter,
 * aber langsamer (balance.dumpSpeed).
 */
function DumpControl({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const on = !!g.node(id).dump;
  const pct = Math.round(g.balance.dumpSpeed * 100);
  return (
    <div style={{ margin: '10px 0' }}>
      <p style={{ margin: '0 0 4px' }}>
        Nebenprodukte <span class="mute small">– ist ihr Lager voll, steht das Gebäude. Ablassen verwirft sie, dann läuft es mit {pct} %.</span>
      </p>
      <div class="seg seg2" role="radiogroup" aria-label="Nebenprodukte">
        <button role="radio" aria-checked={!on} class={!on ? 'on' : ''} onClick={() => (g.setDump(id, false), s.emit())}>
          Einlagern
        </button>
        <button role="radio" aria-checked={on} class={on ? 'on' : ''} onClick={() => (g.setDump(id, true), s.emit())}>
          Ablassen ({pct} %)
        </button>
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
  // Runde 3, Phase 6: Lieferung steht auch da, wenn das Gebäude gerade steht
  const carry = g.needsCarriers(def) ? (
    <>
      <dt>Lieferung</dt>
      <dd>{Math.round(g.carryFactor(id) * 100)} % (Träger, Karren, Straßen)</dd>
    </>
  ) : null;
  if (m.actual * 60 < 0.005) return carry;
  const multi = g.recipesOf(def).length > 1;
  def.effects.forEach((e, i) => {
    if (multi && e.type === 'convert' && i !== m.recipe) return;
    if (e.type === 'produce') rows.push(['Liefert', `${fmt(D(m.actual * 60))} ${resName(g, e.res)}/min (max. ${fmt(m.max.mul(60))})`]);
    if (e.type === 'convert') {
      rows.push(['Verbraucht', Object.entries(convertInput(e, g.node(id).tier)).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min']);
      rows.push(['Liefert', Object.entries(e.output).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min']);
    }
    // Nebenprodukte (Runde 3): fester Anteil je Arbeitsgang; ab der Eisenzeit blockieren sie (Phase 6), abgelassen verfallen sie
    if ((e.type === 'produce' || e.type === 'convert') && e.byproducts) {
      const dumped = g.node(id).dump && g.canDump(id) ? ' (abgelassen)' : '';
      rows.push(['Nebenprodukt', Object.entries(e.byproducts).map(([r, a]) => `${fmt(D(m.actual * 60 * a))} ${resName(g, r)}`).join(' + ') + '/min' + dumped]);
    }
  });
  // Runde 3, Phase 6: Logistik – ohne genug Träger kommt nur ein Teil der Ware an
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
      {carry}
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

/**
 * Lieferkette (Runde 3, Phase 2.7, früher die Flusspfeile zwischen den Karten): von wem das Glied seine Zutaten
 * bekommt und wer seine Ware verarbeitet – nur gebaute Gebäude.
 */
function ChainLinks({ id }: { id: Id }) {
  const g = store.game;
  const def = g.nodeById.get(id)!;
  const m = g.machines[id];
  const built = (n: { id: Id }) => g.node(n.id).level > 0 && n.id !== id;
  const rows: Array<[string, string, boolean]> = [];
  for (const r of inputs(def)) {
    const from = g.content.nodes.filter((n) => built(n) && outputs(n).includes(r));
    const miss = m?.limit === 'input' && m.limitRes === r;
    rows.push([`${resName(g, r)} von`, from.length ? from.map((n) => g.nodeName(n.id)).join(', ') : 'niemandem – noch kein Lieferant', miss || !from.length]);
  }
  for (const r of outputs(def)) {
    const to = g.consumersOf(r).filter((n) => n.id !== id);
    if (to.length) rows.push([`${resName(g, r)} an`, to.map((n) => g.nodeName(n.id)).join(', '), false]);
  }
  if (!rows.length) return null;
  return (
    <>
      {rows.map(([k, v, warn]) => (
        <>
          <dt>{k}</dt>
          <dd class={warn ? 'warn' : ''}>{v}</dd>
        </>
      ))}
    </>
  );
}

/**
 * Runde 3, Phase 2.7: Knoten einer Gruppe (Angriff, Verteidigung, Leben, Tempo einer Einheit) stehen im Blatt des
 * Gruppenkopfs – direkt levelbar, statt den Baum aufzublähen.
 */
function GroupMembers({ id, color }: { id: Id; color: string }) {
  const s = useStore();
  const g = s.game;
  const def = g.nodeById.get(id)!;
  if (!def.group) return null;
  const all = g.nodesOfCat.get(def.category) ?? [];
  if (all.find((m) => m.group === def.group) !== def) return null;
  // Runde 3, Phase 2.8: je Wert die Stufe, an der man gerade arbeitet (Angriff I → II → III)
  const list = all
    .filter((m) => m.group === def.group && m !== def && (m.stage ?? 1) === 1)
    .map((m) => {
      const cur = g.stageNow(m.id);
      const next = g.nextStage.get(cur.id);
      const maxed = g.node(cur.id).level >= (cur.maxLevel ?? g.balance.maxLevel);
      return maxed && next && g.isTeased(next) ? g.nodeById.get(next)! : cur;
    })
    .filter((m) => g.isVisible(m.id) || g.isTeased(m.id));
  if (!list.length) return null;
  return (
    <div class="gmembers" style={{ '--c': color } as any}>
      <h4 class="foe-title">Werte verbessern</h4>
      {list.map((m) => {
        if (!g.isVisible(m.id))
          return (
            <div class="gmember tease" key={m.id}>
              <div><b>???</b><div class="small mute">{m.hint ?? 'Noch nicht freigeschaltet.'}</div></div>
            </div>
          );
        const st = g.node(m.id);
        const info = g.buyInfo(m.id);
        const maxL = m.maxLevel ?? g.balance.maxLevel;
        const cost = Object.entries(info.cost).map(([r, v]) => `${fmt(v)} ${resName(g, r)}`).join(', ');
        return (
          <div class="gmember" key={m.id}>
            <div>
              <b>{st.level > 0 ? g.nodeName(m.id) : g.baseName(m.id)}</b> <Pips level={st.level} max={maxL} />
              <div class="small mute">{effectSummary(g, m.id, info.nextTier, info.nextLevel, true)}</div>
            </div>
            {info.block?.kind === 'max' ? (
              <span class="small mute">max.</span>
            ) : (
              <button class="lvlbtn" disabled={!info.ok} aria-label={`${g.baseName(m.id)} leveln: ${cost}`} onClick={() => s.buy(m.id)}>
                {info.action === 'hire' ? m.hireLabel ?? 'Kaufen' : 'Leveln'}
                <small>{cost || 'kostenlos'}</small>
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Runde 3, Phase 3.5: ?-Fenster eines Knotens – was er tut, woher seine Eingänge kommen (antippbar) und was ihn
 * freigeschaltet hat bzw. freischaltet.
 */
function NodeHelp({ id }: { id: Id }) {
  const g = store.game;
  const def = g.nodeById.get(id)!;
  const cat = g.catById.get(def.category)!;
  const ins = [...new Set(inputs(def))].filter((r) => g.isResourceKnown(r) || g.sourcesOf(r).some((x) => g.sourceReach(x) !== 'later'));
  const outs = outputs(def).filter((r) => g.isResourceKnown(r));
  const reqs = g.requirements(id);
  return (
    <HelpBox>
      <p>
        <b>{g.baseName(id)}</b> gehört zu {cat.name}.
        {outs.length > 0 && <> Stellt her: {outs.map((r) => resName(g, r)).join(', ')}.</>}
        {def.job && <> Arbeit für: {jobName(g.content, def.job, false)}.</>}
      </p>
      {ins.length > 0 && (
        <>
          <p class="hl">Eingänge – woher?</p>
          {ins.map((r) => (
            <div class="usechips">
              <button class="usechip plainres" onClick={() => store.select({ kind: 'res', id: r })}>{resName(g, r)}:</button>
              {sourceLabels(g, r).slice(0, 3).map((l) => <SourceChip l={l} />)}
            </div>
          ))}
        </>
      )}
      <p class="hl">Freigeschaltet durch</p>
      {reqs.length ? <ReqList items={reqs} /> : <p class="mute small">Von Anfang an da.</p>}
    </HelpBox>
  );
}
