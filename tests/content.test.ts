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
