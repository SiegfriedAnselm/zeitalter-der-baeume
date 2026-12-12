// Dorf-Blatt: Epochen-Aufstieg, Doktrin, Chronik, Prestige.
import { useState } from 'preact/hooks';
import { D, fmt, fmtTime } from '../../engine/num';
import type { Id } from '../../engine/types';
import { resName } from '../describe';
import { Icon } from '../icons';
import { useStore } from '../store';
import { ReqList } from '../views';
import { CostChips } from './cost';
import { HelpBox, HelpButton, useHelp } from '../help';
import { builtMachines } from '../buildings';

export function VillageSheet() {
  const s = useStore();
  const g = s.game;
  const age = g.content.ages.find((a) => a.n === g.state.age)!;
  const ai = g.ageInfo();
  const [doc, setDoc] = useState<Id | null>(null);
  const [help, toggleHelp] = useHelp('village');
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: age.color }}>Dorf</span>
          <h3 style={{ marginTop: 4 }}>{age.name}</h3>
        </div>
        <div class="hbtns">
          <HelpButton open={help} onToggle={toggleHelp} />
          <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
        </div>
      </div>
      {/* Runde 3, Phase 3.5: ein Satz je Reich */}
      {help && (
        <HelpBox>
          <p>Das Dorf ist die Mitte. Jedes Reich ist ein eigener Baum:</p>
          {g.content.realms.filter((r) => g.isVisible(r.id)).map((r) => (
            <p>
              <button class="linkbtn" onClick={() => (s.select(null), s.go({ level: 2, realm: r.id }))}>{r.name}</button> – {r.desc}.
            </p>
          ))}
          {g.content.realms.some((r) => !g.isVisible(r.id)) && <p class="mute small">Weitere Reiche kommen mit den Epochen.</p>}
        </HelpBox>
      )}
      {g.isVisible('guilds') && (
        <button class="btn wide" style={{ marginTop: 8 }} onClick={() => s.select({ kind: 'residents' })}>
          Bewohner ({g.state.residents.list.length}) – Arbeit und Fähigkeiten
        </button>
      )}
      {/* Spielerwunsch 0.11.0: Gebäude-Übersicht wie die Bewohner-Übersicht */}
      {builtMachines(g).length > 0 && (
        <button class="btn wide" style={{ marginTop: 8 }} onClick={() => s.select({ kind: 'buildings' })}>
          Gebäude ({builtMachines(g).length}) – was läuft, was steht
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
          <h3 style={{ marginTop: 12, fontSize: 16 }}>Aufstieg: Epoche {ai.def.n} – {ai.def.name}</h3>
          <p class="mute small" style={{ margin: '4px 0' }}>{ai.def.desc}</p>
          {/* Runde 3, Phase 4 (UMBAU-PLAN 2.5): genau drei Bedingungen – Wellenziel, Tribut, Epochen-Meilenstein */}
          <ol class="agereq">
            <li class={ai.waveOk ? 'ok' : 'no'}>
              <span class="rq-mark" aria-hidden="true">{ai.waveOk ? '✓' : '✗'}</span>
              <div>
                <b>Wellenziel</b>
                {ai.wave ? <ReqList items={[ai.wave]} /> : <p class="mute small">keins</p>}
              </div>
            </li>
            <li class={ai.tributeOk ? 'ok' : 'no'}>
              <span class="rq-mark" aria-hidden="true">{ai.tributeOk ? '✓' : '✗'}</span>
              <div>
                <b>Tribut</b> <span class="mute small">– wird beim Aufstieg bezahlt</span>
                <CostChips cost={ai.cost} />
              </div>
            </li>
            <li class={ai.milestoneOk ? 'ok' : 'no'}>
              <span class="rq-mark" aria-hidden="true">{ai.milestoneOk ? '✓' : '✗'}</span>
              <div>
                <b>Meilenstein</b>
                {ai.milestone.length ? <ReqList items={ai.milestone} /> : <p class="mute small">Für diese Epoche noch keiner – Welle und Tribut genügen.</p>}
              </div>
            </li>
          </ol>
          <p class="mute small">Nicht alles muss erforscht oder gebaut sein: Was fehlt, bleibt nach dem Aufstieg verfügbar.</p>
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
