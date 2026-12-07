// Ebene 2: Reich als radialer Baum seiner Kategorien.
import type { Id } from '../../engine/types';
import { Icon } from '../icons';
import { RadialTree, type RItem } from '../RadialTree';
import { useStore } from '../store';
import { catHasNew, levelsIn, rings } from './common';
import { arrange, catParents, shownParent } from './tree';

export function RealmView({ realm }: { realm: Id }) {
  const s = useStore();
  const g = s.game;
  const r = g.realmById.get(realm)!;
  const cats = g.catsOfRealm.get(realm) ?? [];
  const items: RItem[] = [];
  // Runde 3, Phase 2.7: Kategorien im Ring ihrer Epoche, Eltern = die Kategorie, die eine Zutat liefert (Gilden:
  // die Kettenglieder des Berufs); Anordnung ohne Überlappung aus layout.ts
  const placed = cats.filter((c) => c.ring <= g.state.age || g.isVisible(c.id));
  const tl = catParents(g, placed);
  placed.forEach((c) => {
    const vis = g.isVisible(c.id);
    const tease = !vis && g.isTeased(c.id);
    if (!vis && !tease) return;
    const nodes = g.nodesOfCat.get(c.id) ?? [];
    const lv = levelsIn(g, nodes);
    const rlist = g.researchOfCat.get(c.id) ?? [];
    const rdone = rlist.filter((x) => g.isResearched(x.id)).length;
    items.push({
      id: c.id,
      label: c.name,
      sub: vis ? (rlist.length ? `${rdone} erforscht` : lv ? `${lv} Level` : 'neu') : undefined,
      color: r.color,
      icon: c.icon,
      ring: c.ring,
      angle: 0,
      tease,
      badge: vis && catHasNew(g, c.id),
    });
  });
  const shown = new Set(items.map((i) => i.id));
  for (const it of items) it.parent = shownParent(tl, it.id, shown);
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  const fit = Math.min(g.content.ages.length, Math.max(2, g.state.age, nextLocked, ...items.map((i) => i.ring)));
  if (!items.length) {
    return (
      <div class="cat">
        <h2 style={{ color: r.color }}>{r.name}</h2>
        <p class="mute">{r.desc}</p>
        <div class="goal"><Icon name="question" /><span>Hier ist noch nichts gewachsen. Kümmere dich zuerst um die Rohstoffe.</span></div>
      </div>
    );
  }
  const rs = rings(g, fit, fit);
  const t = arrange(items, rs.map((x) => x.n));
  return (
    <RadialTree
      ariaLabel={`Reich ${r.name}`}
      center={{ label: r.name, sub: r.desc.split(',')[0], color: r.color }}
      onCenter={() => s.go({ level: 1 })}
      items={t.items}
      radii={t.radii}
      rings={rs}
      fitRing={fit}
      onItem={(id) => s.go({ level: 3, realm, cat: id })}
    />
  );
}
