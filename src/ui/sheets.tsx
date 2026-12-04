import { useState } from 'preact/hooks';
import { MilitiaControl, TrainControl } from './army';
import { WorkersBlock } from './guilds';
import { convertInput, mainOutput, wearOptions } from '../engine/formulas';
import { content } from '../data';
import { D, fmt, fmtInt, fmtTime } from '../engine/num';
import { exportText, importText } from '../engine/save';
import type { Id } from '../engine/types';
import { describeEffect, resName, wearFromText, wearText } from './describe';
import { Icon } from './icons';
import { store, useStore } from './store';
import { Pips, ReqList, statusText, workSec } from './views';

export function CostChips({ cost }: { cost: Record<Id, import('../engine/num').Decimal> }) {
  const g = store.game;
  const ks = Object.keys(cost);
  if (!ks.length) return <div class="cost"><span class="free">kostenlos</span></div>;
  return (
    <div class="cost">
      {ks.map((r) => {
        const cap = g.cap(r);
        const over = cap && cost[r].gt(cap);
        const lacking = g.res(r).lt(cost[r]);
        return (
          <span class={over ? 'cap' : lacking ? 'no' : ''}>
            {fmt(cost[r])} {resName(g, r)}
            {lacking && !over && <span class="mute"> (hast {fmtInt(g.res(r))})</span>}
          </span>
        );
      })}
    </div>
  );
}

