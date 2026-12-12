// Runde 3, Phase 2.7: Kategorie-Blatt (Tipp auf die Mitte des Baums) – Bestände, Engpass und die Tafeln der Kategorie
// (Wellen, Held, Bewohner/Haus, Beruf, Forschung, Wahlen), die früher über der Kartenliste standen.
import { HousePanel, JobResidents } from '../guilds';
import type { Game } from '../../engine/game';
import { convertInput } from '../../engine/formulas';
import { fmt, fmtInt, D } from '../../engine/num';
import type { Id, NodeDef } from '../../engine/types';
import { resName } from '../describe';
import { store, useStore } from '../store';
import { ResearchList, ResearchQueue } from '../research';
import { ChoiceCard, HeroPanel } from '../views/hero';
import { ReqList } from '../views/common';
import { HelpBox, HelpButton, useHelp } from '../help';
import { EnergyPanel } from '../energy';

export function isMachine(n: NodeDef) {
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}

export function outputs(n: NodeDef): Id[] {
  const out: Id[] = [];
  for (const e of n.effects) {
    if (e.type === 'produce') out.push(e.res);
    if (e.type === 'convert') out.push(...Object.keys(e.output));
  }
  return out;
}

/** Ausstoß je Arbeitsgang (1 bei reiner Produktion). */
export function outAmount(n: NodeDef, res: Id): number {
  for (const e of n.effects) {
    if (e.type === 'produce' && e.res === res) return 1;
    if (e.type === 'convert' && e.output[res] !== undefined) return e.output[res];
  }
  return 1;
}

/** Tatsächlicher Ausstoß, z. B. „12 Stämme/min“. */
export function outRateText(g: Game, n: NodeDef): string {
  const m = g.machines[n.id];
  // Runde 3, Phase 2.6: bei Werkstätten das laufende Rezept, nicht das erste
  const run = m?.recipe !== undefined && m.recipe >= 0 ? n.effects[m.recipe] : undefined;
  const res = run?.type === 'convert' ? Object.keys(run.output)[0] : outputs(n)[0];
  if (!m || !res) return '';
  return `${fmt(D(m.actual * 60 * outAmount(n, res)))} ${resName(g, res)}/min`;
}

export function inputs(n: NodeDef): Id[] {
  const out: Id[] = [];
  for (const e of n.effects) if (e.type === 'convert') out.push(...Object.keys(convertInput(e, store.game.node(n.id).tier)));
  return out;
}

