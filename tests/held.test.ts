// Runde 3, Phase 9: Aufklärung in Stufen (Versorgung, Ausfall, Spanne) und Held (Ausdauer, Rolle, Schmuck, Edelsteine,
// Sockel, Ultimates), Spielstand v30 → v31.
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { defenders, scoutReport } from '../src/engine/combat';
import { deserialize, newState, serialize, SAVE_VERSION } from '../src/engine/state';
import { D } from '../src/engine/num';

function game(age = 1): Game {
  const g = new Game(content);
  g.state.age = age;
  g.state.stats['made:logs'] = D(60);
  g.simulate(1);
  return g;
}

describe('Phase 9 – Aufklärung in Stufen', () => {
  it('die höchste versorgte Stufe wirkt und verbraucht; fehlt die Versorgung, sinkt die Stufe', () => {
    const g = game(3);
    g.state.nodes.sc_post = { tier: 1, level: 2 };
    g.state.nodes.sc_scouts = { tier: 1, level: 1 };
    g.recompute();
    g.state.res.berries = D(50);
    g.state.res.saltmeat = D(5);
    g.simulate(2);
    expect(g.scoutStage().stage).toBe(2);
    const before = g.res('saltmeat').toNumber();
    g.state.res.saltmeat = D(before);
    g.simulate(60);
    // Späher brauchen 0,3 Pökelfleisch je Minute
    const use = content.nodes.find((n) => n.id === 'sc_scouts')!.scout!.upkeep.saltmeat;
    expect(before - g.res('saltmeat').toNumber()).toBeGreaterThan(use * 0.5);
    // Pökelfleisch weg → zurück auf Stufe 1 (Wachposten, Nahrung)
    g.state.res.saltmeat = D(0);
    g.simulate(2);
    expect(g.scoutStage().stage).toBe(1);
    expect(g.state.log.some((l) => l.text.startsWith('Aufklärung sinkt auf Stufe 1'))).toBe(true);
    // Nahrung auch weg → keine Aufklärung, die Vorschau sagt nur „eine Welle kommt“
    g.state.res.berries = D(0);
    g.state.res.meat = D(0);
    g.simulate(1);
    expect(g.scoutStage().stage).toBe(0);
    expect(scoutReport(g).current.groups).toBeNull();
    expect(scoutReport(g).current.range).toBeUndefined();
  });

  it('Aufsteigen braucht Vorrat für eine Minute (kein Flackern bei knapper Versorgung)', () => {
    const g = game(3);
    g.state.nodes.sc_post = { tier: 1, level: 2 };
    g.state.nodes.sc_scouts = { tier: 1, level: 1 };
    g.recompute();
    g.state.res.berries = D(50);
    g.state.res.saltmeat = D(0.1); // reicht für 20 s, nicht für eine Minute
    g.simulate(2);
    expect(g.scoutStage().stage).toBe(1);
  });

  it('Schätzungen sind fest: dieselbe Welle sieht bei jedem Ansehen gleich aus', () => {
    const g = game(3);
    g.state.nodes.sc_post = { tier: 1, level: 1 };
    g.state.scout.stage = 1;
    g.recompute();
    g.state.waves.next = 30;
    const a = JSON.stringify(scoutReport(g).current);
    expect(JSON.stringify(scoutReport(g).current)).toBe(a);
    const back = new Game(content);
    back.state = deserialize(serialize(g.state), content);
    back.recompute();
    expect(JSON.stringify(scoutReport(back).current)).toBe(a);
  });
});

