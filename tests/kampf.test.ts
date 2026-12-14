// Runde 3, Phase 7: Kampf mit Schadensarten, Rüstungen, Konter-Dreieck, Eigenschaften, Prüfungen, Verschleiß,
// Feldküche, Kampftempo und Kampfbericht.
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import {
  damageFactor, defenders, enemyPool, planWave, startBattle, stepBattle, waveStrength, waveTrial, type EnemyState,
} from '../src/engine/combat';
import { feedArmy, wearGear } from '../src/engine/army';
import { parseRaw, runMigrations, serialize, SAVE_VERSION } from '../src/engine/state';
import { validateContent } from '../src/engine/validate';
import { D } from '../src/engine/num';

const c = content.combat;

function ready(age = 1): Game {
  const g = new Game(content);
  g.state.stats['made:logs'] = D(60);
  g.simulate(1);
  g.state.age = age;
  g.recompute();
  return g;
}

const foe = (armor: string, cls = 'foot', traits: string[] = []) => ({ armor, cls, traits });
const def = (dmgType: string, extra: Partial<{ cls: string; bonus: Record<string, number>; ranged: boolean; armorPen: number }> = {}) => ({
  dmgType, ranged: false, armorPen: 0, ...extra,
});

describe('Phase 7 – Schadensformel (AS B.6)', () => {
  it('Rüstungsfaktor aus der Tabelle (AS B.2)', () => {
    expect(damageFactor(c, def('pierce'), foe('none'))).toBe(1);
    expect(damageFactor(c, def('pierce'), foe('chain'))).toBe(0.5);
    expect(damageFactor(c, def('pierce'), foe('plate'))).toBe(0.3);
    expect(damageFactor(c, def('blunt'), foe('wood'))).toBe(1.2);
    expect(damageFactor(c, def('fire'), foe('wood'))).toBe(1.5);
    expect(damageFactor(c, def('pierce'), foe('steel'))).toBeCloseTo(0.1);
    expect(damageFactor(c, def('energy'), foe('shieldgen'))).toBeCloseTo(0.3);
  });

  it('Immunität = 0 (feuerfest, EMP-geschützt), andere Schadensarten wirken', () => {
    expect(damageFactor(c, def('fire'), foe('leather', 'foot', ['fireproof']))).toBe(0);
    expect(damageFactor(c, def('slash'), foe('leather', 'foot', ['fireproof']))).toBeCloseTo(0.9);
    expect(damageFactor(c, def('electro'), foe('shieldgen', 'siege', ['emp']))).toBe(0);
  });

  it('Konter-Dreieck: Lanzenträger gegen Reiter +150 %, gegen Fußvolk schwach; Reiter gegen Fernkämpfer +100 %', () => {
    expect(damageFactor(c, def('pierce', { cls: 'spear' }), foe('none', 'cavalry'))).toBeCloseTo(2.5);
    expect(damageFactor(c, def('pierce', { cls: 'spear' }), foe('none', 'foot'))).toBeCloseTo(0.5);
    expect(damageFactor(c, def('slash', { cls: 'cavalry' }), foe('none', 'ranged'))).toBeCloseTo(2);
    expect(damageFactor(c, def('slash', { cls: 'foot' }), foe('none', 'spear'))).toBeCloseTo(1.5);
    // Speerstellung des Holzturms (eigener Bonus) gegen Reiter
    expect(damageFactor(c, def('pierce', { bonus: { cavalry: 1 } }), foe('none', 'cavalry'))).toBeCloseTo(2);
  });

  it('Schild hält die Hälfte des Fernkampfs ab, Nahkampf und Explosion gehen durch', () => {
    const shield = foe('none', 'foot', ['shield']);
    expect(damageFactor(c, def('pierce', { ranged: true }), shield)).toBeCloseTo(0.5);
    expect(damageFactor(c, def('pierce'), shield)).toBe(1);
    expect(damageFactor(c, def('explosion', { ranged: true }), shield)).toBe(1);
  });

  it('Rüstungsdurchschlag hebt den Faktor Richtung 100 %', () => {
    expect(damageFactor(c, def('pierce', { armorPen: 0.5 }), foe('chain'))).toBeCloseTo(0.75);
  });

  it('Mindestschaden: auch gegen Stahl mindestens minDps je Sekunde, gegen Immunität nichts', () => {
    const g = ready(8);
    const b = startBattle(g, 600);
    const tank: EnemyState = {
      type: 'x', name: 'x', hp: 1e6, max: 1e6, dist: 1, speed: 0, dmg: 0, armor: 'steel', cls: 'siege', traits: [], range: 0,
      hitAt: -9, flying: false, boss: false, spawnAt: 0, slow: 0,
    };
    b.enemies = [tank, { ...tank, traits: ['emp'], armor: 'none' }];
    const before = tank.hp;
    stepBattle(g, b, 1);
    expect(before - tank.hp).toBeGreaterThanOrEqual(c.waves.minDps * 0.999);
  });

  it('Inhaltsprüfung kennt alle Schadensarten, Rüstungen, Klassen und Eigenschaften', () => {
    expect(validateContent(content).filter((e) => /Schadensart|Rüstung|Klasse|Eigenschaft/.test(e))).toEqual([]);
  });
});

