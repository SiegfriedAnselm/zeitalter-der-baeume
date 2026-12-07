// Runde 3, Phase 3.5: Hilfe überall – Herkunft je Rohstoff, fehlende Kosten mit Sprung zur Quelle
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { sourceErrors } from '../src/engine/validate';
import type { Content } from '../src/engine/types';

/** Spiel in Epoche `age` mit allem, was bis dahin gebaut sein kann (Stufe I jeder Linie auf Level 1). */
function advanced(age: number): Game {
  const g = new Game(content);
  g.state.age = age;
  for (const n of content.nodes) if ((n.stage ?? 1) === 1 && g.epochOf(n.id) <= age && !n.ability) g.state.nodes[n.id] = { tier: 1, level: 1 };
  for (const r of content.research) if (r.ring <= age) { g.state.research.done[r.id] = 0; g.state.flags['research:' + r.id] = '1'; }
  for (const r of content.resources) g.state.stats['made:' + r.id] = D(1);
  g.state.flags.waveSeen = '1';
  g.recompute();
  g.checkDiscoveries(true);
  return g;
}

describe('Herkunft je Rohstoff (sourcesOf)', () => {
  it('jeder Rohstoff der Epochen 1–4 hat mindestens eine Quelle (Inhaltsprüfung)', () => {
    expect(sourceErrors(content, 4)).toEqual([]);
    // Die Prüfung schlägt an, wenn eine Quelle fehlt
    const broken: Content = {
      ...content,
      nodes: content.nodes.map((n) => ({ ...n, effects: n.effects.filter((e) => !(e.type === 'convert' && e.output.planks)) })),
      recipes: undefined,
    };
    expect(sourceErrors(broken, 4)).toContain('Rohstoff planks: keine Quelle (Epoche 1–4)');
  });

  it('abgeleitet aus Rezepten, Nebenprodukten, Sorten, Beute, Ruhm und Prestige', () => {
    const g = new Game(content);
    const kinds = (r: string) => g.sourcesOf(r).map((s) => s.kind);
    expect(g.sourcesOf('logs')[0]).toMatchObject({ kind: 'make', node: 'lumberjack', visible: true });
    expect(kinds('bones')).toContain('byproduct');
    expect(kinds('food')).toContain('pool');
    expect(kinds('food')).toContain('loot');
    expect(kinds('fame')).toEqual(['fame']);
    expect(kinds('legacy')).toEqual(['prestige']);
    expect(g.sourcesOf('knowledge')[0]).toMatchObject({ kind: 'make', node: 'campfire', epoch: 1 });
  });

  it('nächstliegende zuerst: laufende vor sichtbaren vor gesperrten', () => {
    const g = advanced(3);
    const s = g.sourcesOf('knowledge');
    expect(s[0].active).toBe(true);
    for (let i = 1; i < s.length; i++) {
      const r = (x: (typeof s)[number]) => (x.active ? 0 : x.visible ? 1 : 2);
      expect(r(s[i])).toBeGreaterThanOrEqual(r(s[i - 1]));
    }
  });

  it('kein Teaser über die nächste Epoche hinaus', () => {
    for (const age of [1, 2, 3]) {
      const g = advanced(age);
      for (const r of content.resources)
        for (const s of g.sourcesOf(r.id)) {
          const reach = g.sourceReach(s);
          if (reach === 'next') expect(s.epoch, `${r.id}`).toBeLessThanOrEqual(age + 1);
          if (!s.visible && s.epoch > age + 1) expect(reach, `${r.id}`).toBe('later');
        }
    }
    // Beispiel: In der Urzeit sind Bretter (Sägewerk, Jungsteinzeit) „nächste Epoche“, Kupfer (Bronzezeit) nur „später“
    const g = new Game(content);
    expect(g.sourceReach(g.sourcesOf('planks')[0])).toBe('next');
    expect(g.sourcesOf('copper').every((s) => g.sourceReach(s) === 'later')).toBe(true);
  });
});

describe('Fehlende Kosten', () => {
  it('Liste mit Menge und Quelle; der Sprung landet auf einem sichtbaren Knoten', () => {
    const g = advanced(2);
    g.setRes('planks', D(10));
    g.setRes('logs', D(5));
    const ms = g.missingCosts({ planks: D(130), logs: D(1) });
    expect(ms).toHaveLength(1);
    expect(ms[0].res).toBe('planks');
    expect(ms[0].missing.toNumber()).toBe(120);
    expect(ms[0].source).toMatchObject({ kind: 'make', node: 'sawmill' });
    expect(g.isVisible(ms[0].source!.node!)).toBe(true);
  });

  it('für alle Knotenkosten bis Epoche 3: die erste Quelle eines fehlenden Guts ist sichtbar, wenn es eine sichtbare gibt', () => {
    const g = advanced(3);
    for (const r of content.resources) g.setRes(r.id, D(0));
    for (const n of content.nodes) {
      if (!g.isVisible(n.id)) continue;
      const info = g.buyInfo(n.id);
      for (const m of g.missingCosts(info.cost)) {
        const all = g.sourcesOf(m.res);
        if (all.some((s) => s.visible && s.node)) {
          expect(m.source?.visible, `${n.id}: ${m.res}`).toBe(true);
          if (m.source?.node) expect(g.isVisible(m.source.node), `${n.id}: ${m.res} → ${m.source.node}`).toBe(true);
        }
      }
    }
  });
});
