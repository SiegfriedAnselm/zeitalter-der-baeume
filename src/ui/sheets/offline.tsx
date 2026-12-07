// Willkommen zurück (Offline-Fortschritt).
import { fmt, fmtTime } from '../../engine/num';
import { resName } from '../describe';
import { useStore } from '../store';

export function OfflineSheet({ summary }: { summary: import('../../engine/save').OfflineSummary }) {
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
        {' Bauen, Forschen, Ausbilden und Lernen liefen dagegen die ganze Zeit mit voller Geschwindigkeit.'}
      </p>
      {summary.built && summary.built.length > 0 && (
        <p>
          <b>Fertig gebaut:</b> {summary.built.map((b) => `${g.nodeName(b.id)} Level ${b.level}`).join(', ')}
        </p>
      )}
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