describe('Phase 7 – Gegner und Wellen-Aufbau (AS B.7)', () => {
  it('jede Epoche bringt mindestens einen neuen Gegnertyp', () => {
    for (let age = 1; age <= 10; age++) expect(c.enemies.some((e) => e.fromAge === age), `Epoche ${age}`).toBe(true);
  });

  it('Urzeit und Jungsteinzeit ohne Rüstung außer Leder, ab Epoche 3 Kette', () => {
    const armorsAt = (age: number) => {
      const g = ready(age);
      const out = new Set<string>();
      for (let w = 1; w <= 40; w++) for (const e of planWave(g, w)) out.add(e.armor);
      return out;
    };
    expect([...armorsAt(1)]).toEqual(['none']);
    expect([...armorsAt(2)].every((a) => a === 'none' || a === 'leather')).toBe(true);
    expect(armorsAt(3).has('chain')).toBe(true);
  });

  it('Gegner mit Immunität oder Tarnung tauchen nie allein auf', () => {
    for (let age = 5; age <= 10; age++) {
      const g = ready(age);
      const hard = (e: EnemyState) => e.traits.some((t) => !!c.traits[t].immune?.length || !!c.traits[t].camo);
      for (let w = 1; w <= 120; w++) {
        const plan = planWave(g, w).filter((e) => !e.boss);
        if (plan.some(hard)) expect(plan.some((e) => !hard(e)), `Epoche ${age}, Welle ${w}`).toBe(true);
      }
    }
  });

  it('Klassen je Welle: Epoche 1–2 eine Art, 3–4 zwei, ab 5 drei (ohne Prüfung)', () => {
    const kinds = (age: number, wave: number) => new Set(planWave(ready(age), wave).filter((e) => !e.boss).map((e) => e.type)).size;
    expect(kinds(1, 7)).toBe(1);
    expect(kinds(3, 63)).toBeLessThanOrEqual(2);
    expect(kinds(5, 203)).toBeLessThanOrEqual(4); // drei + ggf. eine gewöhnliche zu einer immunen
  });

  it('ab Epoche 6 jede fünfte Welle eine Prüfung (nie mit Boss), vorher nie', () => {
    expect(waveTrial(ready(5), 215)).toBeNull();
    const g = ready(6);
    expect(waveTrial(g, 310)).toBeNull(); // Boss-Welle
    const t = waveTrial(g, 315)!;
    expect(t).not.toBeNull();
    const plan = planWave(g, 315);
    const match = plan.filter((e) => (t.def.cls && e.cls === t.def.cls) || (t.def.trait && e.traits.includes(t.def.trait)));
    expect(match.length / plan.length).toBeGreaterThan(0.4);
    expect(startBattle(g, 315).log[0]).toContain('Prüfung');
  });

  it('Schwarm: ein Platz in der Welle bringt mehrere schwache Gegner', () => {
    const g = ready(7);
    const mob = c.enemies.find((e) => e.id === 'mob')!;
    let wave = 420;
    while (!planWave(g, wave).some((e) => e.type === 'mob')) wave++;
    const one = planWave(g, wave).find((e) => e.type === 'mob')!;
    expect(one.max).toBeCloseTo((mob.hp * waveStrength(g, wave) * c.waves.swarmHp) / c.traits.swarm.swarm!);
  });

  it('Wachstum: Epoche 1–2 wie bisher, ab Epoche 3 flacher je Welle (balance.waveGrowthAge)', () => {
    const b = content.balance;
    const g = ready(1);
    expect(waveStrength(g, 2, 1) / waveStrength(g, 1, 1)).toBeCloseTo(b.waveGrowth);
    expect(waveStrength(g, 41, 2) / waveStrength(g, 40, 2)).toBeCloseTo(b.waveGrowth);
    expect(waveStrength(g, 61, 3) / waveStrength(g, 60, 3)).toBeCloseTo(b.waveGrowthAge![3]);
    expect(waveStrength(g, 151, 4) / waveStrength(g, 150, 4)).toBeLessThan(b.waveGrowth);
    // Epochensprung: dieselbe Welle in der nächsten Epoche ist um waveAgeJump stärker (Epoche 1 → 2)
    expect(waveStrength(g, 10, 2) / waveStrength(g, 10, 1)).toBeCloseTo(b.waveAgeJump);
  });
});