describe('Phase 9 – Held', () => {
  it('Ausdauer sinkt im Kampf und füllt sich danach; leer = 70 %, Boni höchstens 90 %', () => {
    const g = game(1);
    expect(g.staminaFactor()).toBe(1);
    g.state.hero.stamina = 0;
    expect(g.staminaFactor()).toBeCloseTo(0.7);
    g.stats['hero.stamina'] = 0.5;
    expect(g.staminaFloor()).toBeCloseTo(0.9);
    g.stats['hero.stamina'] = 0;
    // im Kampf: Leistung des Helden sinkt mit der Ausdauer
    g.state.hero.stamina = 1;
    const full = defenders(g).find((d) => d.id === 'hero')!.dps;
    g.state.hero.stamina = 0;
    expect(defenders(g).find((d) => d.id === 'hero')!.dps).toBeCloseTo(full * 0.7);
    // Pause: füllt sich wieder
    g.simulate(600);
    expect(g.state.hero.stamina).toBe(1);
    // Welle: sinkt
    g.state.flags.waveSeen = '1';
    g.state.waves.next = 1;
    g.startWave();
    g.simulate(5);
    if (g.state.waves.battle) expect(g.state.hero.stamina).toBeLessThan(1);
  });

  it('Nahkampf hält Gegner auf und trifft Fernkämpfer und Belagerung stärker; Fernkampf hat das nicht', () => {
    const g = game(1);
    expect(defenders(g).find((d) => d.id === 'hero')!.slow).toBe(0);
    g.state.flags['choice:heroClass'] = 'melee';
    g.recompute();
    let h = defenders(g).find((d) => d.id === 'hero')!;
    expect(h.slow).toBe(content.balance.hero.meleeSlow);
    expect(h.bonus).toEqual(content.balance.hero.meleeBonus);
    g.state.flags['choice:heroClass'] = 'ranged';
    g.recompute();
    h = defenders(g).find((d) => d.id === 'hero')!;
    expect(h.slow).toBe(0);
    expect(h.antiAir).toBe(true);
    expect(h.detect).toBeGreaterThan(0);
  });

  it('Schmuck: jedes Level würfelt einen Bonus (fester Zufall); Neuwürfeln kostet Ruhm', () => {
    const g = game(1);
    g.state.flags['choice:heroClass'] = 'melee';
    g.finishLevel('g_trinket', 1, 1, true);
    g.finishLevel('g_trinket', 1, 2, true);
    const rolls = g.state.hero.rolls.g_trinket;
    expect(rolls.length).toBe(2);
    const pool = content.nodes.find((n) => n.id === 'g_trinket')!.jewel!.pool;
    for (const r of rolls) {
      const p = pool.find((x) => x.key === r.key)!;
      expect(p).toBeDefined();
      expect(r.value).toBeGreaterThanOrEqual(p.amount * 0.5 - 1e-9);
      expect(r.value).toBeLessThanOrEqual(p.amount * 1.5 + 1e-9);
    }
    // wirkt in den Kennzahlen
    g.recompute();
    const key = rolls[0].key;
    const sum = rolls.filter((r) => r.key === key).reduce((a, r) => a + r.value, 0);
    expect(g.stats[key]).toBeGreaterThanOrEqual(sum - 1e-9);
    // gleicher Startwert → gleiche Würfe
    const h = game(1);
    h.state.flags['choice:heroClass'] = 'melee';
    h.finishLevel('g_trinket', 1, 1, true);
    h.finishLevel('g_trinket', 1, 2, true);
    expect(h.state.hero.rolls.g_trinket).toEqual(rolls);
    // Neuwürfeln: ohne Ruhm nicht, mit Ruhm neue Werte
    g.state.res.fame = D(0);
    expect(g.reroll('g_trinket')).toBe(false);
    const cost = g.rerollInfo('g_trinket').cost.fame.toNumber();
    expect(cost).toBeGreaterThan(0);
    g.state.res.fame = D(cost);
    const old = JSON.stringify(rolls);
    expect(g.reroll('g_trinket')).toBe(true);
    expect(g.res('fame').toNumber()).toBe(0);
    expect(g.state.hero.rolls.g_trinket.length).toBe(2);
    expect(JSON.stringify(g.state.hero.rolls.g_trinket)).not.toBe(old);
  });

  it('Edelsteine: Boss sicher, Sockel Schwert 2 / Bogen 1 / Rüstung 2, wirken in den Kennzahlen', () => {
    const sock = (id: string) => content.nodes.find((n) => n.id === id)!.sockets;
    expect([sock('g_weapon_m'), sock('g_weapon_r'), sock('g_armor')]).toEqual([2, 1, 2]);
    const g = game(1);
    g.state.flags['choice:heroClass'] = 'melee';
    g.state.nodes.g_weapon_m = { tier: 1, level: 1 };
    g.recompute();
    expect(g.socketParts()).toEqual(['g_weapon_m']);
    for (let i = 0; i < 3; i++) g.state.hero.gems.push({ kind: 'ruby', value: 0.1 });
    expect(g.socketGem('g_weapon_m', 0)).toBe(true);
    expect(g.socketGem('g_weapon_m', 0)).toBe(true);
    expect(g.socketGem('g_weapon_m', 0)).toBe(false); // nur zwei Sockel
    expect(g.state.hero.gems.length).toBe(1);
    const ruby = content.combat.gems.find((x) => x.id === 'ruby')!;
    expect(g.stats[ruby.key]).toBeGreaterThanOrEqual(0.2 - 1e-9);
    expect(g.unsocketGem('g_weapon_m', 0)).toBe(true);
    expect(g.state.hero.gems.length).toBe(2);
    // Bosswelle → sicher ein Edelstein
    const b = game(1);
    b.state.flags['choice:heroClass'] = 'melee';
    b.state.nodes.g_weapon_m = { tier: 1, level: 1 };
    b.state.flags.waveSeen = '1';
    b.state.waves.next = 10;
    b.recompute();
    b.startWave();
    b.endBattle(true);
    expect(b.state.waves.last?.boss).toBe(true);
    expect(b.state.waves.last?.gem).toBeDefined();
    expect(b.state.hero.gems.length).toBe(1);
  });

  it('Ultimates je Klasse an Welle 60, 200 und 420; Fähigkeiten sind teurer und klingen länger ab', () => {
    const ults = content.nodes.filter((n) => n.id.startsWith('ult_') && (n.stage ?? 1) === 1);
    expect(ults.length).toBe(6);
    const waves = (cls: string) =>
      ults
        .filter((n) => JSON.stringify(n.unlock).includes(`"eq":"${cls}"`))
        .map((n) => (n.unlock as any).all.find((c: any) => c.wave).wave)
        .sort((a: number, b: number) => a - b);
    expect(waves('melee')).toEqual([60, 200, 420]);
    expect(waves('ranged')).toEqual([60, 200, 420]);
    expect(content.balance.abilityCooldownMult).toBe(4);
    const g = game(1);
    g.state.flags['choice:heroClass'] = 'melee';
    g.state.waves.best = 59;
    g.recompute();
    g.checkDiscoveries(true);
    expect(['hidden', 'locked']).toContain(g.buyInfo('ult_titan').block?.kind);
    g.state.waves.best = 60;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('ult_titan')).toBe(true);
    expect(['hidden', 'locked']).not.toContain(g.buyInfo('ult_titan').block?.kind);
    expect(g.isVisible('ult_volley')).toBe(false); // andere Klasse
  });

  it('Felder für KI-Hilfe und Ausrichtung sind vorbereitet, Prestige setzt den Helden zurück', () => {
    const s = newState(content);
    expect(s.hero).toMatchObject({ stamina: 1, rolls: {}, gems: [], sockets: {} });
    expect(s.scout.stage).toBe(0);
    const g = game(1);
    g.state.hero.gems.push({ kind: 'ruby', value: 1 });
    g.state.hero.ai = { trust: 0.5 };
    g.state.age = 5;
    g.state.res.fame = D(1e6);
    expect(g.prestigeInfo().ok).toBe(true);
    g.prestige();
    expect(g.state.hero.gems).toEqual([]);
    expect(g.state.hero.ai).toBeUndefined();
  });
});

