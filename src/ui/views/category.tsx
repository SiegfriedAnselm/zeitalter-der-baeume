// Ebene 3: Kategorie als radialer Baum mit Epochenringen (Runde 3, Phase 2.7). Jeder Knoten steht im Ring seiner
// Epoche, an seinem Elternknoten (liefert eine Zutat / Vorgänger in der Kette / Kopf der Einheit / Mitte).
// Antippen eines Knotens öffnet das Knoten-Blatt, die Mitte das Kategorie-Blatt (Bestände, Engpass, Tafeln).
import { useEffect, useRef } from 'preact/hooks';
import type { Id } from '../../engine/types';
import { RadialTree, type RFlow, type RItem, type RPort } from '../RadialTree';
import { useStore } from '../store';
import { ResearchList, ResearchQueue } from '../research';
import { resName } from '../describe';
import { fmtTime } from '../../engine/num';
import { centerTip, rings } from './common';
import { arrange, nodeParents, shownParent } from './tree';
import { categoryHasPanel } from '../sheets/category';
import { ChoiceCard } from './hero';
import { ProfessionTreeView } from './professions';
import { EnergyStrip } from '../energy';
import { Icon } from '../icons';
import { FortTabs } from '../fort';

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
      sub: !vis ? undefined : st.off ? 'abgelöst' : order ? `${order.repair ? 'Reparatur' : running ? 'baut' : 'wartet'}${order.repair ? '' : ` L${order.level}`} · ${fmtTime(g.buildLeft(n.id))}` : waits ? `fehlt: ${resName(g, m.limitRes!)}` : n.towerSlot && st.level > 0 ? `${g.slotType(n.id)?.name ?? 'Turm'} · L${st.level}${g.dmgOf(n.id) >= 0.01 ? ` · ${Math.round(g.dmgOf(n.id) * 100)} % kaputt` : ''}` : st.level > 0 ? `Level ${st.level} / ${maxL}${g.dmgOf(n.id) >= 0.01 ? ` · ${Math.round(g.dmgOf(n.id) * 100)} % kaputt` : ''}` : 'nicht gebaut',
      build: order ? order.done / order.total : undefined,
      buildWaiting: order ? !running : undefined,
      warn: waits || (st.level > 0 && g.dmgOf(n.id) >= 0.2),
      color: r.color,
      icon: n.icon ?? c.icon,
      ring: g.epochOf(n.id),
      angle: 0,
      tease: !vis,
      badge: vis && [n, ...members(n)].some((m) => g.isVisible(m.id) && !g.state.viewed[m.id]),
      progress: vis && st.level > 0 ? st.level / maxL : undefined,
      ready: vis && !st.off && [n, ...members(n)].some((m) => g.isVisible(m.id) && g.buyInfo(m.id).ok),
      owned: st.level > 0,
      retired: vis && !!st.off,
      parent: shownParent(tl, n.id, ids),
    };
  });
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  // Anfangsansicht bis zum äußersten belegten Ring (leere äußere Epochen sind nur gezeichnet)
  const fit = Math.min(g.content.ages.length, Math.max(1, ...items.map((i) => i.ring)));
  // Gezeichnet: Ringe bis eine Epoche über dem äußersten Knoten (dort wächst als Nächstes etwas), höchstens bis jetzt
  const rs = rings(g, Math.max(fit, Math.min(g.state.age, fit + 1), nextLocked === fit + 1 ? nextLocked : 0), fit);
  const t = arrange(items, rs.map((x) => x.n));
  // Runde 3, Phase 4: Produktionslinien – im Baum zwischen Knoten, in andere Bäume als Anschluss am Rand
  const lineFlows: RFlow[] = [];
  const ports: RPort[] = [];
  if (s.settings.lines !== false && c.layout === 'chain') {
    const seenPort = new Set<string>();
    const word = { run: 'läuft', idle: 'steht', missing: 'fehlt' } as const;
    for (const f of g.flows(cat)) {
      const inFrom = ids.has(f.from);
      const inTo = ids.has(f.to);
      const title = `${g.nodeName(f.from)} → ${g.nodeName(f.to)}: ${resName(g, f.res)} (${word[f.state]})`;
      if (inFrom && inTo) {
        const old = lineFlows.find((x) => x.from === f.from && x.to === f.to);
        if (!old) lineFlows.push({ from: f.from, to: f.to, state: f.state, title });
        else if (f.state === 'missing' || (f.state === 'run' && old.state === 'idle')) old.state = f.state;
        continue;
      }
      const ext = inTo ? f.from : f.to;
      const near = inTo ? f.to : f.from;
      const key = ext + '|' + near;
      if (seenPort.has(key) || ports.length >= 12 || !g.isVisible(ext)) continue;
      seenPort.add(key);
      const ed = g.nodeById.get(ext)!;
      const er = g.realmById.get(g.catById.get(ed.category)!.realm)!;
      ports.push({
        id: ext, near, dir: inTo ? 'in' : 'out', state: f.state,
        label: g.baseName(ext), icon: ed.icon ?? g.catById.get(ed.category)!.icon, color: er.color,
        onTap: () => s.jump({ kind: 'node', id: ext }),
      });
    }
  }
  const pendingChoice = (g.choicesOfCat.get(cat) ?? []).some((ch) => g.isVisible(ch.id) && !g.chosen(ch.id));
  // Runde 3, Phase 6.3: Punkt am Übersicht-Knopf – offene Wahl oder eine Forschung dieser Kategorie ist startbar
  const researchFree = research.some((x) => g.isVisible(x.id) && g.researchInfo(x.id).ok);
  const panel = categoryHasPanel(g, c);
  const overview = panel && realm !== 'defense' ? 'Übersicht' : 'Vorräte';
  const tree = (
    <RadialTree
      ariaLabel={`Kategorie ${c.name}`}
      // Runde 3, Phase 6.3 (Einhandbedienung): Die Mitte geht eine Ebene zurück, die Übersicht hat einen Knopf unten
      center={{ label: c.name, sub: `‹ ${r.name}`, color: r.color }}
      onCenter={() => (s.settings.centerTip || s.setSettings({ centerTip: true }), s.go({ level: 2, realm }))}
      action={{ label: overview, aria: `${overview} ${c.name}`, dot: pendingChoice || researchFree, onClick: () => s.select({ kind: 'cat', id: cat }) }}
      tip={centerTip(s, overview)}
      items={t.items}
      radii={t.radii}
      links={tl.links.filter(([a, b]) => ids.has(a) && ids.has(b))}
      rings={rs}
      fitRing={fit}
      zoomOnTap={false}
      selected={s.sel?.kind === 'node' ? s.sel.id : undefined}
      onItem={(id) => s.select({ kind: 'node', id })}
      flows={lineFlows}
      ports={ports}
    />
  );
  // Spielerwunsch 0.8.6: Die Wellen-Tafel steht in jeder Verteidigungs-Kategorie direkt über dem Baum (im Blatt
  // hinter der Mitte fand sie niemand)
  // Spielerwunsch 0.9.1: Offene Wahlen (z. B. Heldenklasse) stehen ebenfalls über dem Baum – in einer Kategorie ohne
  // Knoten war die Wahl nur hinter der Mitte zu finden. Ohne Knoten bleibt die Wahl auch nach dem Wählen oben.
  const choices = (g.choicesOfCat.get(cat) ?? []).filter((ch) => g.isVisible(ch.id) && (!g.chosen(ch.id) || !shown.length));
  // Spielerwunsch 0.9.3: Die Wellen-Tafel nahm über dem Verteidigungs-Baum zu viel Platz – sie steht jetzt auf der Karte.
  // Runde 3, Phase 5: Energie – kurze Leiste über dem Baum, Antippen öffnet das Verteilen (Kategorie-Blatt)
  const strip = c.energy && g.energyDef(c.energy) && g.state.age >= g.energyDef(c.energy)!.age;
  // Runde 3, Phase 6: Fuhrwesen – Träger, Karren, Straßen und die Lieferung der Gebäude auf einen Blick
  const transport = !!c.transport && g.isVisible(cat);
  // Runde 3, Phase 8: Festungsreihen als Tabs (Kern, Stadt, Ring)
  const fortTabs = !!c.fortRow;
  if (!choices.length && !strip && !transport && !fortTabs) return tree;
  return (
    <div class="catwrap">
      <div class="catwrap-top">
        {fortTabs && <FortTabs cat={cat} />}
        {strip && <EnergyStrip kind={c.energy!} onOpen={() => s.select({ kind: 'cat', id: cat })} />}
        {transport && <TransportStrip />}
        {choices.map((ch) => <ChoiceCard key={ch.id} id={ch.id} color={r.color} />)}
      </div>
      <div class="catwrap-tree">{tree}</div>
    </div>
  );
}

/** Runde 3, Phase 6: Leiste im Fuhrwesen – wie viel kommt bei den Gebäuden an, die Träger brauchen. */
function TransportStrip() {
  const g = useStore().game;
  const l = g.logi;
  const pct = Math.round(l.factor * 100);
  return (
    <div class="en-strip" role="status">
      <span><Icon name="resources" /></span>
      <span>
        <b>Lieferung {pct} %</b>{' '}
        <span class="mute small">
          {l.carriers} Träger · {l.carts} Karren · Straßen +{Math.round(l.roads * 100)} % · {l.demand} Gebäude brauchen Träger
        </span>
      </span>
    </div>
  );
}
