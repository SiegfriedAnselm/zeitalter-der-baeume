// Ebene 2: Reich als radialer Baum seiner Kategorien.
import type { Id } from '../../engine/types';
import { Icon } from '../icons';
import { RadialTree, type RItem } from '../RadialTree';
import { useStore } from '../store';
import { catHasNew, levelsIn, rings, spread, interleaveRings } from './common';

export function RealmView({ realm }: { realm: Id }) {
  const s = useStore();
  const g = s.game;
  const r = g.realmById.get(realm)!;
  const cats = g.catsOfRealm.get(realm) ?? [];
  const items: RItem[] = [];
  // Gleichmäßig über die Kategorien der schon erreichten Zeitalter verteilt (Plätze ändern sich nur beim
  // Aufstieg, wenn ohnehin ein neuer Ring erscheint), Abstand nach Zeitalter-Ring.
  const placed = interleaveRings(cats.filter((c) => c.ring <= g.state.age || g.isVisible(c.id)));
  placed.forEach((c, i) => {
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
      angle: spread(i, Math.max(2, placed.length)),
      tease,
      badge: vis && catHasNew(g, c.id),
    });
  });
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
  return (
    <RadialTree
      ariaLabel={`Reich ${r.name}`}
      center={{ label: r.name, sub: r.desc.split(',')[0], color: r.color }}
      onCenter={() => s.go({ level: 1 })}
      items={items}
      rings={rings(g, fit)}
      fitRing={fit}
      onItem={(id) => s.go({ level: 3, realm, cat: id })}
    />
  );
}
