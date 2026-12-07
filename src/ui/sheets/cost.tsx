// Kosten-Chips und Wartezeit bis bezahlbar.
import { fmt, fmtInt, fmtTime } from '../../engine/num';
import type { Id } from '../../engine/types';
import { resName } from '../describe';
import { store } from '../store';
import { useState } from 'preact/hooks';
import { MissingList } from '../help';

/**
 * Kosten-Chips. Runde 3, Phase 3.5: fehlende (ausgegraute) Chips sind antippbar und klappen die Liste „fehlt: … ·
 * Quelle: …“ auf; jede Zeile springt zur Quelle.
 */
export function CostChips({ cost }: { cost: Record<Id, import('../../engine/num').Decimal> }) {
  const g = store.game;
  const [open, setOpen] = useState(false);
  const ks = Object.keys(cost);
  if (!ks.length) return <div class="cost"><span class="free">kostenlos</span></div>;
  const anyLacking = ks.some((r) => g.res(r).lt(cost[r]));
  return (
    <>
      <div class="cost">
        {ks.map((r) => {
          const cap = g.cap(r);
          const over = cap && cost[r].gt(cap);
          const lacking = g.res(r).lt(cost[r]);
          const body = (
            <>
              {fmt(cost[r])} {resName(g, r)}
              {lacking && !over && <span class="mute"> (hast {fmtInt(g.res(r))})</span>}
            </>
          );
          if (!lacking) return <span>{body}</span>;
          return (
            <button class={'costchip ' + (over ? 'cap' : 'no')} aria-expanded={open} aria-label={`${resName(g, r)} fehlt – woher?`} onClick={() => setOpen(!open)}>
              {body}
            </button>
          );
        })}
      </div>
      {anyLacking && open && <MissingList cost={cost} />}
    </>
  );
}

/** Wie lange dauert es, bis die Kosten bezahlbar sind (grob, aus Nettoraten)? */
export function etaText(cost: Record<Id, import('../../engine/num').Decimal>): string | null {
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