describe('Phase 7 – Eigenschaften im Kampf', () => {
  const lone = (_g: Game, e: Partial<EnemyState>): EnemyState => ({
    type: 'x', name: 'x', hp: 50, max: 50, dist: 60, speed: 0, dmg: 0, armor: 'none', cls: 'foot', traits: [], range: 0,
    hitAt: -9, flying: false, boss: false, spawnAt: 0, slow: 0, ...e,
  });

  it('Getarnte trifft niemand, bis sie ganz nah sind (ohne Erkennung)', () => {
    const g = ready(6);
    // Runde 3, Phase 8: Ein Turm braucht einen Turmplatz; der Platz nimmt automatisch den stärksten Typ (Bogen)
    g.state.nodes.tw_bow = { tier: 1, level: 3 };
    g.state.nodes.d_wall = { tier: 1, level: 1 };
    g.state.nodes.tp_kern_1 = { tier: 1, level: 3 };
    g.recompute();
    expect(g.slotType('tp_kern_1')?.id).toBe('bow');
    expect(defenders(g).some((d) => d.id === 'tp_kern_1')).toBe(true);
    const b = startBattle(g, 300);
    const e = lone(g, { traits: ['camo'], dist: 40 });
    b.enemies = [e];
    stepBattle(g, b, 1);
    expect(e.hp).toBe(50);
    e.dist = c.waves.camoReveal;
    stepBattle(g, b, 1);
    expect(e.hp).toBeLessThan(50);
  });

  it('Zerfall: ein besiegter Sappeur teilt sich', () => {
    const g = ready(7);
    const b = startBattle(g, 420);
    b.enemies = [lone(g, { traits: ['split'], hp: 0.001, max: 50, dist: 1 })];
    b.total = 1;
    stepBattle(g, b, 0.1);
    expect(b.total).toBe(1 + c.traits.split.split!);
    expect(b.enemies.filter((e) => e.hp > 0).length).toBe(c.traits.split.split!);
    expect(b.enemies.slice(1).every((e) => !e.traits.includes('split'))).toBe(true);
  });

  it('Regeneration: wer nicht getroffen wird, heilt sich', () => {
    const g = ready(6);
    const b = startBattle(g, 300);
    const e = lone(g, { traits: ['regen'], hp: 20, max: 50, dist: 99 });
    b.enemies = [e];
    b.t = 10;
    stepBattle(g, b, 1);
    expect(e.hp).toBeGreaterThan(20);
  });

  it('Kampfbericht: Schaden je Schadensart und was an der Rüstung abprallt', () => {
    const g = ready(3);
    g.state.waves.next = 62;
    for (let w = 62; w < 80; w++) {
      if (planWave(g, w).some((e) => e.armor !== 'none')) {
        g.state.waves.next = w;
        break;
      }
    }
    g.startWave();
    g.resolveWave();
    const last = g.state.waves.last!;
    expect(Object.values(last.dealt ?? {}).reduce((a, v) => a + v, 0)).toBeGreaterThan(0);
    expect(Object.values(last.blocked ?? {}).reduce((a, v) => a + v, 0)).toBeGreaterThan(0);
  });
});

