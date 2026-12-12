// Gemeinsame Hilfen der drei Ebenen: Ringe, Neu-Punkte, Status, Benötigt-Liste.
import type { Game } from '../../engine/game';
import { fmtInt } from '../../engine/num';
import type { Id, NodeDef } from '../../engine/types';
import { useState } from 'preact/hooks';
import { condText, describeEffect, resName } from '../describe';
import type { ReqItem } from '../../engine/game';
import type { RRing } from '../RadialTree';
import { store } from '../store';

export function catHasNew(g: Game, catId: Id): boolean {
  const v = g.state.viewed;
  if (!v[catId] && g.isVisible(catId)) return true;
  return (
    (g.nodesOfCat.get(catId) ?? []).some((n) => g.isVisible(n.id) && !v[n.id]) ||
    (g.researchOfCat.get(catId) ?? []).some((r) => g.isVisible(r.id) && !v[r.id] && !g.isResearched(r.id))
  );
}

export function realmHasNew(g: Game, realmId: Id): boolean {
  if (!g.state.viewed[realmId] && g.isVisible(realmId)) return true;
  return (g.catsOfRealm.get(realmId) ?? []).some((c) => g.isVisible(c.id) && catHasNew(g, c.id));
}

export function levelsIn(g: Game, nodes: NodeDef[]): number {
  let s = 0;
  for (const n of nodes) {
    const st = g.state.nodes[n.id];
    if (st) s += st.level; // Runde 3, Phase 2.8: jede Stufe ist ein eigener Knoten
  }
  return s;
}

/** Nebel: Nur die Zeitalter-Ringe, in denen man schon ist, werden gezeichnet. */
export function rings(g: Game, maxRing: number, items = 0): RRing[] {
  const out: RRing[] = [];
  const last = Math.max(1, Math.min(maxRing, g.state.age));
  for (let n = 1; n <= last; n++) {
    const a = g.content.ages.find((x) => x.n === n);
    out.push({ n, name: a?.name ?? `Epoche ${n}`, state: 'open', showLabel: true });
  }
  // Runde 3, Phase 2.7: Steht schon etwas („???“) in einer späteren Epoche, ist ihr Ring gesperrt zu sehen
  for (let n = last + 1; n <= items; n++) {
    const a = g.content.ages.find((x) => x.n === n);
    if (!a?.locked) out.push({ n, name: a?.name ?? `Epoche ${n}`, state: 'locked', showLabel: true });
  }
  // Runde 3: Eine gesperrte nächste Epoche (Epoche 10 bis Phase 13) ist als Ring mit Schloss zu sehen – „kommt später“
  const next = g.content.ages.find((x) => x.n === g.state.age + 1);
  if (next?.locked && maxRing >= next.n) out.push({ n: next.n, name: `${next.name} – kommt später`, state: 'locked', showLabel: true });
  return out;
}

/** Winkel gleichmäßig verteilt, oben frei für die Ring-Beschriftung. */
export function spread(i: number, n: number): number {
  return -90 + (360 / n) * (i + 0.5);
}

/**
 * Ringe verzahnen: Jeder Zeitalter-Ring verteilt seine Kategorien gleichmäßig über den Kreis, damit die vielen
 * Kategorien des inneren Rings nicht alle nebeneinander liegen (Beschriftungen überlappen sonst). Reihenfolge je Ring bleibt.
 */
export function interleaveRings<T extends { ring: number }>(list: T[]): T[] {
  const byRing = new Map<number, T[]>();
  for (const c of list) byRing.set(c.ring, [...(byRing.get(c.ring) ?? []), c]);
  const keyed = list.map((c) => {
    const group = byRing.get(c.ring)!;
    return { c, pos: (group.indexOf(c) + 0.5) / group.length };
  });
  return keyed.sort((a, b) => a.pos - b.pos || a.c.ring - b.c.ring).map((x) => x.c);
}

/** Bearbeitungszeit je Stück in Sekunden (nur Verarbeiter), bei aktuellem Level. */
export function workSec(g: Game, n: NodeDef): number | null {
  const m = g.machines[n.id];
  if (!m || !n.effects.some((e) => e.type === 'convert') || m.max.lte(0)) return null;
  return 1 / m.max.toNumber();
}

