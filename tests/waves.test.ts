import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { defenders, nextBossWave, ownStrength, planWave, waveGroups } from '../src/engine/combat';
import { deserialize, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function ready(): Game {
  const g = new Game(content);
  g.state.stats['made:logs'] = D(60); // Runde 3: erste Welle nach 60 Stämmen (vorher 15 Bretter)
  g.simulate(1);
  return g;
}

describe('Verteidigung und Wellen', () => {
  it('Erste Welle wird angekündigt, startet aber nie von selbst', () => {
    const g = new Game(content);
    g.simulate(5);
    expect(g.state.flags.waveSeen).toBeUndefined();
    const g2 = ready();
    expect(g2.state.flags.waveSeen).toBe('1');
    expect(g2.isVisible('defense')).toBe(true);
    g2.simulate(3600);
    expect(g2.state.waves.battle).toBeNull();
    expect(g2.state.waves.last).toBeNull();
    expect(g2.state.waves.next).toBe(1);
    expect(g2.startWave()).toBe(true);
    expect(g2.state.waves.battle?.wave).toBe(1);
  });

  it('Ohne eingeschaltete Wachglocke startet nach einem Sieg keine weitere Welle', () => {
    const g = ready();
    g.startWave();
    g.simulate(120);
    expect(g.state.waves.last?.won).toBe(true);
    g.simulate(1800);
    expect(g.state.waves.battle).toBeNull();
    expect(g.state.waves.next).toBe(2);
  });

  it('Gegner-Übersicht stimmt mit der Wellenplanung überein', () => {
    const g = ready();
    for (const wave of [1, 7, 10, 23]) {
      const plan = planWave(g, wave);
      const groups = waveGroups(g, wave);
      expect(groups.reduce((s, e) => s + e.count, 0)).toBe(plan.length);
      for (const grp of groups) {
        const one = plan.find((e) => (grp.boss ? e.boss : !e.boss && e.type === grp.type))!;
        expect(grp.hp).toBeCloseTo(Math.abs(one.max));
        expect(grp.dmg).toBeCloseTo(one.dmg);
        expect(grp.flying).toBe(one.flying);
      }
      expect(groups.some((e) => e.boss)).toBe(wave % content.combat.waves.bossEvery === 0);
    }
    expect(nextBossWave(content.combat.waves, 1)).toBe(10);
    expect(nextBossWave(content.combat.waves, 10)).toBe(10);
    expect(nextBossWave(content.combat.waves, 11)).toBe(20);
    const own = ownStrength(g);
    expect(own.heroDps).toBeGreaterThan(0);
    expect(own.wallHp).toBeGreaterThan(0);
  });

  it('Welle 1 ist mit dem Helden allein zu schaffen und bringt Ruhm und Beute', () => {
    const g = ready();
    g.setRes('food', D(10));
    g.startWave();
    g.simulate(120);
    expect(g.state.waves.battle).toBeNull();
    expect(g.state.waves.last?.won).toBe(true);
    expect(g.res('fame').toNumber()).toBeGreaterThan(0);
    expect(g.res('food').toNumber()).toBeGreaterThan(10);
    expect(g.state.waves.next).toBe(2);
  });

  it('Niederlage: Teil der Vorräte geht verloren, Welle bleibt gleich', () => {
    const g = ready();
    g.state.waves.next = 30;
    g.state.res.logs = D(50);
    g.startWave();
    g.simulate(300);
    expect(g.state.waves.last?.won).toBe(false);
    expect(g.res('logs').toNumber()).toBeLessThan(50);
    expect(g.state.waves.next).toBe(30);
  });

  // Runde 3, Phase 2: Wachstum je Welle (balance.waveGrowth, flacher als ×1,15) und Sprung je Epoche getrennt
  it('Stärke wächst um balance.waveGrowth je Welle und einmal je Epoche um waveAgeJump, Boss alle 10 Wellen', () => {
    const g = ready();
    const b = content.balance;
    expect(b.waveGrowth).toBeLessThan(1.15);
    const w1 = planWave(g, 1)[0];
    const w2 = planWave(g, 2)[0];
    expect(w2.max / w1.max).toBeCloseTo(b.waveGrowth);
    g.state.age = 2;
    const w1b = planWave(g, 1)[0];
    expect(w1b.max / w1.max).toBeCloseTo(b.waveAgeJump);
    g.state.age = 1;
    expect(planWave(g, 10).some((e) => e.boss)).toBe(true);
    expect(planWave(g, 9).some((e) => e.boss)).toBe(false);
  });

  it('Fliegende Gegner ab Bronzezeit; Nahkampf-Held trifft sie nicht, Holzturm schon', () => {
    const g = ready();
    // Runde 3, Phase 7: je Welle nur eine Auswahl der Arten (reihum) – geprüft über mehrere Wellen statt nur Welle 8
    const anyFlying = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i).some((w) => planWave(g, w).some((e) => e.flying));
    expect(anyFlying(1, 20)).toBe(false);
    g.state.age = 2;
    expect(anyFlying(20, 60)).toBe(false); // Runde 3: Flieger erst ab der Bronzezeit = Epoche 3
    g.state.age = 3;
    expect(anyFlying(60, 66)).toBe(true);
    g.choose('heroClass', 'melee');
    // Runde 3, Phase 8: der Holzturm steht auf einem Turmplatz
    g.state.nodes.tw_wood = { tier: 1, level: 1 };
    g.state.nodes.d_wall = { tier: 1, level: 1 };
    g.state.nodes.tp_kern_1 = { tier: 1, level: 1 };
    g.recompute();
    const d = defenders(g);
    expect(d.find((x) => x.id === 'hero')!.antiAir).toBe(false);
    expect(d.find((x) => x.id === 'tp_kern_1')!.antiAir).toBe(true);
  });

  // Runde 3, Phase 8 (AS B.5): Die Spezialisierung je Turmtyp (Wahl ab Level 2) ist abgelöst durch die Spezialisierung
  // je einzelnem Turm ab Level 3 – gleiche Aussage: erscheint erst ab einem Level und wirkt.
  it('Turm-Spezialisierung erscheint ab Level 3 und wirkt', () => {
    const g = ready();
    g.state.nodes.d_wall = { tier: 1, level: 1 };
    g.state.nodes.tp_kern_1 = { tier: 1, level: 2 };
    g.state.res.logs = D(1000);
    g.state.res.ropes = D(1000);
    g.recompute();
    expect(g.specInfo('tp_kern_1', 'double').block).toBe('level');
    g.state.nodes.tp_kern_1 = { tier: 1, level: 3 };
    g.recompute();
    const before = defenders(g).find((x) => x.id === 'tp_kern_1')!.targets;
    expect(g.buySpec('tp_kern_1', 'double')).toBe(true);
    expect(defenders(g).find((x) => x.id === 'tp_kern_1')!.targets).toBe(before + 1);
  });

  it('Wachglocke schaltet Auto-Wellen frei', () => {
    const g = ready();
    expect(g.canAutoWave()).toBe(false);
    g.state.nodes.d_bell = { tier: 1, level: 1 };
    g.recompute();
    g.setAutoWaves(true);
    g.state.waves.restUntil = 0;
    g.simulate(1);
    expect(g.state.waves.battle).not.toBeNull();
  });

  it('Prognose verändert den Spielstand nicht', () => {
    const g = ready();
    const before = serialize(g.state);
    const p = g.predictWave();
    expect(p.won).toBe(true);
    expect(serialize(g.state)).toBe(before);
  });

  it('Laufender Kampf übersteht Speichern und Laden', () => {
    const g = ready();
    g.startWave();
    g.simulate(5);
    const g2 = new Game(content, deserialize(serialize(g.state), content));
    expect(g2.state.waves.battle?.wave).toBe(1);
    g2.simulate(120);
    expect(g2.state.waves.last?.won).toBe(true);
  });
});
