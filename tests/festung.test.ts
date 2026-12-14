// Runde 3, Phase 8: Festung und Türme – Turmplätze in drei Reihen, Typ und Spezialisierung je Turm, Munition,
// Richtungen und Abdeckung, Mauern als Schichten, Schaden nach der Welle, Reparatur, Migration v29 → v30.
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { defenders, startBattle, stepBattle } from '../src/engine/combat';
import { afterBattle } from '../src/engine/game/fort';
import { deserialize, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';
import { mapTowerRows } from '../src/data/map';

function fort(age = 1, nodes: Record<string, number> = {}): Game {
  const g = new Game(content);
  g.state.age = age;
  g.state.nodes.d_wall = { tier: 1, level: 1 };
  for (const [id, l] of Object.entries(nodes)) g.state.nodes[id] = { tier: 1, level: l };
  g.recompute();
  return g;
}

describe('Phase 8 – Turmplätze', () => {
  it('drei Reihen mit 8/12/16 Plätzen und festen Kennungen, als Tabs (Kategorien)', () => {
    expect(mapTowerRows.map((r) => [r.ring, r.count])).toEqual([['kern', 8], ['stadt', 12], ['ring', 16]]);
    const g = new Game(content);
    const ids = g.slotNodes().map((n) => n.id);
    expect(ids.length).toBe(36);
    expect(ids.slice(0, 3)).toEqual(['tp_kern_1', 'tp_kern_2', 'tp_kern_3']);
    expect(ids).toContain('tp_stadt_12');
    expect(ids).toContain('tp_ring_16');
    for (const row of content.combat.fort.rows) expect(content.categories.find((c) => c.id === row.cat)?.fortRow).toBe(row.id);
  });

  it('Reihenfolge: Mauer → Turm 1 → Turm 2 (wenn Turm 1 Level 2 hat); Stadt erst nach Kern 7, mittlere Mauer nach Kern 8', () => {
    const g = new Game(content);
    g.state.flags.waveSeen = '1';
    expect(g.isVisible('tp_kern_1')).toBe(false);
    g.state.nodes.d_wall = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('tp_kern_1')).toBe(true);
    g.state.nodes.tp_kern_1 = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('tp_kern_2')).toBe(false);
    g.state.nodes.tp_kern_1 = { tier: 1, level: 2 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('tp_kern_2')).toBe(true);
    const w2 = content.nodes.find((n) => n.id === 'd_wall2')!;
    expect(w2.unlock).toMatchObject({ node: 'tp_kern_8' });
    expect(content.categories.find((c) => c.id === 'def_stadt')!.unlock).toMatchObject({ node: 'tp_kern_7' });
  });

  it('Typ automatisch der stärkste Fernkampfturm; eigene Wahl bleibt; Wechsel verwirft die Spezialisierung', () => {
    const g = fort(3, { tp_kern_1: 3, tw_sling: 1, tw_bow: 1, tw_stone: 1 });
    expect(g.slotType('tp_kern_1')?.id).toBe('bow');
    expect(g.slotPinned('tp_kern_1')).toBe(false);
    expect(g.setSlotType('tp_kern_1', 'sling')).toBe(true);
    expect(g.slotType('tp_kern_1')?.id).toBe('sling');
    // nicht freigeschalteter Typ geht nicht
    expect(g.setSlotType('tp_kern_1', 'cannon')).toBe(false);
    g.state.res.stone = D(1000);
    g.state.res.ropes = D(1000);
    expect(g.buySpec('tp_kern_1', 'heavy')).toBe(true);
    expect(g.slotSpec('tp_kern_1')?.id).toBe('heavy');
    // zweite Spezialisierung am selben Turm nicht möglich
    expect(g.specInfo('tp_kern_1', 'scatter').block).toBe('has');
    g.setSlotType('tp_kern_1', 'bow');
    expect(g.slotSpec('tp_kern_1')).toBeUndefined();
  });

  it('Spezialisierung: zwei ab Level 3, die dritte ab Level 5; bezahlt mit Kettengütern', () => {
    const g = fort(1, { tp_kern_1: 3 });
    g.state.res.logs = D(1000);
    g.state.res.stone = D(1000);
    g.state.res.bones = D(1000);
    g.state.res.ropes = D(1000);
    expect(g.specInfo('tp_kern_1', 'longspear').ok).toBe(true);
    expect(g.specInfo('tp_kern_1', 'stakes').block).toBe('level');
    g.state.nodes.tp_kern_1 = { tier: 1, level: 5 };
    expect(g.specInfo('tp_kern_1', 'stakes').ok).toBe(true);
    const before = g.res('logs').toNumber();
    expect(g.buySpec('tp_kern_1', 'stakes')).toBe(true);
    expect(g.res('logs').toNumber()).toBeLessThan(before);
    expect(defenders(g).find((d) => d.id === 'tp_kern_1')!.slow).toBeCloseTo(0.2);
  });

  it('Langbögen sind ein Ausbau des Bogenturms ab Epoche 5, das Trebuchet bleibt', () => {
    expect(content.nodes.find((n) => n.id === 'tw_bow_long')).toBeTruthy();
    expect(content.combat.towers.find((t) => t.id === 'trebuchet')).toBeTruthy();
    expect(content.combat.towers.length).toBeGreaterThanOrEqual(19);
  });
});

