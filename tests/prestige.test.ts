import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { deserialize, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function antiquity(): Game {
  const g = new Game(content);
  g.state.age = 4;
  g.state.waves.best = 40;
  g.state.nodes.forester = { tier: 3, level: 5 };
  g.state.nodes.lumberjack = { tier: 2, level: 2 };
  g.state.res.logs = D(300);
  g.state.flags['choice:heroClass'] = 'melee';
  g.state.research.done.writing = 1;
  g.recompute();
  g.checkDiscoveries(true);
  return g;
}

describe('Prestige: Neues Zeitalter der Menschheit', () => {
  it('erst ab Zeitalter 4 möglich', () => {
    const g = new Game(content);
    expect(g.prestigeInfo().ok).toBe(false);
    expect(g.prestige()).toBe(false);
    expect(antiquity().prestigeInfo().ok).toBe(true);
  });

  it('Punkte aus Zeitalter, bester Welle und Leveln', () => {
    const g = antiquity();
    // 15 × 1² + 40 × 0,5 + 17 / 15 → 36
    expect(g.prestigeGain()).toBe(36);
    g.state.age = 6;
    expect(g.prestigeGain()).toBe(15 * 9 + 20 + 1);
  });

  it('setzt alles zurück außer dem Vermächtnis', () => {
    const g = antiquity();
    g.state.res.legacy = D(5);
    g.state.nodes.lg_hands = { tier: 1, level: 2 };
    g.recompute();
    expect(g.prestige()).toBe(true);
    expect(g.state.age).toBe(1);
    expect(g.state.nodes.forester).toBeUndefined();
    expect(g.state.nodes.lg_hands).toEqual({ tier: 1, level: 2 });
    expect(g.res('legacy').toNumber()).toBe(5 + 36);
    expect(g.res('logs').toNumber()).toBe(0);
    expect(g.state.flags['choice:heroClass']).toBeUndefined(); // Klasse neu wählbar
    expect(g.isResearched('writing')).toBe(false);
    expect(g.state.legacy).toEqual({ runs: 1, bestAge: 4, bestWave: 40, earned: 36 });
    expect(g.isVisible('legacy')).toBe(true);
    // Runde 3, Phase 2: neuer Start – Wald steht wieder, Sammler sichtbar (der Förster ist Jungsteinzeit)
    expect(g.state.nodes.forest).toEqual({ tier: 1, level: 1 });
    expect(g.isVisible('gatherer')).toBe(true);
    expect(g.stats['prod%:*']).toBeCloseTo(0.3);
  });

  it('Startboni: Vorräte und späteres Start-Zeitalter', () => {
    const g = antiquity();
    g.state.nodes.lg_supplies = { tier: 1, level: 1 };
    g.state.nodes.lg_age = { tier: 1, level: 2 };
    g.recompute();
    g.prestige();
    expect(g.state.age).toBe(3);
    expect(g.res('logs').toNumber()).toBe(20);
    expect(g.res('food').toNumber()).toBe(30);
  });

  it('Völker: Wahl erst mit dem Vermächtnis-Knoten, je Durchgang neu', () => {
    const g = antiquity();
    expect(g.isVisible('people')).toBe(false);
    g.state.nodes.lg_wander = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.choose('people', 'forest')).toBe(true);
    expect(g.stats['prod%:logs']).toBeCloseTo(0.4);
    g.prestige();
    expect(g.chosen('people')).toBeUndefined();
    expect(g.isVisible('people')).toBe(true);
  });

  it('Meisterschaft verkürzt die Abklingzeit von Fähigkeiten', () => {
    const g = new Game(content);
    g.state.flags['choice:heroClass'] = 'ranged';
    g.state.nodes.a_rain = { tier: 1, level: 1 };
    g.state.nodes.lg_cooldown = { tier: 1, level: 5 };
    g.recompute();
    g.state.waves.battle = { wave: 1 } as any; // Runde 3, Phase 2.5: Fähigkeiten nur in einer Welle
    expect(g.activateAbility('a_rain')).toBe(true);
    const cd = content.nodes.find((n) => n.id === 'a_rain')!.ability!.cooldown * content.balance.abilityCooldownMult;
    expect(g.abilityCooldown('a_rain')).toBeCloseTo(cd * 0.5);
  });

  it('Vermächtnis übersteht Speichern', () => {
    const g = antiquity();
    g.prestige();
    const g2 = new Game(content, deserialize(serialize(g.state), content));
    expect(g2.state.legacy.runs).toBe(1);
    expect(g2.res('legacy').toNumber()).toBe(36);
  });
});
