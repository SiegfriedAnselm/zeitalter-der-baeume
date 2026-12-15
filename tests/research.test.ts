import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { deserialize, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function bronze(): Game {
  const g = new Game(content);
  g.state.age = 3; // Runde 3: Bronzezeit = Epoche 3
  g.recompute();
  g.checkDiscoveries(true);
  return g;
}

describe('Forschung', () => {
  it('Reich Wissen erscheint mit der Bronzezeit', () => {
    const g = new Game(content);
    expect(g.isVisible('knowledge')).toBe(false);
    expect(bronze().isVisible('knowledge')).toBe(true);
  });

  it('kostet Wissen sofort und braucht Zeit', () => {
    // Verflechtung: Bronzezeit-Forschungen dauern 15–45 min (VERFLECHTUNG.md 3), Bonus höchstens +10 %
    const w = content.research.find((r) => r.id === 'writing')!;
    const g = bronze();
    g.state.res.knowledge = D(100);
    expect(g.queueResearch('writing')).toBe(true);
    expect(g.res('knowledge').toNumber()).toBe(100 - w.knowledge);
    // Runde 3, Phase 4: alle Forschungszeiten × balance.research.timeMult (Spieltest 0.8.0: länger)
    const T = w.time * content.balance.research.timeMult;
    g.simulate(T - 30);
    expect(g.isResearched('writing')).toBe(false);
    g.simulate(31);
    expect(g.isResearched('writing')).toBe(true);
    expect(g.state.flags['research:writing']).toBe('1');
    expect(g.stats['prod%:knowledge']).toBeCloseTo(0.1);
  });

  it('Voraussetzungen: Kalender erst nach Schrift', () => {
    const g = bronze();
    expect(g.isVisible('calendar')).toBe(false);
    expect(g.isTeased('calendar')).toBe(true);
    g.state.research.done.writing = 1;
    g.recompute();
    expect(g.isVisible('calendar')).toBe(true);
  });

  it('Heureka halbiert die Zeit', () => {
    const g = bronze();
    g.state.research.done.trapping = 0;
    g.recompute();
    const t = content.research.find((r) => r.id === 'archery')!.time * content.balance.research.timeMult;
    expect(g.researchTime('archery')).toBe(t);
    g.state.stats.kills = D(100);
    g.checkDiscoveries(false);
    expect(g.state.research.eureka.archery).toBeDefined();
    expect(g.researchTime('archery')).toBe(t / 2);
    expect(g.drainEvents().some((e) => e.type === 'eureka')).toBe(true);
  });

  it('Warteschlange: begrenzt, Abbruch erstattet Wissen', () => {
    // Bogenschießen braucht seit der Verflechtung Fallenstellen (Urwissen)
    // Runde 3, Phase 4: 1 aktive + 1 wartende Forschung (vorher 3 Plätze)
    const g = bronze();
    g.state.research.done.trapping = 0;
    g.recompute();
    g.state.res.knowledge = D(1000);
    for (const id of ['writing', 'pottery']) expect(g.queueResearch(id)).toBe(true);
    expect(g.researchInfo('archery').why).toBe('full');
    const before = g.res('knowledge').toNumber();
    const pot = content.research.find((r) => r.id === 'pottery')!;
    expect(g.cancelResearch('pottery')).toBe(true);
    expect(g.res('knowledge').toNumber()).toBe(before + pot.knowledge);
    expect(g.queueResearch('archery')).toBe(true);
    const time = (id: string) => content.research.find((r) => r.id === id)!.time * content.balance.research.timeMult;
    g.simulate(time('writing') + time('archery'));
    expect(g.isResearched('writing')).toBe(true);
    expect(g.isResearched('archery')).toBe(true);
  });

  // Runde 3, Phase 4 (UMBAU-PLAN 2.5): Der Aufstieg braucht keine bestimmte Forschung mehr („nicht alles erforschen
  // nötig“); die Jungsteinzeit verlangt stattdessen Forschungs-Level als Meilenstein.
  it('Zeitalter-Aufstieg: Forschung zählt über den Meilenstein (Forschungs-Level), keine Pflicht-Forschung', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.recompute();
    const item = g.ageInfo().milestone.find((x) => x.kind === 'cond' && typeof x.cond === 'object' && 'researchLevels' in x.cond)!;
    expect(item.ok).toBe(false);
    for (const id of ['firemaking', 'toolmaking', 'knots', 'trapping']) g.state.research.done[id] = 0;
    g.state.research.level = { firemaking: 3, toolmaking: 2, knots: 2, trapping: 1 };
    expect(g.researchLevelSum()).toBe(8);
    expect(g.ageInfo().milestone.find((x) => x.kind === 'cond' && typeof x.cond === 'object' && 'researchLevels' in x.cond)!.ok).toBe(true);
    // Runde 3, Phase 5: auch der Aufstieg in Epoche 4 hat jetzt einen Meilenstein (Energie + haltbare Nahrung), ohne Forschung
    g.state.age = 3;
    g.recompute();
    expect(g.ageInfo().milestone.some((x) => x.kind === 'cond' && typeof x.cond === 'object' && 'researchLevels' in x.cond)).toBe(false);
    // Runde 3, Phase 6: Epoche 5 verlangt ein Heer und Träger (Soldaten, Schwertkämpfer, Träger) – ebenfalls ohne Forschung
    g.state.age = 4;
    g.recompute();
    expect(g.ageInfo().milestone.some((x) => x.kind === 'cond' && typeof x.cond === 'object' && 'researchLevels' in x.cond)).toBe(false);
    // Runde 3, Phase 10: Epoche 6 verlangt Teamjobs und Reiter, Epoche 7 Bücher-Forschung und Aufklärung – ohne Pflicht-Forschung
    g.state.age = 5;
    g.recompute();
    expect(g.ageInfo().milestone.map((x) => (x.kind === 'cond' ? x.cond : null))).toEqual([{ teams: 4 }, { soldiers: 10, cls: 'cavalry' }]);
    g.state.age = 6;
    g.recompute();
    expect(g.ageInfo().milestone.some((x) => x.kind === 'cond' && typeof x.cond === 'object' && 'researchLevels' in x.cond)).toBe(false);
    g.state.age = 7;
    g.recompute();
    expect(g.ageInfo().milestone).toEqual([]);
  });

  it('Forschungsstand übersteht Speichern', () => {
    const g = bronze();
    g.state.res.knowledge = D(100);
    g.queueResearch('writing');
    g.simulate(30);
    const g2 = new Game(content, deserialize(serialize(g.state), content));
    expect(g2.state.research.queue).toEqual(['writing']);
    expect(g2.state.research.progress).toBeCloseTo(30);
  });
});

