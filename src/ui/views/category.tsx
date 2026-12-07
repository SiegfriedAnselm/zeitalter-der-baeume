// Ebene 3: Kategorie als radialer Baum mit Epochenringen (Runde 3, Phase 2.7). Jeder Knoten steht im Ring seiner
// Epoche, an seinem Elternknoten (liefert eine Zutat / Vorgänger in der Kette / Kopf der Einheit / Mitte).
// Antippen eines Knotens öffnet das Knoten-Blatt, die Mitte das Kategorie-Blatt (Bestände, Engpass, Tafeln).
import { useEffect, useRef } from 'preact/hooks';
import type { Id } from '../../engine/types';
import { RadialTree, type RItem } from '../RadialTree';
import { useStore } from '../store';
import { ResearchList, ResearchQueue } from '../research';
import { resName } from '../describe';
import { fmtTime } from '../../engine/num';
import { rings } from './common';
import { arrange, nodeParents, shownParent } from './tree';
import { categoryHasPanel } from '../sheets/category';
import { ChoiceCard } from './hero';
import { ProfessionTreeView } from './professions';

export function CategoryView({ realm, cat }: { realm: Id; cat: Id }) {
  const s = useStore();
  const g = s.game;
  const c = g.catById.get(cat)!;
  const r = g.realmById.get(realm)!;
  const nodes = g.nodesOfCat.get(cat) ?? [];
  // Runde 3, Phase 2.7: Knoten einer Gruppe (Werte-Knoten einer Einheit) stehen im Blatt ihres Gruppenkopfs, nicht im
  // Baum – sonst bläht jede Einheit ihren Ring um vier Knoten auf (Fußtruppen hätten 40)
  const isHead = (n: (typeof nodes)[number]) => !n.group || nodes.find((m) => m.group === n.group) === n;
  const members = (n: (typeof nodes)[number]) => (n.group ? nodes.filter((m) => m.group === n.group && m !== n) : []);
  const shown = nodes.filter((n) => isHead(n) && (g.isVisible(n.id) || g.isTeased(n.id)));
  const research = g.researchOfCat.get(cat) ?? [];

  // Sichtbare Knoten als gesehen markieren
  const seenRef = useRef('');
  useEffect(() => {
    const ids = [...nodes.filter((n) => g.isVisible(n.id)).map((n) => n.id), ...research.filter((x) => g.isVisible(x.id)).map((x) => x.id)];
    const key = ids.join(',');
    if (key !== seenRef.current) {
      seenRef.current = key;
      for (const id of ids) g.state.viewed[id] = true;
    }
  });

  // Runde 3, Phase 3: Berufsbaum (Berufe statt Knoten)
  if (c.professionTree) return <ProfessionTreeView />;
  // Forschung ist kein Gebäude: Kategorien nur mit Forschung bleiben eine Liste (Warteschlange, Fortschritt)
  if (!nodes.length) {
    return (
      <div class="cat">
        <div class="cat-head">
          <h2 style={{ color: r.color }}>{c.name}</h2>
          <span class="mute small">{c.desc}</span>
        </div>
        {research.length > 0 && (
          <>
            <ResearchQueue />
            <ResearchList cat={cat} color={r.color} />
          </>
        )}
        {/* Spielerwunsch 0.9.1: Kategorien ohne Knoten, aber mit Wahl (Heldenklasse) – die Wahl fehlte hier seit 0.8.5 */}
        {(g.choicesOfCat.get(cat) ?? []).filter((ch) => g.isVisible(ch.id)).map((ch) => (
          <ChoiceCard key={ch.id} id={ch.id} color={r.color} />
        ))}
      </div>
    );
  }

  const tl = nodeParents(g, nodes);
  const ids = new Set(shown.map((n) => n.id));
  const items: RItem[] = shown.map((n) => {
    const vis = g.isVisible(n.id);
    const st = g.node(n.id);
    const m = g.machines[n.id];
    const maxL = n.maxLevel ?? g.balance.maxLevel;
    const waits = st.level > 0 && m?.limit === 'input';
    // Runde 3, Phase 3.6: im Bau – Balken und Restzeit statt Level
    const order = vis ? g.buildOrder(n.id) : undefined;
    const running = order ? g.state.build.queue.indexOf(order) < g.buildSlots() : false;
    return {
      id: n.id,
      label: st.level > 0 ? g.nodeName(n.id) : g.baseName(n.id),
      sub: !vis ? undefined : order ? `${running ? 'baut' : 'wartet'} L${order.level} · ${fmtTime(g.buildLeft(n.id))}` : waits ? `fehlt: ${resName(g, m.limitRes!)}` : st.level > 0 ? `Level ${st.level} / ${maxL}` : 'nicht gebaut',
      build: order ? order.done / order.total : undefined,
      buildWaiting: order ? !running : undefined,
      warn: waits,
      color: r.color,
      icon: n.icon ?? c.icon,
      ring: g.epochOf(n.id),
      angle: 0,
      tease: !vis,
      badge: vis && [n, ...members(n)].some((m) => g.isVisible(m.id) && !g.state.viewed[m.id]),
      progress: vis && st.level > 0 ? st.level / maxL : undefined,
      ready: vis && [n, ...members(n)].some((m) => g.isVisible(m.id) && g.buyInfo(m.id).ok),
      owned: st.level > 0,
      parent: shownParent(tl, n.id, ids),
    };
  });
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  // Anfangsansicht bis zum äußersten belegten Ring (leere äußere Epochen sind nur gezeichnet)
  const fit = Math.min(g.content.ages.length, Math.max(1, ...items.map((i) => i.ring)));
  // Gezeichnet: Ringe bis eine Epoche über dem äußersten Knoten (dort wächst als Nächstes etwas), höchstens bis jetzt
  const rs = rings(g, Math.max(fit, Math.min(g.state.age, fit + 1), nextLocked === fit + 1 ? nextLocked : 0), fit);
  const t = arrange(items, rs.map((x) => x.n));
  const pendingChoice = (g.choicesOfCat.get(cat) ?? []).some((ch) => g.isVisible(ch.id) && !g.chosen(ch.id));
  const panel = categoryHasPanel(g, c);
  const tree = (
    <RadialTree
      ariaLabel={`Kategorie ${c.name}`}
      center={{ label: c.name, sub: panel && realm !== 'defense' ? 'Übersicht' : 'Vorräte', color: r.color, badge: pendingChoice }}
      onCenter={() => s.select({ kind: 'cat', id: cat })}
      items={t.items}
      radii={t.radii}
      links={tl.links.filter(([a, b]) => ids.has(a) && ids.has(b))}
      rings={rs}
      fitRing={fit}
      zoomOnTap={false}
      selected={s.sel?.kind === 'node' ? s.sel.id : undefined}
      onItem={(id) => s.select({ kind: 'node', id })}
    />
  );
  // Spielerwunsch 0.8.6: Die Wellen-Tafel steht in jeder Verteidigungs-Kategorie direkt über dem Baum (im Blatt
  // hinter der Mitte fand sie niemand)
  // Spielerwunsch 0.9.1: Offene Wahlen (z. B. Heldenklasse) stehen ebenfalls über dem Baum – in einer Kategorie ohne
  // Knoten war die Wahl nur hinter der Mitte zu finden. Ohne Knoten bleibt die Wahl auch nach dem Wählen oben.
  const choices = (g.choicesOfCat.get(cat) ?? []).filter((ch) => g.isVisible(ch.id) && (!g.chosen(ch.id) || !shown.length));
  // Spielerwunsch 0.9.3: Die Wellen-Tafel nahm über dem Verteidigungs-Baum zu viel Platz – sie steht jetzt auf der Karte.
  if (!choices.length) return tree;
  return (
    <div class="catwrap">
      <div class="catwrap-top">
        {choices.map((ch) => <ChoiceCard key={ch.id} id={ch.id} color={r.color} />)}
      </div>
      <div class="catwrap-tree">{tree}</div>
    </div>
  );
}
