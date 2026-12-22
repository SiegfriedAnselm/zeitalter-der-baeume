// Einstellungen: Thema, Zahlenformat, Export/Import, Entwicklermodus.
import { useState } from 'preact/hooks';
import { content } from '../../data';
import { exportText, importText } from '../../engine/save';
import { useStore } from '../store';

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
        {opt(st.theme, 'time', 'Nach Tageszeit', (v) => s.setSettings({ theme: v }))}
        {opt(st.theme, 'auto', 'Automatisch', (v) => s.setSettings({ theme: v }))}
        {opt(st.theme, 'dark', 'Dunkel', (v) => s.setSettings({ theme: v }))}
        {opt(st.theme, 'light', 'Hell', (v) => s.setSettings({ theme: v }))}
      </div>
      {/* Runde 3, Phase 4: Produktionslinien im Baum ein- und ausblenden */}
      {st.theme === 'time' && <p class="mute small" style={{ margin: '2px 0 0' }}>Hell zwischen Sonnenauf- und -untergang (grob nach Datum), sonst dunkel.</p>}
      <p style={{ margin: '12px 0 0' }}>Produktionslinien im Baum</p>
      <div class="row" style={{ marginTop: 4 }}>
        {opt(st.lines === false ? 'off' : 'on', 'on', 'Zeigen', () => s.setSettings({ lines: true }))}
        {opt(st.lines === false ? 'off' : 'on', 'off', 'Ausblenden', () => s.setSettings({ lines: false }))}
      </div>
      <p class="mute small" style={{ margin: '2px 0 0' }}>Linien zwischen Lieferant und Abnehmer: wandernde Punkte, wenn die Kette läuft, rot, wenn etwas fehlt.</p>
      <p style={{ margin: '12px 0 0' }}>Gebäude auf der Karte</p>
      <div class="row" style={{ marginTop: 4 }}>
        {opt(st.newBuildings ? 'new' : 'old', 'new', 'Neu (Probe)', () => s.setSettings({ newBuildings: true }))}
        {opt(st.newBuildings ? 'new' : 'old', 'old', 'Bisherige', () => s.setSettings({ newBuildings: false }))}
      </div>
      <p class="mute small" style={{ margin: '2px 0 0' }}>„Neu“ zeigt die neu gebauten Modelle. Gebäude ohne neues Modell sehen noch aus wie bisher.</p>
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
