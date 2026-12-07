// Ebene 1: Dorf mit den Reichen als radialer Baum.
import { RadialTree, type RItem } from '../RadialTree';
import { useStore } from '../store';
import { realmHasNew, levelsIn, rings } from './common';
import { arrange } from './tree';

export function VillageView() {
  const s = useStore();
  const g = s.game;
  const realms = g.content.realms;
  const items: RItem[] = [];
  realms.forEach((r) => {
    const vis = g.isVisible(r.id);
    const tease = !vis && g.isTeased(r.id);
    if (!vis && !tease) return;
    const cats = g.catsOfRealm.get(r.id) ?? [];
    const lv = levelsIn(g, cats.flatMap((c) => g.nodesOfCat.get(c.id) ?? []));
    items.push({
      id: r.id,
      label: r.name,
      sub: vis ? (lv ? `${lv} Level` : r.desc.split(',')[0]) : undefined,
      color: r.color,
      icon: r.icon,
      ring: r.ring,
      angle: 0, // Runde 3, Phase 2.7: aus der Anordnung (Ring der Epoche, ohne Überlappung)
      tease,
      badge: vis && realmHasNew(g, r.id),
    });
  });
  const age = g.content.ages.find((a) => a.n === g.state.age);
  const nextLocked = g.content.ages.find((x) => x.n === g.state.age + 1)?.locked ? g.state.age + 1 : 0;
  const fit = Math.min(g.content.ages.length, Math.max(2, g.state.age, nextLocked, ...items.map((i) => i.ring)));
  const ai = g.ageInfo();
  const rs = rings(g, fit, fit);
  const t = arrange(items, rs.map((r) => r.n));
  return (
    <RadialTree
      ariaLabel="Dorf mit seinen Reichen"
      center={{ label: 'Dorf', sub: age?.name, color: age?.color ?? '#8a7a64', badge: ai.ok }}
      onCenter={() => s.select({ kind: 'village' })}
      items={t.items}
      radii={t.radii}
      rings={rs}
      fitRing={fit}
      onItem={(id) => s.go({ level: 2, realm: id })}
    />
  );
}