export function Pips({ level, max }: { level: number; max: number }) {
  return (
    <span class="pips" aria-label={`Level ${level} von ${max}`}>
      {Array.from({ length: max }, (_, i) => (
        <i class={i < level ? 'on' : ''} />
      ))}
    </span>
  );
}

export function statusText(g: Game, id: Id): { cls: string; text: string } {
  const m = g.machines[id];
  const st = g.node(id);
  if (st.level <= 0) return { cls: 'idle', text: 'nicht besetzt' };
  if (!m) return { cls: 'ok', text: 'aktiv' };
  switch (m.limit) {
    case 'paused':
      return { cls: 'paused', text: 'pausiert (0 %)' };
    case 'input': {
      const r = g.resById.get(m.limitRes!);
      const reserve = r?.reserve && g.res(r.id).lte(r.reserve + 0.5) ? ` (${r.reserve} bleiben stehen)` : '';
      return { cls: 'input', text: `wartet auf ${resName(g, m.limitRes!)}${reserve}` };
    }
    case 'output': {
      const r = g.resById.get(m.limitRes!);
      const grp = g.content.storageGroups.find((x) => x.id === r?.storage);
      return { cls: 'output', text: grp ? `${grp.name} voll (${r!.name})` : `Lager voll: ${resName(g, m.limitRes!)}` };
    }
    case 'byproduct':
      // Runde 3, Phase 6: Nebenprodukte blockieren ab der Eisenzeit – abnehmen lassen oder ablassen
      return { cls: 'output', text: `Nebenprodukt ${resName(g, m.limitRes!)} voll – steht` };
    case 'idle':
      return { cls: 'idle', text: 'bereit' };
    case 'stocked':
      // Runde 3, Phase 2.6 (Bild 3): Alles über dem Bedarf – zieht nichts nach, der Puffer bleibt für später
      return { cls: 'output', text: 'Vorrat reicht – wartet auf Bedarf' };
    default:
      if (m.worn) return { cls: 'input', text: `arbeitet stumpf (${Math.round(g.balance.wearMissing * 100)} %)` };
      // Runde 3: Lager voll, die Ware geht in den Ausgangspuffer – das Gebäude läuft noch, bis der Puffer voll ist
      if (m.buffering) return { cls: 'output', text: `Lager voll – Puffer füllt sich (${resName(g, m.buffering)})` };
      if (st.dump && g.canDump(id)) return { cls: 'input', text: `lässt Nebenprodukte ab (${Math.round(g.balance.dumpSpeed * 100)} %)` };
      if (g.needsCarriers(g.nodeById.get(id)!) && g.carryFactor(id) < 0.999) return { cls: 'input', text: `Lieferung ${Math.round(g.carryFactor(id) * 100)} %` };
      return { cls: 'ok', text: 'arbeitet' };
  }
}

/** Auslastungsregler auf der Karte: Antippen schaltet 100 → 75 → 50 → 25 → 0 → 100 %. */
export function LoadButton({ id }: { id: Id }) {
  const g = store.game;
  const load = g.load(id);
  const steps = g.balance.loadSteps;
  const i = steps.findIndex((x) => Math.abs(x - load) < 1e-6);
  const next = i <= 0 ? steps[steps.length - 1] : steps[i - 1];
  const def = g.nodeById.get(id)!;
  return (
    <button
      class={'loadbtn' + (load <= 0 ? ' off' : load < 1 ? ' part' : '')}
      aria-label={`Auslastung ${def.name}: ${Math.round(load * 100)} %, antippen für ${Math.round(next * 100)} %`}
      onClick={(e) => {
        e.stopPropagation();
        g.setLoad(id, next);
        store.emit();
      }}
    >
      <span class="lb-bar" style={{ '--p': `${load * 100}%` } as any} />
      <b class="num">{Math.round(load * 100)} %</b>
    </button>
  );
}