describe('Phase 8 – Munition', () => {
  it('wird beim Wellenstart verbraucht; fehlt sie, schießt der Turm mit 50 %', () => {
    const g = fort(1, { tp_kern_1: 1 });
    expect(g.ammoNeed()).toEqual({ logs: 2 });
    g.state.res.logs = D(10);
    const full = defenders(g).find((d) => d.id === 'tp_kern_1')!.dps;
    const b = startBattle(g, 1);
    expect(g.res('logs').toNumber()).toBe(8);
    expect(b.ammoShort).toBeUndefined();
    g.state.res.logs = D(0);
    const b2 = startBattle(g, 1);
    expect(b2.ammoShort).toEqual({ logs: 2 });
    expect(defenders(g, true, 1, false, b2.ammo).find((d) => d.id === 'tp_kern_1')!.dps).toBeCloseTo(full * g.balance.fort.noAmmo);
  });
});

describe('Phase 8 – Richtung und Abdeckung', () => {
  it('Epoche 1–2 eine Seite (Süden), ab Epoche 3 alle Seiten', () => {
    const g = fort(1);
    expect(g.waveDirs()).toEqual([180]);
    g.state.age = 2;
    expect(g.waveDirs()).toEqual([180]);
    g.state.age = 3;
    expect(g.waveDirs().length).toBe(4);
  });

  it('Türme auf der angegriffenen Seite decken voll, gegenüber nur zu einem Viertel', () => {
    const g = fort(1);
    expect(g.coverMean(180)).toBe(1);
    expect(g.coverMean(0)).toBe(0.25);
  });
});

describe('Phase 8 – Mauern als Schichten', () => {
  it('fällt die äußere Mauer, laufen die Gegner zur nächsten weiter', () => {
    const g = fort(3, { d_wall2: 1, tp_kern_1: 1 });
    const walls = g.fortWalls();
    expect(walls.map((w) => w.node)).toEqual(['d_wall2', 'd_wall']);
    const b = startBattle(g, 5);
    expect(b.front).toBe(0);
    b.walls![0].hp = 0.001;
    b.enemies = [{ ...b.enemies[0], hp: 1e9, max: 1e9, dist: 0, dmg: 10, spawnAt: 0, range: 0, flying: false, traits: [] }];
    const res = stepBattle(g, b, 1);
    expect(res).toBeNull();
    expect(b.front).toBe(1);
    expect(b.enemies[0].dist).toBeGreaterThan(0);
  });
});

