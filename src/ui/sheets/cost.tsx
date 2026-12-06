// Kosten-Chips und Wartezeit bis bezahlbar.
import { fmt, fmtInt, fmtTime } from '../../engine/num';
import type { Id } from '../../engine/types';
import { resName } from '../describe';
import { store } from '../store';

export function CostChips({ cost }: { cost: Record<Id, import('../../engine/num').Decimal> }) {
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