function Stocks({ g, resIds, color }: { g: Game; resIds: Id[]; color: string }) {
  return (
    <div class="stocks">
      {resIds.map((r) => {
        const v = g.res(r);
        const cap = g.cap(r);
        const full = cap ? v.gte(cap.mul(0.999)) : false;
        const net = (g.net[r] ?? 0) * 60;
        const def = g.resById.get(r);
        return (
          <button
            class={'stock' + (full ? ' full' : '')}
            style={{ '--c': def?.color ?? color } as any}
            aria-label={`${def?.name}: ${fmtInt(v)}${cap ? ' von ' + fmtInt(cap) : ''}, Details`}
            onClick={() => store.select({ kind: 'res', id: r })}
          >
            <div class="row1">
              <span>{def?.name}</span>
              <b>
                {fmtInt(v)}
                {cap && <span class="mute small"> / {fmtInt(cap)}</span>}
              </b>
            </div>
            <div class="flows num">
              <span class="in">+{fmt(D((g.made[r] ?? 0) * 60))}</span>
              <span class="out">{(g.used[r] ?? 0) * 60 < 0.005 ? '0' : '−' + fmt(D((g.used[r] ?? 0) * 60))}</span>
              <span class="mute">/min</span>
            </div>
            <div class={'rate' + (net < -0.01 ? ' neg' : '')}>
              netto {Math.abs(net) < 0.01 ? '±0' : `${net > 0 ? '+' : ''}${fmt(D(net))}`}/min
              {full && ' · voll'}
            </div>
            {cap && (
              <div class="fill">
                <i style={{ width: `${Math.min(100, v.div(cap).toNumber() * 100).toFixed(1)}%` }} />
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Engpass-Hinweis für eine Kette: das erste Glied, das wartet oder staut. */
function bottleneck(g: Game, chain: NodeDef[]): string | null {
  for (const n of chain) {
    const m = g.machines[n.id];
    if (!m || g.node(n.id).level <= 0 || !g.isVisible(n.id)) continue;
    if (m.limit === 'input') return `Engpass: ${n.name} wartet auf ${resName(g, m.limitRes!)}.`;
  }
  for (const n of chain) {
    const m = g.machines[n.id];
    if (!m || g.node(n.id).level <= 0 || !g.isVisible(n.id)) continue;
    if (m.limit === 'output') {
      const r = g.resById.get(m.limitRes!);
      const grp = g.content.storageGroups.find((x) => x.id === r?.storage);
      return `Engpass: ${grp?.name ?? 'Lager'} voll (${r?.name}) – ${n.name} staut.`;
    }
    if (m.limit === 'byproduct') return `Engpass: Nebenprodukt ${resName(g, m.limitRes!)} voll – ${n.name} steht. Abnehmer bauen oder ablassen.`;
  }
  return null;
}

export function CategorySheet({ id }: { id: Id }) {
  const s = useStore();
  const g = s.game;
  const c = g.catById.get(id)!;
  const r = g.realmById.get(c.realm)!;
  const nodes = g.nodesOfCat.get(id) ?? [];
  const chain = c.layout === 'chain' ? nodes.filter((n) => isMachine(n) && g.isVisible(n.id)) : [];
  const resIds: Id[] = [];
  for (const n of nodes)
    if (g.isVisible(n.id) && g.node(n.id).level > 0)
      for (const x of [...inputs(n), ...outputs(n)]) if (!resIds.includes(x) && g.isResourceKnown(x)) resIds.push(x);
  const b = chain.length ? bottleneck(g, chain) : null;
  const research = (g.researchOfCat.get(id) ?? []).length > 0;
  const [help, toggleHelp] = useHelp('cat:' + id);
  const reqs = [...g.requirements(r.id), ...g.requirements(id)];
  return (
    <>
      <div class="sh">
        <div>
          <span class="tag" style={{ background: r.color }}>{r.name}</span>
          <h3 style={{ marginTop: 4 }}>{c.name}</h3>
        </div>
        <div class="hbtns">
          <HelpButton open={help} onToggle={toggleHelp} />
          <button class="x" aria-label="Schließen" onClick={() => s.select(null)}>×</button>
        </div>
      </div>
      <p class="mute" style={{ margin: '8px 0 0' }}>{c.desc}</p>
      {/* Runde 3, Phase 3.5: ein Satz zu Kategorie und Reich, dazu was sie freigeschaltet hat */}
      {help && (
        <HelpBox>
          <p>
            <b>{c.name}</b> ist ein Ast im Reich <b>{r.name}</b> ({r.desc}). Bestände und Tafeln öffnet der Knopf unten
            links, außen stehen die Knoten – je Epoche ein Ring. Die Mitte führt zurück ins Reich.
          </p>
          <p class="hl">Freigeschaltet durch</p>
          {reqs.length ? <ReqList items={reqs} /> : <p class="mute small">Von Anfang an da.</p>}
        </HelpBox>
      )}
      {b && <div class="bottleneck" role="status">{b}</div>}
      {resIds.length > 0 && <Stocks g={g} resIds={resIds} color={r.color} />}
      {c.realm === 'hero' && g.chosen('heroClass') && <HeroPanel />}
      {c.residents && <HousePanel />}
      {c.job && <JobResidents job={c.job} />}
      {c.energy && <EnergyPanel kind={c.energy} />}
      {research && (
        <>
          <ResearchQueue />
          <ResearchList cat={id} color={r.color} />
        </>
      )}
      {(g.choicesOfCat.get(id) ?? []).filter((ch) => g.isVisible(ch.id)).map((ch) => (
        <ChoiceCard key={ch.id} id={ch.id} color={r.color} />
      ))}
    </>
  );
}

/** Hat das Kategorie-Blatt etwas zu zeigen? (Sonst tut die Mitte nichts Besonderes.) */
export function categoryHasPanel(g: Game, c: { id: Id; realm: Id; residents?: boolean; job?: Id; energy?: Id }): boolean {
  return c.realm === 'hero' || !!c.energy || !!c.residents || !!c.job || (g.researchOfCat.get(c.id) ?? []).length > 0 || (g.choicesOfCat.get(c.id) ?? []).length > 0;
}