describe('Glaube, Kultur und späte Zeitalter', () => {
  it('Glaube & Kultur ab Antike, Wunder mit Stufenobergrenze', () => {
    const g = new Game(content);
    g.state.age = 4;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('faith')).toBe(true);
    expect(g.isVisible('w_pyramid')).toBe(true);
    expect(g.isVisible('w_cathedral')).toBe(false);
    g.state.nodes.w_pyramid = { tier: 1, level: 5 };
    expect(g.buyInfo('w_pyramid').block?.kind).toBe('max');
  });

  it('Jedes späte Zeitalter öffnet eine neue Rohstoff-Kette', () => {
    for (const [age, cat] of [[4, 'marble'], [5, 'steel'], [6, 'printing'], [7, 'industry'], [8, 'oil'], [9, 'future']] as const) {
      const g = new Game(content);
      g.state.age = age;
      g.recompute();
      expect(g.isVisible(cat), cat).toBe(true);
      const first = g.nodesOfCat.get(cat)![0];
      expect(g.isVisible(first.id), first.id).toBe(true);
      // Erstes Gebäude kostet nur Rohstoffe, die es schon gibt (nicht das eigene Produkt)
      const outs = first.effects.flatMap((e) => (e.type === 'produce' ? [e.res] : e.type === 'convert' ? Object.keys(e.output) : []));
      expect(Object.keys(g.buyInfo(first.id).cost).some((r) => outs.includes(r))).toBe(false);
    }
  });

  // Runde 3, Phase 2.8: Stufen sind eigene Knoten je Epoche – die Linie endet mit der Stufe der Epoche 9 (früher
  // unendlich weiter); die letzte Stufe ist teuer und wird nach Level 5 nicht mehr weiter gekauft
  it('Die letzte Stufe gehört zur Epoche 9 und ist teuer (früher: unendlich weiter)', () => {
    const g = new Game(content);
    g.state.age = 9;
    const list = g.stagesOf.get('forester')!;
    const last = list[list.length - 1];
    expect(last.ring).toBe(9);
    g.setStage('forester', list.length, 4);
    g.recompute();
    const info = g.buyInfo(last.id);
    expect(info.block?.kind).not.toBe('age');
    expect(Object.values(info.cost)[0].gt(1e6)).toBe(true);
    g.setStage('forester', list.length, 5);
    expect(g.buyInfo(last.id).block).toEqual({ kind: 'max' });
  });
});