describe('Phase 8 – Schaden und Reparatur', () => {
  it('nach einer Niederlage: Mauer, Türme und Gebäude beschädigt (Zufall über den gespeicherten Startwert)', () => {
    const run = () => {
      const g = fort(1, { tp_kern_1: 1, gatherer: 2, hunter: 2, lumberjack: 2 });
      const b = startBattle(g, 1);
      b.walls![0].hp = 0;
      return { g, out: afterBattle(g, b, false) };
    };
    const a = run();
    const ids = a.out.map((d) => d.id);
    expect(ids).toContain('d_wall');
    expect(ids).toContain('tp_kern_1');
    expect(ids.some((id) => ['gatherer', 'hunter', 'lumberjack'].includes(id))).toBe(true);
    // gleicher Startwert → gleiche Plünderung
    expect(run().out.map((d) => d.id)).toEqual(ids);
    expect(a.g.state.fort.dmg.d_wall).toBeLessThanOrEqual(a.g.balance.fort.wallMaxDmg);
  });

  it('beschädigte Gebäude produzieren weniger, beschädigte Türme schießen schwächer', () => {
    const g = fort(1, { tp_kern_1: 1 });
    const dps = defenders(g).find((d) => d.id === 'tp_kern_1')!.dps;
    g.state.fort.dmg.tp_kern_1 = 0.5;
    expect(defenders(g).find((d) => d.id === 'tp_kern_1')!.dps).toBeCloseTo(dps * 0.5);
    g.state.fort.dmg.tp_kern_1 = 1;
    expect(defenders(g).some((d) => d.id === 'tp_kern_1')).toBe(false);
  });

  it('Reparatur kostet etwa 30 % × Schaden, dauert und läuft über die Bauschlange', () => {
    const g = fort(1, { tp_kern_1: 2 });
    g.state.fort.dmg.tp_kern_1 = 1;
    const info = g.repairInfo('tp_kern_1')!;
    expect(info).toBeTruthy();
    // Kosten: 30 % der Kosten des aktuellen Levels (aufgerundet)
    expect(info.cost.logs.toNumber()).toBeGreaterThan(0);
    for (const r of Object.keys(info.cost)) g.state.res[r] = D(10000);
    expect(info.sec).toBeGreaterThan(0);
    expect(g.repair('tp_kern_1')).toBe(true);
    expect(g.state.build.queue.some((o) => o.id === 'tp_kern_1' && o.repair)).toBe(true);
    expect(g.node('tp_kern_1').level).toBe(2);
    g.finishBuilds();
    expect(g.dmgOf('tp_kern_1')).toBe(0);
    expect(g.node('tp_kern_1').level).toBe(2);
  });

  it('kleine Schäden bessern sich zwischen den Wellen von selbst aus (Ausbesserung)', () => {
    const g = fort(1, { d_repair: 1 });
    g.state.fort.dmg.d_wall = 0.1;
    g.simulate(600);
    expect(g.dmgOf('d_wall')).toBeLessThan(0.1);
  });
});

describe('Phase 8 – Spielstand v30', () => {
  it('v29 → v30: alte Türme stehen auf Kern-Plätzen mit ihrem Typ, alte Spezialisierungen entfallen, Ladetest', () => {
    const g = new Game(content);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 29;
    delete raw.fort;
    raw.nodes = { ...raw.nodes, d_wall: { tier: 1, level: 2 }, tw_wood: { tier: 1, level: 4 }, tw_bow: { tier: 1, level: 7 } };
    raw.flags['choice:spec_wood'] = 'damage';
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(31); // 0.13.0: die Kette läuft weiter bis v31
    expect(s.nodes.tp_kern_1).toMatchObject({ level: 4 });
    expect(s.nodes.tp_kern_2).toMatchObject({ level: 5 });
    expect(s.fort.slots.tp_kern_1.type).toBe('wood');
    expect(s.fort.slots.tp_kern_2.type).toBe('bow');
    expect(s.flags['choice:spec_wood']).toBeUndefined();
    const h = new Game(content, s);
    h.simulate(60);
    expect(defenders(h).some((d) => d.id === 'tp_kern_2')).toBe(true);
    expect(deserialize(serialize(h.state), content).fort.slots.tp_kern_1.type).toBe('wood');
  });

  it('Prestige setzt die Festung zurück', () => {
    const g = fort(4, { tp_kern_1: 3 });
    g.state.fort.dmg.d_wall = 0.4;
    g.state.fort.slots.tp_kern_1 = { type: 'wood' };
    g.state.waves.best = 60;
    g.prestige();
    expect(g.state.fort.slots).toEqual({});
    expect(g.state.fort.dmg).toEqual({});
  });
});