describe('Phase 9 – Spielstand v31', () => {
  it('v30 → v31: Spähtrupp wird Wachposten, Kundschafter und Kriegsrat werden Späher; Held und Aufklärung neu; Ladetest', () => {
    const g = new Game(content);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 30;
    delete raw.scout;
    delete raw.hero;
    raw.age = 3;
    raw.nodes = { ...raw.nodes, sc_scout: { tier: 1, level: 2 }, sc_ranger: { tier: 1, level: 3 }, sc_council_t2: { tier: 2, level: 1 } };
    const s = deserialize(JSON.stringify(raw), content);
    expect(SAVE_VERSION).toBe(31);
    expect(s.version).toBe(31);
    expect(s.nodes.sc_post).toMatchObject({ level: 2 });
    expect(s.nodes.sc_scouts).toMatchObject({ level: 4 });
    expect(Object.keys(s.nodes).some((k) => /^sc_(scout|ranger|council)(_t\d+)?$/.test(k))).toBe(false);
    expect(s.scout.stage).toBe(0);
    expect(s.hero).toMatchObject({ stamina: 1, gems: [], sockets: {} });
    // in der Jungsteinzeit: alles wird Wachposten (Späher gibt es erst ab Epoche 3)
    raw.age = 2;
    const s2 = deserialize(JSON.stringify(raw), content);
    expect(s2.nodes.sc_post).toMatchObject({ level: 5 });
    expect(s2.nodes.sc_scouts).toBeUndefined();
    // Ladetest: das Spiel läuft weiter
    const h = new Game(content);
    h.state = s;
    h.recompute();
    h.simulate(60);
    expect(h.state.version).toBe(31);
  });
});