/** Wie lange dauert es, bis die Kosten bezahlbar sind (grob, aus Nettoraten)? */
function etaText(cost: Record<Id, import('../engine/num').Decimal>): string | null {
  const g = store.game;
  let worst = 0;
  for (const [r, v] of Object.entries(cost)) {
    const missing = v.sub(g.res(r)).toNumber();
    if (missing <= 0) continue;
    const rate = g.net[r] ?? 0;
    if (rate <= 1e-6) return null;
    worst = Math.max(worst, missing / rate);
  }
  return worst > 0 ? fmtTime(worst) : null;
}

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
          <h3 style={{ marginTop: 4 }}>{st.level > 0 ? g.nodeName(id) : def.name}</h3>
          <div style={{ '--c': realm.color, marginTop: 4 } as any}>
            <Pips level={st.level} max={maxL} />
            <span class="mute small"> Level {st.level} / {maxL}</span>
          </div>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p class="mute" style={{ margin: '8px 0 0' }}>{def.desc}</p>
      {!g.isVisible(id) && <ReqList items={g.requirements(id)} />}
      <dl class="kv">
        {st.level > 0 && (
          <>
            <dt>Jetzt</dt>
            <dd>{def.effects.filter((e) => e.type !== 'intel').map((e) => describeEffect(g, e, st.tier, st.level)).filter(Boolean).join(' · ')}</dd>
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
              <dt>Querverbindung</dt>
              <dd class="up">
                {pushes.map((p) => `+${fmt(D(p.value * 100))} % durch ${g.nodeName(p.src)} L${g.node(p.src).level}`).join(' · ')}
              </dd>
            </>
          );
        })()}
        {info.action !== 'none' && (
          <>
            <dt>{info.action === 'tier' ? `Stufe ${g.nodeName(id, info.nextTier).split(' ').pop()}` : `Level ${info.nextLevel}`}</dt>
            <dd class="up">{def.effects.filter((e) => e.type !== 'intel').map((e) => describeEffect(g, e, info.nextTier, info.nextLevel)).filter(Boolean).join(' · ')}</dd>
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

export function VillageSheet() {
  const s = useStore();
  const g = s.game;
  const age = g.content.ages.find((a) => a.n === g.state.age)!;
  const ai = g.ageInfo();
  const [doc, setDoc] = useState<Id | null>(null);
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: age.color }}>Dorf</span>
          <h3 style={{ marginTop: 4 }}>{age.name}</h3>
        </div>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      {g.isVisible('guilds') && (
        <button class="btn wide" style={{ marginTop: 8 }} onClick={() => s.select({ kind: 'residents' })}>
          Bewohner ({g.state.residents.list.length}) – Arbeit und Fähigkeiten
        </button>
      )}
      {ai.def?.locked ? (
        <>
          <h3 style={{ marginTop: 12, fontSize: 16 }}>Nächste Epoche: {ai.def.name}</h3>
          <p class="mute small" style={{ margin: '4px 0' }}>{ai.def.desc}</p>
          <p class="hint">Kommt später – diese Epoche ist noch gesperrt.</p>
        </>
      ) : ai.def ? (
        <>
          <h3 style={{ marginTop: 12, fontSize: 16 }}>Aufstieg in die {ai.def.name}</h3>
          <p class="mute small" style={{ margin: '4px 0' }}>{ai.def.desc}</p>
          <p style={{ margin: '6px 0', color: ai.levelsOk ? 'var(--ok)' : 'var(--mute)' }}>
            Level gesamt: {g.totalLevels} von {ai.def.levels}
          </p>
          {(ai.def.research ?? []).map((q) => (
            <p style={{ margin: '6px 0', color: g.isResearched(q) ? 'var(--ok)' : 'var(--mute)' }}>
              Forschung: {g.researchById.get(q)?.name} {g.isResearched(q) ? '✓' : '(Reich Wissen)'}
            </p>
          ))}
          {ai.reqs.length > 0 && <ReqList items={ai.reqs} />}
          <CostChips cost={ai.cost} />
          {Object.entries(ai.cost)
            .filter(([r, v]) => g.cap(r) && v.gt(g.cap(r)!))
            .map(([r]) => {
              const grp = g.content.storageGroups.find((x) => x.id === g.resById.get(r)?.storage);
              return <p class="hint">Für {resName(g, r)} reicht der Platz nicht: {grp?.name ?? 'Lager'} ausbauen.</p>;
            })}
          {ai.def.doctrines.length > 0 && (
            <>
              <p style={{ margin: '10px 0 4px' }}>
                <b>Wähle eine Doktrin</b> <span class="mute">(gilt bis zum Prestige)</span>
              </p>
              <div class="row" style={{ marginTop: 0 }}>
                {ai.def.doctrines.map((d) => (
                  <button
                    class={'btn choice ' + (doc === d.id ? '' : 'ghost')}
                    aria-pressed={doc === d.id}
                    onClick={() => setDoc(d.id)}
                  >
                    {d.name}
                    <small>{d.desc}</small>
                  </button>
                ))}
              </div>
            </>
          )}
          <div class="row">
            <button
              class="btn wide"
              disabled={!ai.ok || (ai.def.doctrines.length > 0 && !doc)}
              onClick={() => {
                if (g.ageUp(doc ?? '')) {
                  s.select(null);
                  s.save();
                }
              }}
            >
              Aufsteigen
            </button>
          </div>
        </>
      ) : (
        <p class="mute">Keine weitere Epoche verfügbar.</p>
      )}
      <PrestigeBlock />
      {Object.keys(g.state.doctrines).length > 0 && (
        <>
          <h3 style={{ marginTop: 16, fontSize: 16 }}>Doktrinen</h3>
          <ul class="log">
            {Object.entries(g.state.doctrines).map(([a, d]) => {
              const ad = g.content.ages.find((x) => x.n === Number(a));
              const dd = ad?.doctrines.find((x) => x.id === d);
              return <li>{ad?.name}: <b>{dd?.name}</b> – {dd?.desc}</li>;
            })}
          </ul>
        </>
      )}
      <h3 style={{ marginTop: 16, fontSize: 16 }}>Chronik</h3>
      <ul class="log">
        {g.state.log.slice(0, 25).map((l) => (
          <li>
            <span class="t">{fmtTime(l.t)}</span>
            {l.text}
          </li>
        ))}
        {g.state.log.length === 0 && <li>Noch ist nichts geschehen.</li>}
      </ul>
      <div class="row" style={{ marginTop: 16 }}>
        <button class="btn ghost" onClick={() => s.select({ kind: 'settings' })}>
          <Icon name="gear" /> Einstellungen
        </button>
      </div>
    </>
  );
}

