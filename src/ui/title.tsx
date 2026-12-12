import { useState } from 'preact/hooks';
import { content } from '../data';
import { appVersion, changelog } from '../data/changelog';
import { fmtTime } from '../engine/num';
import { importText } from '../engine/save';
import { OldSaveError } from '../engine/state';
import { useStore } from './store';

/** Zierbild: Dorf in der Mitte, Zeitalter-Ringe, sechs Äste – wie die Dorf-Übersicht im Spiel. */
function TitleArt({ age }: { age: number }) {
  const rings = content.ages.map((a) => a.n);
  const colors = ['#b9772a', '#c99a12', '#c63d36', '#2c977a', '#3a78c6', '#8b5bcb'];
  return (
    <svg class="title-art" viewBox="-110 -110 220 220" aria-hidden="true">
      {rings.map((r) => (
        <circle
          r={12 + r * 9.4}
          fill="none"
          stroke="var(--line)"
          stroke-width={r <= age ? 1.4 : 1}
          stroke-dasharray={r <= age ? undefined : '3 4'}
          opacity={r <= age ? 0.9 : 0.5}
        />
      ))}
      {colors.map((c, i) => {
        const a = (i / colors.length) * Math.PI * 2 - Math.PI / 2;
        const len = 34 + ((i * 17) % 3) * 11;
        const x = Math.cos(a) * len;
        const y = Math.sin(a) * len;
        const a2 = a + 0.32;
        const x2 = Math.cos(a2) * (len + 22);
        const y2 = Math.sin(a2) * (len + 22);
        return (
          <g class="title-branch" style={{ animationDelay: `${0.15 + i * 0.12}s` }}>
            <path d={`M0 0L${x} ${y}L${x2} ${y2}`} fill="none" stroke={c} stroke-width="2.2" stroke-linecap="round" />
            <circle cx={x} cy={y} r="6" fill="var(--panel)" stroke={c} stroke-width="2.2" />
            <circle cx={x2} cy={y2} r="4" fill={c} />
          </g>
        );
      })}
      <circle r="17" fill="var(--panel)" stroke="#b9772a" stroke-width="2.5" />
      <path d="M0 -11 -8 0h4l-5 7h7v8h4V7h7L4 0h4z" fill="#b9772a" />
    </svg>
  );
}

function ago(ms: number): string {
  const sec = Math.max(0, (Date.now() - ms) / 1000);
  if (sec < 60) return 'gerade eben';
  return 'vor ' + fmtTime(sec);
}

