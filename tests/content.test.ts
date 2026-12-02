import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { validateContent } from '../src/engine/validate';
import { Game } from '../src/engine/game';

describe('Spieldaten', () => {
  it('sind gültig (IDs eindeutig, Verweise vorhanden)', () => {
    expect(validateContent(content)).toEqual([]);
  });

  it('Neues Spiel: nur Dorf, Rohstoffe und Held sichtbar, nur Förster', () => {
    const g = new Game(content);
    const visibleRealms = content.realms.filter((r) => g.isVisible(r.id)).map((r) => r.id);
    expect(visibleRealms.sort()).toEqual(['hero', 'resources']);
    const visibleNodes = content.nodes.filter((n) => g.isVisible(n.id)).map((n) => n.id);
    expect(visibleNodes).toEqual(['forester']);
  });
});

describe('Navigation: Andeutungen', () => {
  it('Nächstes Reich nach den sichtbaren ist als ??? angedeutet', () => {
    const g = new Game(content);
    const teased = content.realms.filter((r) => g.isTeased(r.id)).map((r) => r.id);
    expect(teased).toEqual(['economy']);
  });
});

describe('Kosten passen in die Lager', () => {
  it('Stufe I jedes Knotens ist auf Level 1 mit Grundlager + ausgebautem Lager bezahlbar', async () => {
    const { content } = await import('../src/data');
    const { Game } = await import('../src/engine/game');
    // Alle Lagerknoten auf Stufe I Level 5: so viel Platz hat man spätestens, wenn ein Zeitalter läuft.
    const g = new Game(content);
    for (const n of content.nodes) if (n.effects.some((e) => e.type === 'storage')) g.state.nodes[n.id] = { tier: 1, level: 5 };
    g.recompute();
    const bad: string[] = [];
    for (const n of content.nodes) {
      const cost = n.cost.tiers[0];
      for (const [r, v] of Object.entries(cost)) {
        const cap = g.cap(r);
        if (cap && cap.lt(v * 1.6 ** 2)) bad.push(`${n.id}: ${v} ${r} (L3) > Lager ${cap}`);
      }
    }
    for (const a of content.ages) for (const [r, v] of Object.entries(a.cost)) {
      const cap = g.cap(r);
      if (cap && cap.lt(v)) bad.push(`Zeitalter ${a.n}: ${v} ${r} > Lager ${cap}`);
    }
    expect(bad).toEqual([]);
  });
});
