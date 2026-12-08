import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { armyTotals, defenders, startBattle, stepBattle, unitStats } from '../src/engine/combat';
import { D } from '../src/engine/num';

const club = content.combat.units.find((u) => u.id === 'club')!;

describe('Gebäude und Militär', () => {
  // Runde 3: Bretter gibt es erst in der Jungsteinzeit – das Gebäude-Reich kommt nach 150 Stämmen
  it('Gebäude-Reich erscheint nach 150 Stämmen', () => {
    const g = new Game(content);
    expect(g.isVisible('buildings')).toBe(false);
    g.state.stats['made:logs'] = D(150);
    g.simulate(1);
    expect(g.isVisible('buildings')).toBe(true);
    expect(g.isVisible('b_townhall')).toBe(true);
    expect(g.isVisible('b_barracks')).toBe(false);
  });

  // Runde 3: Kaserne spät in der Urzeit, nach der Palisade auf Level 2 (AS B.3: Krieger und Steinschleuderer)
  it('Kaserne nach der Palisade (Urzeit), Militär-Reich mit der Kaserne', () => {
    const g = new Game(content);
    g.state.stats['made:logs'] = D(150);
    g.recompute();
    g.simulate(1);
    expect(g.isVisible('b_barracks')).toBe(false);
    g.state.nodes.d_wall = { tier: 1, level: 2 };
    g.recompute();
    g.simulate(1);
    expect(g.isVisible('b_barracks')).toBe(true);
    expect(g.isVisible('military')).toBe(false);
    g.state.nodes.b_barracks = { tier: 1, level: 1 };
    g.recompute();
    g.simulate(1);
    expect(g.isVisible('military')).toBe(true);
    expect(g.isVisible('u_club')).toBe(true);
    expect(g.isVisible('u_spear')).toBe(false); // erst Jungsteinzeit
  });

  // Phase 5: Die Truppgröße kommt aus der Ausbildung (tests/phase5.test.ts), nicht mehr aus den Leveln.
  it('Einheit: Truppgröße aus der Ausbildung, Werte einzeln levelbar', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.b_barracks = { tier: 1, level: 1 };
    g.state.nodes.u_club = { tier: 1, level: 2 };
    g.state.army.units.club = { plain: 3, geared: 0 };
    g.recompute();
    const a = unitStats(g, club);
    expect(a.size).toBe(3);
    expect(g.isVisible('u_club_atk')).toBe(true);
    expect(g.isVisible('u_club_def')).toBe(true);
    expect(g.isVisible('u_club_speed')).toBe(false);
    g.state.nodes.u_club_atk = { tier: 1, level: 1 };
    g.recompute();
    // Drill (u_club L2: +20 %) und Angriffs-Knoten (+20 %) addieren sich
    expect(unitStats(g, club).atk).toBeCloseTo((a.atk * 1.4) / 1.2);
  });

  it('Truppen kämpfen mit und fangen Schaden an der Mauer ab', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.flags.waveSeen = '1';
    g.state.nodes.b_barracks = { tier: 1, level: 1 };
    g.state.nodes.u_club = { tier: 1, level: 5 };
    g.state.army.units.club = { plain: 6, geared: 0 };
    g.recompute();
    expect(defenders(g).some((d) => d.id === 'u:club')).toBe(true);
    expect(armyTotals(g).hp).toBeGreaterThan(0);
    // Runde 3, Phase 2: flachere Wellen (×1,08 je Welle, ×1,5 je Epoche) – Welle 17 ist etwa so stark wie früher Welle 12
    // Runde 3, Phase 4: Wellen wachsen nur noch ×1,06 je Welle – Welle 28 ist die erste, die die Keulen noch gewinnen
    // und an der sie Schaden nehmen (Welle 22 ist zu schwach, um die Truppen zu treffen)
    const b = startBattle(g, 28);
    let r = null;
    while (!r) r = stepBattle(g, b, 0.1);
    expect(b.dmgBy['u:club']).toBeGreaterThan(0);
    expect(b.armyHp!).toBeLessThan(b.armyMax!);
  });
});
