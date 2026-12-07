import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { heroStats } from '../src/engine/combat';
import { D } from '../src/engine/num';

describe('Held', () => {
  it('Klassenwahl ist am Anfang sichtbar, Angriff erst danach', () => {
    const g = new Game(content);
    expect(g.isVisible('hero_class')).toBe(true);
    expect(g.isVisible('heroClass')).toBe(true);
    expect(g.isVisible('hero_attack')).toBe(false);
    expect(g.choose('heroClass', 'melee')).toBe(true);
    expect(g.isVisible('hero_attack')).toBe(true);
    expect(g.isVisible('h_power')).toBe(true);
    expect(g.isVisible('g_weapon_m')).toBe(true);
    expect(g.isVisible('g_weapon_r')).toBe(false);
  });

  it('Klassenabhängige Knoten: Nahkampf sieht Flächenschlag, Fernkampf Durchschuss', () => {
    const m = new Game(content);
    m.choose('heroClass', 'melee');
    m.state.nodes.h_power = { tier: 1, level: 3 };
    m.recompute();
    expect(m.isVisible('h_cleave')).toBe(true);
    expect(m.isVisible('h_pierce')).toBe(false);
    expect(m.isTeased('h_pierce')).toBe(false);
    const r = new Game(content);
    r.choose('heroClass', 'ranged');
    r.state.nodes.h_power = { tier: 1, level: 3 };
    r.recompute();
    expect(r.isVisible('h_pierce')).toBe(true);
    expect(r.isVisible('h_cleave')).toBe(false);
  });

  it('Kampfwerte: Schlagstärke und Klasse wirken', () => {
    const g = new Game(content);
    const base = heroStats(g, content.combat.hero);
    g.choose('heroClass', 'melee');
    g.state.nodes.h_power = { tier: 1, level: 2 }; // 5 × 1,5 = +7,5 (Level multiplikativ)
    g.recompute();
    const h = heroStats(g, content.combat.hero);
    expect(h.atk).toBeCloseTo(base.atk + 4 + 7.5);
    expect(h.hp).toBeGreaterThan(base.hp);
    expect(h.antiAir).toBe(false);
  });

  it('Aktive Fähigkeit mit Abklingzeit', () => {
    const g = new Game(content);
    g.choose('heroClass', 'ranged');
    g.state.nodes.a_rain = { tier: 1, level: 1 };
    g.recompute();
    const before = heroStats(g, content.combat.hero).targets;
    // Runde 3, Phase 2.5: nur während einer laufenden Welle
    expect(g.activateAbility('a_rain')).toBe(false);
    g.state.waves.battle = { wave: 1 } as any;
    expect(g.activateAbility('a_rain')).toBe(true);
    g.state.waves.battle = null;
    expect(heroStats(g, content.combat.hero).targets).toBe(before + 4);
    g.simulate(9);
    expect(heroStats(g, content.combat.hero).targets).toBe(before);
    expect(g.activateAbility('a_rain')).toBe(false);
  });

  it('Ausrüstung trägt Stufennamen der Zeitalter', () => {
    const g = new Game(content);
    g.choose('heroClass', 'melee');
    // Runde 3: Stufe T = Epoche T – Stufe II ist die Jungsteinzeit (Steinbeil), Stufe III die Bronzezeit
    // Runde 3, Phase 2.8: Stufen sind eigene Knoten (`<id>_t<T>`) mit dem Stufennamen
    g.setStage('g_weapon_m', 2, 1);
    expect(g.nodeName('g_weapon_m_t2')).toBe('Steinbeil');
    g.setStage('g_weapon_m', 3, 1);
    expect(g.nodeName('g_weapon_m_t3')).toBe('Bronzeschwert');
    expect(g.nodeName('g_weapon_m')).toBe('Keule');
  });

  it('Erster Angriffsknoten kostet Nahrung, nicht Ruhm (vor den Wellen kaufbar)', () => {
    const g = new Game(content);
    g.choose('heroClass', 'melee');
    g.setRes('food', D(100));
    expect(g.buyInfo('h_power').ok).toBe(true);
    expect(Object.keys(g.buyInfo('h_power').cost)).toEqual(['food']);
  });
});