/** „Neues Zeitalter der Menschheit“ – Prestige mit Zwei-Schritt-Bestätigung. */
function PrestigeBlock() {
  const s = useStore();
  const g = s.game;
  const [armed, setArmed] = useState(false);
  const info = g.prestigeInfo();
  const lg = g.state.legacy;
  const minAge = g.content.ages.find((a) => a.n === info.minAge);
  if (!info.ok && lg.runs === 0 && g.state.age < info.minAge - 1) return null;
  return (
    <div class="prestige">
      <h3 style={{ fontSize: 16 }}>Neues Zeitalter der Menschheit</h3>
      {lg.runs > 0 && (
        <p class="mute small">
          Durchgang {lg.runs + 1} · bisher {fmt(D(lg.earned))} Vermächtnis · bestes Zeitalter {g.content.ages.find((a) => a.n === lg.bestAge)?.name} · beste Welle {lg.bestWave}
        </p>
      )}
      {!info.ok ? (
        <p class="mute small">Ab der {minAge?.name} kann die Menschheit neu beginnen – mit einem Vermächtnis, das bleibt.</p>
      ) : (
        <>
          <p class="small">
            Alles beginnt von vorn: Rohstoffe, Knoten, Forschung, Wellen, Held. Es bleiben der <b>Vermächtnis-Baum</b> und seine Punkte.
            Klasse, Spezialisierungen, Doktrinen und Volk darfst du neu wählen.
          </p>
          <p>
            Du erhältst <b style={{ color: '#e0a640' }}>+{fmt(D(info.gain))} Vermächtnis</b>
            <span class="mute small"> (Zeitalter, beste Welle {g.state.waves.best}, {g.totalLevels} Level)</span>
          </p>
          <div class="row">
            {!armed ? (
              <button class="btn wide color" style={{ '--c': '#e0a640' } as any} onClick={() => setArmed(true)}>
                Neues Zeitalter beginnen …
              </button>
            ) : (
              <>
                <button class="btn ghost" onClick={() => setArmed(false)}>Abbrechen</button>
                <button
                  class="btn color"
                  style={{ '--c': '#c0504d', flex: 1 } as any}
                  onClick={() => {
                    if (g.prestige()) {
                      s.select(null);
                      s.go({ level: 1 });
                      s.save();
                    }
                  }}
                >
                  Ja, neu beginnen
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export function SettingsSheet() {
  const s = useStore();
  const st = s.settings;
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const opt = <T extends string>(cur: T, val: T, label: string, set: (v: T) => void) => (
    <button class={'btn ' + (cur === val ? '' : 'ghost')} aria-pressed={cur === val} onClick={() => set(val)}>
      {label}
    </button>
  );
  return (
    <>
      <div class="sh">
        <h3>Einstellungen</h3>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p style={{ margin: '12px 0 0' }}>Darstellung</p>
      <div class="row" style={{ marginTop: 4 }}>
        {opt(st.theme, 'auto', 'Automatisch', (v) => s.setSettings({ theme: v }))}
        {opt(st.theme, 'dark', 'Dunkel', (v) => s.setSettings({ theme: v }))}
        {opt(st.theme, 'light', 'Hell', (v) => s.setSettings({ theme: v }))}
      </div>
      <p style={{ margin: '12px 0 0' }}>Zahlen</p>
      <div class="row" style={{ marginTop: 4 }}>
        {opt(st.numberFormat, 'short', '1,2 Mio', (v) => s.setSettings({ numberFormat: v }))}
        {opt(st.numberFormat, 'sci', '1,2e6', (v) => s.setSettings({ numberFormat: v }))}
      </div>
      <p style={{ margin: '12px 0 0' }}>Spielstand</p>
      <div class="row" style={{ marginTop: 4 }}>
        <button
          class="btn ghost"
          onClick={() => {
            s.save();
            const t = exportText(s.game);
            setText(t);
            navigator.clipboard?.writeText(t).then(
              () => setMsg('In die Zwischenablage kopiert.'),
              () => setMsg('Text unten kopieren.'),
            );
          }}
        >
          Exportieren
        </button>
        <button
          class="btn ghost"
          onClick={() => {
            try {
              s.replaceGame(importText(content, text));
              setMsg('Spielstand geladen.');
            } catch {
              setMsg('Das ist kein gültiger Spielstand.');
            }
          }}
        >
          Importieren
        </button>
        <button
          class="btn ghost"
          onClick={() => {
            if (s.downloadSave()) setMsg('Datei gespeichert.');
          }}
        >
          Als Datei
        </button>
        <label class="btn ghost filebtn">
          Aus Datei
          <input
            type="file"
            accept=".txt,.json,text/plain"
            onChange={async (e) => {
              const f = (e.target as HTMLInputElement).files?.[0];
              if (!f) return;
              try {
                s.replaceGame(importText(content, await f.text()));
                setMsg('Spielstand geladen.');
              } catch {
                setMsg('Die Datei enthält keinen gültigen Spielstand.');
              }
            }}
          />
        </label>
      </div>
      <textarea
        aria-label="Spielstand als Text"
        value={text}
        onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
        rows={3}
        style={{ width: '100%', marginTop: 8, background: 'var(--bg)', color: 'var(--ink)', border: '1px solid var(--line)', borderRadius: 8, font: '13px monospace' }}
      />
      {msg && <p class="small">{msg}</p>}
      <p style={{ margin: '12px 0 0' }}>Entwicklermodus</p>
      <div class="row" style={{ marginTop: 4 }}>
        <button class={'btn ' + (st.dev ? '' : 'ghost')} aria-pressed={st.dev} onClick={() => s.setSettings({ dev: !st.dev })}>
          {st.dev ? 'An' : 'Aus'}
        </button>
        {st.dev &&
          [1, 5, 20, 100].map((v) => (
            <button class={'btn ' + (st.speed === v ? '' : 'ghost')} onClick={() => s.setSettings({ speed: v })}>
              ×{v}
            </button>
          ))}
      </div>
      <div class="row" style={{ marginTop: 20 }}>
        <button class="btn wide ghost" onClick={() => s.toTitle()}>
          Zum Startbildschirm
        </button>
      </div>
      <p class="small mute" style={{ margin: '6px 0 0' }}>
        Dort kannst du ein neues Spiel beginnen, einen Spielstand laden oder löschen. Dein Spiel wird vorher gespeichert.
      </p>
      <div>
      </div>
    </>
  );
}

export function OfflineSheet({ summary }: { summary: import('../engine/save').OfflineSummary }) {
  const s = useStore();
  const g = s.game;
  return (
    <>
      <div class="sh">
        <h3>Willkommen zurück</h3>
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <p class="mute">
        Du warst {fmtTime(summary.seconds)} weg.
        {summary.counted < summary.seconds && ` Angerechnet werden höchstens ${fmtTime(summary.counted)} (mehr Offline-Zeit lässt sich freischalten).`}
        {` Ohne dich arbeitet das Dorf mit ${Math.round(summary.efficiency * 100)} % Leistung`}
        {summary.counted > summary.decayAfter
          ? `, nach ${fmtTime(summary.decayAfter)} nur noch mit ${Math.round(summary.efficiencyLate * 100)} %`
          : ''}
        {` – das entspricht ${fmtTime(summary.simulated)} normaler Arbeit. Mit jeder Epoche wird es etwas mehr (höchstens 50 %).`}
      </p>
      <dl class="kv">
        {summary.gains.map((x) => (
          <>
            <dt>{resName(g, x.res)}</dt>
            <dd class="up">+{fmt(x.amount)}</dd>
          </>
        ))}
      </dl>
      <button class="btn wide" onClick={() => s.select(null)}>Weiter</button>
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
        {g.recipesOf(def).map((i) => {
          const e = def.effects[i];
          if (e.type !== 'convert') return null;
          const out = Object.keys(e.output)[0];
          const on = st.recipe === i;
          return (
            <button role="radio" aria-checked={on} class={on ? 'on' : ''} onClick={() => pick(i)}>
              <b>{resName(g, out)}</b>
              <span class="mute small">
                {Object.entries(convertInput(e, st.tier)).map(([r, a]) => `${a} ${resName(g, r)}`).join(' + ')} · Vorrat {fmtInt(g.res(out))} / Bedarf {fmtInt(D(g.stockNeed(out)))}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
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
  def.effects.forEach((e) => {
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

export function ResourceSheet({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const def = g.resById.get(id)!;
  const cap = g.cap(id);
  const made = (g.made[id] ?? 0) * 60;
  const used = (g.used[id] ?? 0) * 60;
  const net = (g.net[id] ?? 0) * 60;
  const uf = g.usedFor(id);
  const makers = g.makersOf(id).filter((n) => g.isVisible(n.id));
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
        <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
      </div>
      <dl class="kv">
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
      {makers.length > 0 && (
        <>
          <p style={{ margin: '10px 0 4px' }}>Hergestellt von</p>
          <div class="usechips">{makers.map((n) => chip(n.id))}</div>
        </>
      )}
      <p style={{ margin: '12px 0 4px' }}>Wird gebraucht für</p>
      <div class="usechips">
        {visibleInputs.map(chip)}
        {visibleCosts.map(chip)}
        {uf.ages.filter((a) => a <= g.state.age + 1 && a > g.state.age).map((a) => (
          <button class="usechip" onClick={() => s.select({ kind: 'village' })}>Aufstieg: {g.content.ages.find((x) => x.n === a)?.name}</button>
        ))}
        {hidden > 0 && <span class="usechip dim">+ {hidden} noch unbekannt</span>}
        {!visibleInputs.length && !visibleCosts.length && !hidden && <span class="mute small">Noch nichts.</span>}
      </div>
      {uf.wear.some((n) => g.isVisible(n)) && (
        <>
          <p style={{ margin: '12px 0 4px' }}>Verschleiß – wird abgenutzt von</p>
          <div class="usechips">{uf.wear.filter((n) => g.isVisible(n)).map(chip)}</div>
        </>
      )}
    </>
  );
}