/** „Benötigt“-Liste: Häkchen = erfüllt, rot = fehlt; Einträge springen zum passenden Knoten. */
/**
 * Runde 3, Phase 2.6: Effekte eines Knotens in Kurzform. Werkstätten mit mehreren Rezepten zeigen nur das laufende
 * (bzw. gewählte, sonst erste) und „+n Rezepte“; `short` lässt Querverbindungen weg (Karte – sie stehen im Blatt).
 */
export function effectSummary(g: Game, id: Id, tier: number, level: number, short = false): string {
  const def = g.nodeById.get(id)!;
  const convs = def.effects.map((e, i) => (e.type === 'convert' ? i : -1)).filter((i) => i >= 0);
  const multi = convs.length > 1;
  const run = g.machines[id]?.recipe;
  const pick = multi ? (run !== undefined && run >= 0 ? run : g.node(id).recipe ?? convs[0]) : -1;
  const parts: string[] = [];
  def.effects.forEach((e, i) => {
    if (e.type === 'intel') return;
    if (multi && e.type === 'convert' && i !== (pick >= 0 ? pick : convs[0])) return;
    if (short && e.type === 'stat' && e.key.startsWith('node%:')) return;
    const t = describeEffect(g, e, tier, level);
    if (t) parts.push(t);
  });
  if (multi) parts.push(`+${convs.length - 1} weitere Rezepte`);
  return parts.join(' · ');
}

export function ReqList({ items, collapsible = false }: { items: ReqItem[]; collapsible?: boolean }) {
  const g = store.game;
  const [open, setOpen] = useState(!collapsible);
  if (!items.length) return null;
  const row = (it: ReqItem, key: number) => {
    if (it.kind === 'any')
      return (
        <li key={key} class={it.ok ? 'ok' : 'no'}>
          <span class="rq-mark" aria-hidden="true">{it.ok ? '✓' : '✗'}</span>
          <span>{it.need && it.need > 1 ? `mindestens ${it.need} davon:` : 'eins davon:'}</span>
          <ul class="reqs inner">{it.items.map(row)}</ul>
        </li>
      );
    const { text, target } = condText(g, it.cond);
    const prog = !it.ok && it.need !== undefined && it.need > 1 && it.cur !== undefined ? ` (${fmtInt(Math.min(it.cur, it.need))} / ${fmtInt(it.need)})` : '';
    const label = `${text}${prog}`;
    return (
      <li key={key} class={it.ok ? 'ok' : 'no'}>
        <span class="rq-mark" aria-hidden="true">{it.ok ? '✓' : '✗'}</span>
        {target ? (
          <button
            class="rq-link"
            aria-label={`${it.ok ? 'erfüllt' : 'fehlt'}: ${label} – hinspringen`}
            onClick={(e) => {
              e.stopPropagation();
              store.jump(target);
            }}
          >
            {label}
          </button>
        ) : (
          <span aria-label={`${it.ok ? 'erfüllt' : 'fehlt'}: ${label}`}>{label}</span>
        )}
      </li>
    );
  };
  // Runde 3, Phase 2.6 (Bild 5/6): Voraussetzungen hinter einem Knopf, mit „x von y erfüllt“
  const done = items.filter((x) => x.ok).length;
  return (
    <div class="reqbox">
      {collapsible ? (
        <button
          class="btn ghost reqtoggle"
          aria-expanded={open}
          onClick={(e) => {
            e.stopPropagation();
            setOpen(!open);
          }}
        >
          {open ? 'Voraussetzungen ausblenden' : 'Voraussetzungen'} <span class="mute small">({done} von {items.length} erfüllt)</span>
        </button>
      ) : (
        <div class="small mute">Benötigt</div>
      )}
      {open && <ul class="reqs">{items.map(row)}</ul>}
    </div>
  );
}

/** Runde 3, Phase 6.3: einmaliger Tipp zur Einhandbedienung (bis er geschlossen oder die Mitte benutzt wird). */
export function centerTip(s: typeof store, what: string) {
  if (s.settings.centerTip) return undefined;
  return { text: `Neu: Die Mitte führt jetzt zurück. ${what} öffnest du hier unten.`, onClose: () => s.setSettings({ centerTip: true }) };
}