describe('Phase 7 – Verschleiß, Feldküche, Tempo', () => {
  it('nach einer Welle verschleißt Ausrüstung: Ersatz aus dem Lager, sonst kämpfen sie einfach', () => {
    const g = ready(4);
    g.state.army.units.sword = { plain: 0, geared: 40 };
    const gear = content.combat.units.find((u) => u.id === 'sword')!.train!.gear;
    for (const r of Object.keys(gear)) g.state.res[r] = D(1000);
    const w = wearGear(g, true);
    const n = Math.floor(40 * content.balance.army.gearWear);
    for (const [r, v] of Object.entries(gear)) expect(w.worn[r]).toBe(v * n);
    expect(g.state.army.units.sword.geared).toBe(40);
    for (const r of Object.keys(gear)) g.state.res[r] = D(0);
    const lost = wearGear(g, false);
    expect(lost.unequipped).toBeGreaterThan(0);
    expect(g.state.army.units.sword.plain).toBe(lost.unequipped);
  });

  it('Feldküche: Soldaten essen nur während einer Welle; ohne Nahrung kämpfen sie hungrig', () => {
    const g = ready(2);
    g.state.army.units.club = { plain: 30, geared: 0 };
    g.setRes('food', D(50));
    const before = g.res('food').toNumber();
    g.simulate(60);
    expect(g.res('food').toNumber()).toBeGreaterThanOrEqual(before - 1); // kein Unterhalt außerhalb der Wellen
    const fed = feedArmy(g, 60);
    expect(fed.eaten).toBeCloseTo(30 * content.balance.army.battleFood, 5);
    expect(fed.hungry).toBe(false);
    for (const r of Object.keys(g.state.res)) if (g.resById.get(r)?.pool === 'food') g.state.res[r] = D(0);
    expect(feedArmy(g, 60).hungry).toBe(true);
    const full = defenders(g).find((d) => d.id === 'u:club')!.dps;
    expect(defenders(g, true, 1, true).find((d) => d.id === 'u:club')!.dps).toBeCloseTo(full * content.balance.army.hungryAtk);
  });

  it('Kampftempo ×2 und Sofort-Auswerten', () => {
    const g = ready(1);
    g.startWave();
    g.setWaveSpeed(2);
    g.tick(1);
    expect(g.state.waves.battle!.t).toBeCloseTo(2, 5);
    expect(g.resolveWave()).toBe(true);
    expect(g.state.waves.battle).toBeNull();
    expect(g.state.waves.last?.won).toBe(true);
    expect(g.resolveWave()).toBe(false);
  });

  it('Fähigkeiten laufen in Kampfzeit ab – Tempo ×2 und Sofort-Auswerten verlängern sie nicht (Prüfung Phase 7)', () => {
    const g = ready(3);
    g.state.nodes.a_charge = { tier: 1, level: 1 };
    g.recompute();
    g.state.waves.next = 70;
    g.startWave();
    g.setWaveSpeed(2);
    expect(g.activateAbility('a_charge')).toBe(true);
    g.tick(3); // 6 Kampfsekunden
    expect(g.isAbilityActive('a_charge')).toBe(true);
    g.tick(1.5); // 9 Kampfsekunden > 8 s Dauer
    expect(g.isAbilityActive('a_charge')).toBe(false);
    // Sofort auswerten: eine neue Fähigkeit endet nach ihrer Dauer, auch ohne dass Spielzeit vergeht
    g.state.abilities = {};
    g.setWaveSpeed(1);
    expect(g.activateAbility('a_charge')).toBe(true);
    g.resolveWave();
    expect(g.isAbilityActive('a_charge')).toBe(false);
  });

  it('Hunger: Prognose rechnet mit der Feldküche, Kampfbericht meldet hungrige Soldaten auch ohne Nahrung', () => {
    const g = ready(2);
    g.state.army.units.club = { plain: 40, geared: 0 };
    g.recompute();
    g.state.waves.next = 40;
    const fed = g.predictWave();
    for (const r of Object.keys(g.state.res)) if (g.resById.get(r)?.pool === 'food') g.state.res[r] = D(0);
    g.predictCache = null;
    const hungry = g.predictWave();
    expect(hungry.killed / hungry.total <= fed.killed / fed.total).toBe(true);
    expect(hungry.t >= fed.t || !hungry.won).toBe(true);
    g.startWave();
    g.resolveWave();
    expect(g.state.waves.last!.eaten).toBe(0);
    expect(g.state.waves.last!.hungry).toBe(true);
  });

  it('Spielstand v28 → v29: laufende Welle wird abgebrochen, Welle bleibt', () => {
    const g = ready(1);
    g.startWave();
    const s = JSON.parse(serialize(g.state));
    s.version = 28;
    s.waves.battle.enemies.forEach((e: any) => {
      e.armor = 0;
      delete e.cls;
      delete e.traits;
    });
    const m = runMigrations(parseRaw(JSON.stringify(s)), content);
    expect(m.version).toBe(SAVE_VERSION);
    expect(m.waves.battle).toBeNull();
    expect(m.waves.next).toBe(1);
    expect(m.waves.restUntil).toBe(0);
  });
});

describe('Phase 7 – Einheiten', () => {
  it('jede Einheit hat Klasse und Schadensart; es gibt Lanzenträger, Reiter und Fernkämpfer', () => {
    for (const u of c.units) {
      expect(c.classes[u.cls], u.id).toBeTruthy();
      expect(c.dmgTypes[u.dmg], u.id).toBeTruthy();
    }
    for (const k of ['foot', 'spear', 'cavalry', 'ranged', 'siege']) expect(c.units.some((u) => u.cls === k), k).toBe(true);
  });

  it('Gegnerarten der Epoche: Urzeit nur Fußvolk, Fernkämpfer, Wölfe', () => {
    const g = ready(1);
    expect(enemyPool(g, 20).map((e) => e.id).sort()).toEqual(['fast', 'normal', 'thrower']);
  });
});
