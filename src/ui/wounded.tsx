// Runde 3, Phase 6.2: Liste der Verwundeten (Miliz-Blatt, Wellen-Tafel) – eigene Datei, damit die Karte (Wellen-Reiter)
// nicht die ganze Militär-Oberfläche mitlädt.
import { militiaDef } from '../engine/army';
import { fmtTime } from '../engine/num';
import { woundedList } from '../engine/residents';
import type { Id } from '../engine/types';
import { useStore } from './store';

/**
 * Runde 3, Phase 6.2 (Spieltest 0.10.0): Verwundete einzeln – Name, Miliz oder Arbeitsplatz, Restzeit bis zur
 * Genesung (kürzeste zuerst). `at` = nur die Verwundeten eines Arbeitsplatzes (Miliz-Blatt); `link` = Name öffnet die
 * Bewohnerkarte (nicht auf der Karte, die kein Bewohner-Blatt hat).
 */
export function WoundedList({ at, link = true }: { at?: Id; link?: boolean }) {
  const s = useStore();
  const g = s.game;
  const list = woundedList(g, at);
  if (!list.length) return null;
  const mil = militiaDef(g)?.node;
  return (
    <ul class="plain wounded" aria-label="Verwundete">
      {list.map(({ r, left }) => (
        <li class="row" key={r.id}>
          {link ? (
            <button class="linkbtn" style={{ minHeight: 44 }} onClick={() => s.select({ kind: 'resident', id: r.id })}>{r.name}</button>
          ) : (
            <b class="wname">{r.name}</b>
          )}
          {at === undefined && <span class="mute small">{r.at === mil && mil ? 'Miliz' : r.at ? g.nodeName(r.at) : 'ohne Arbeit'}</span>}
          <span class="small num" style={{ marginLeft: 'auto' }}>gesund in {fmtTime(left)}</span>
        </li>
      ))}
    </ul>
  );
}