export function TitleScreen() {
  const s = useStore();
  const g = s.game;
  const [panel, setPanel] = useState<'none' | 'new' | 'delete' | 'load' | 'news'>('none');
  const [text, setText] = useState('');
  const [msg, setMsg] = useState('');
  const ageDef = content.ages.find((a) => a.n === g.state.age);
  const isNew = s.hasSave && s.lastSeenVersion !== appVersion;
  // Neues Spiel empfohlen, wenn seit dem letzten Besuch ein großes Update kam
  const seenIdx = changelog.findIndex((c) => c.version === s.lastSeenVersion);
  const sinceSeen = seenIdx < 0 ? changelog : changelog.slice(0, seenIdx);
  const recommendNew = s.hasSave && sinceSeen.some((c) => c.newGame);
  const toggle = (p: typeof panel) => {
    setMsg('');
    setPanel(panel === p ? 'none' : p);
  };
  const load = (raw: string) => {
    try {
      s.replaceGame(importText(content, raw));
    } catch (e) {
      setMsg(
        e instanceof OldSaveError
          ? 'Dieser Spielstand stammt aus einer älteren Version (vor 0.9.0, Stufen noch ohne eigene Knoten) und passt nicht mehr zum Spiel.'
          : 'Das ist kein gültiger Spielstand.',
      );
    }
  };

  return (
    <div class="title-screen">
      <div class="title-inner">
        <TitleArt age={s.hasSave ? g.state.age : 1} />
        <h1 class="title-name">Zeitalter der Bäume</h1>
        <p class="mute title-sub">Vom ersten Setzling bis in die Zukunft</p>

        {s.hasSave && (
          <div class="title-save" style={{ '--c': ageDef?.color ?? '#b9772a' } as any}>
            <span class="small mute">Dein Dorf</span>
            <b>{ageDef?.name ?? `Zeitalter ${g.state.age}`}</b>
            <span class="small mute">
              Spielzeit {fmtTime(g.state.time)} · zuletzt {ago(g.state.savedAt)}
              {g.state.legacy.runs > 0 && ` · Durchgang ${g.state.legacy.runs + 1}`}
            </span>
          </div>
        )}

        {s.oldSave && !s.hasSave && (
          <div class="title-panel title-old" role="note">
            <p>
              <b>Neustart: Stufen sind jetzt eigene Knoten.</b> Holzlager II, Angriff II oder der Bogenschütze stehen als eigener
              Knoten im Ring ihrer Epoche, am Vorgänger. Dafür haben sich die Kennungen der Gebäude geändert – dein alter
              Spielstand passt nicht mehr dazu und kann nicht weitergespielt werden (einmaliger Neustart, Version 0.9.0).
            </p>
            <p class="small mute">Du kannst ihn vorher als Datei sichern – er geht nicht verloren, bis du neu beginnst.</p>
            <div class="row">
              <button class="btn ghost" onClick={() => setMsg(s.downloadOldSave() ? 'Alter Stand als Datei gespeichert.' : '')}>
                Alten Stand sichern
              </button>
              <button class="btn" onClick={() => s.reset()}>
                Neu beginnen
              </button>
            </div>
            {msg && <p class="small">{msg}</p>}
          </div>
        )}

        {recommendNew && (
          <p class="title-note">Seit deinem letzten Besuch hat sich viel geändert. Für das beste Spielgefühl lohnt sich ein neues Spiel.</p>
        )}

        <div class="title-actions">
          {s.hasSave && (
            <button class="btn wide" onClick={() => s.continueGame()}>
              Weiterspielen
            </button>
          )}
          <button
            class={'btn wide' + (s.hasSave || s.oldSave ? ' ghost' : '')}
            aria-expanded={panel === 'new'}
            onClick={() => (s.hasSave ? toggle('new') : s.reset())}
          >
            Neues Spiel
          </button>
          {panel === 'new' && (
            <div class="title-panel">
              <p>Dein bisheriger Spielstand wird dabei überschrieben. Sichere ihn vorher als Datei, wenn du ihn behalten willst.</p>
              <div class="row">
                <button class="btn ghost" onClick={() => setMsg(s.downloadSave() ? 'Datei gespeichert.' : '')}>
                  Erst sichern
                </button>
                <button class="btn" onClick={() => s.reset()}>
                  Neu beginnen
                </button>
              </div>
            </div>
          )}

          <button class="btn wide ghost" aria-expanded={panel === 'load'} onClick={() => toggle('load')}>
            Spielstand laden
          </button>
          {panel === 'load' && (
            <div class="title-panel">
              <p>Aus einer gesicherten Datei oder aus kopiertem Text.{s.hasSave && ' Der aktuelle Spielstand wird ersetzt.'}</p>
              <div class="row">
                <label class="btn ghost filebtn">
                  Datei wählen
                  <input
                    type="file"
                    accept=".txt,.json,text/plain"
                    onChange={async (e) => {
                      const f = (e.target as HTMLInputElement).files?.[0];
                      if (f) load(await f.text());
                    }}
                  />
                </label>
              </div>
              <textarea
                aria-label="Spielstand als Text"
                placeholder="Oder Spielstand-Text hier einfügen …"
                value={text}
                onInput={(e) => setText((e.target as HTMLTextAreaElement).value)}
              />
              <button class="btn" disabled={!text.trim()} onClick={() => load(text)}>
                Text laden
              </button>
            </div>
          )}

          {s.hasSave && (
            <div class="title-small">
              <button class="btn ghost" onClick={() => setMsg(s.downloadSave() ? 'Spielstand als Datei gespeichert.' : '')}>
                Sichern
              </button>
              <button class="btn ghost danger" aria-expanded={panel === 'delete'} onClick={() => toggle('delete')}>
                Löschen
              </button>
            </div>
          )}
          {panel === 'delete' && (
            <div class="title-panel">
              <p>Der Spielstand wird endgültig gelöscht, samt Vermächtnis. Das lässt sich nicht rückgängig machen.</p>
              <div class="row">
                <button class="btn ghost" onClick={() => setPanel('none')}>
                  Abbrechen
                </button>
                <button
                  class="btn danger-fill"
                  onClick={() => {
                    s.deleteSave();
                    setPanel('none');
                    setMsg('Spielstand gelöscht.');
                  }}
                >
                  Endgültig löschen
                </button>
              </div>
            </div>
          )}
          {msg && <p class="small title-msg" role="status">{msg}</p>}
        </div>

        <button class="title-version" aria-expanded={panel === 'news'} onClick={() => toggle('news')}>
          Version {appVersion}
          {isNew && <span class="title-badge">Neu</span>}
          <span class="mute"> · Was ist neu?</span>
        </button>
        {panel === 'news' && (
          <div class="title-panel title-news">
            {changelog.map((c) => (
              <section>
                <b>
                  {c.version} · {c.title}
                </b>
                <span class="small mute"> {c.date}</span>
                <ul>
                  {c.points.map((p) => (
                    <li>{p}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Runde 3, Phase 6.1: Ladebildschirm, während die Abwesenheit nachgerechnet wird (Weiterspielen und Rückkehr aus dem
 * Hintergrund). Die Rechnung läuft in Stücken, der Balken zeigt den Fortschritt.
 */
export function LoadingScreen() {
  const s = useStore();
  const l = s.loading;
  if (!l) return null;
  const pct = Math.round(l.progress * 100);
  const ageDef = content.ages.find((a) => a.n === s.game.state.age);
  return (
    <div class="title-screen loading-screen" style={{ '--c': ageDef?.color ?? '#b9772a' } as any}>
      <div class="title-inner">
        <TitleArt age={s.game.state.age} />
        <h1 class="title-name">Zeitalter der Bäume</h1>
        <p class="loading-text">Dein Dorf hat {fmtTime(l.run.counted)} weitergearbeitet …</p>
        <div class="loading-bar" role="progressbar" aria-label="Abwesenheit wird nachgerechnet" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <i style={{ width: `${pct}%` }} />
        </div>
        <p class="small mute">
          {l.run.counted < l.run.seconds ? `Du warst ${fmtTime(l.run.seconds)} weg; angerechnet werden ${fmtTime(l.run.counted)}. ` : ''}
          Wird nachgerechnet – {pct} %
        </p>
      </div>
    </div>
  );
}
