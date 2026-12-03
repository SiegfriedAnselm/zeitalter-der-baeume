import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { scoutReport, type KnownEnemy } from '../src/engine/combat';
import { deserialize, SAVE_VERSION, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function announced(): Game {
  const g = new Game(content);
  g.state.stats['made:planks'] = D(20);
  g.simulate(1);
  return g;
}

function withScouting(levels: Record<string, number>, tier = 1): Game {
  const g = announced();
  for (const [id, l] of Object.entries(levels)) g.state.nodes[id] = { tier, level: l };
  g.recompute();
  return g;
}

const fields = (e: KnownEnemy) => ['hp', 'dmg', 'speed', 'armor', 'flying'].filter((k) => (e as any)[k] !== undefined);

describe('Phase 2c: Gegner-Wissen nur durch Aufklärung', () => {
  it('ohne Aufklärung: keine Gegnerwerte und keine Prognose in den UI-Daten', () => {
    const g = announced();
    const r = scoutReport(g);
    expect(Object.values(r.known).every((v) => !v)).toBe(true);
    expect(r.current.wave).toBe(1);
    expect(r.current.groups).toBeNull();
    expect(r.next).toBeNull();
    expect(r.boss).toBeNull();
    expect(r.forecast).toBeNull();
    // Bosswellen werden trotzdem als solche angezeigt
    g.state.waves.next = 10;
    expect(scoutReport(g).current.boss).toBe(true);
    expect(JSON.stringify(scoutReport(g))).not.toMatch(/"(hp|dmg|speed|armor|flying|won)"/);
  });

  it('jedes Level schaltet genau das versprochene Wissen frei', () => {
    // Späher L1: Anzahl und Typen
    let r = scoutReport(withScouting({ sc_scout: 1 }));
    expect(r.current.groups!.length).toBeGreaterThan(0);
    expect(r.current.groups!.every((e) => fields(e).length === 0 && e.count > 0 && e.name)).toBe(true);
    expect([r.next, r.boss, r.forecast]).toEqual([null, null, null]);
    // Späher L2: + Leben und Schaden
    r = scoutReport(withScouting({ sc_scout: 2 }));
    expect(r.current.groups!.every((e) => fields(e).join() === 'hp,dmg')).toBe(true);
    // Kundschafter L1: + Tempo, Rüstung, fliegend
    r = scoutReport(withScouting({ sc_scout: 2, sc_ranger: 1 }));
    expect(r.current.groups!.every((e) => fields(e).join() === 'hp,dmg,speed,armor,flying')).toBe(true);
    expect(r.boss).toBeNull();
    // Kundschafter L3: + Boss-Werte
    r = scoutReport(withScouting({ sc_scout: 2, sc_ranger: 3 }));
    expect(r.boss?.wave).toBe(10);
    expect(fields(r.boss!.enemy).join()).toBe('hp,dmg,speed,armor,flying');
    expect(r.next).toBeNull();
    // Kriegsrat L1: + übernächste Welle, noch keine Prognose
    r = scoutReport(withScouting({ sc_scout: 2, sc_ranger: 3, sc_council: 2 }));
    expect(r.next?.wave).toBe(2);
    expect(r.next?.groups?.length).toBeGreaterThan(0);
    expect(r.forecast).toBeNull();
    // Kriegsrat L3: + Sieg-Prognose
    r = scoutReport(withScouting({ sc_scout: 2, sc_ranger: 3, sc_council: 3 }));
    expect(r.forecast?.won).toBe(true);
    expect(Object.values(r.known).every(Boolean)).toBe(true);
  });

  it('höhere Stufen behalten alles Freigeschaltete', () => {
    const r = scoutReport(withScouting({ sc_scout: 1, sc_ranger: 1, sc_council: 1 }, 2));
    expect(Object.values(r.known).every(Boolean)).toBe(true);
  });

  it('jedes Gegner-Wissen hat genau einen Knoten in den Daten', () => {
    const sources: Record<string, number> = {};
    for (const n of content.nodes)
      for (const e of n.effects)
        if (e.type === 'intel') {
          expect(content.combat.intel[e.info], `${n.id}: ${e.info}`).toBeDefined();
          sources[e.info] = (sources[e.info] ?? 0) + 1;
        }
    for (const id of Object.keys(content.combat.intel)) expect(sources[id], id).toBe(1);
  });

  it('Kategorie Aufklärung erscheint mit der ersten angekündigten Welle, Kundschafter und Kriegsrat nacheinander', () => {
    const g = new Game(content);
    expect(g.isVisible('def_scout')).toBe(false);
    const a = announced();
    expect(a.isVisible('def_scout')).toBe(true);
    expect(a.isVisible('sc_scout')).toBe(true);
    expect(a.isVisible('sc_ranger')).toBe(false);
    a.state.nodes.sc_scout = { tier: 1, level: 2 };
    a.recompute();
    a.checkDiscoveries(true);
    expect(a.isVisible('sc_ranger')).toBe(true);
    expect(a.isVisible('sc_council')).toBe(false);
  });

  it('ein v8-Stand lädt ohne geschenkte Aufklärung', () => {
    const g = announced();
    g.state.waves.next = 7;
    g.state.waves.best = 6;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 8;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION);
    const g2 = new Game(content, s);
    expect(g2.state.waves.next).toBe(7);
    expect(Object.keys(g2.state.nodes).filter((id) => id.startsWith('sc_'))).toEqual([]);
    expect(scoutReport(g2).current.groups).toBeNull();
    expect(scoutReport(g2).forecast).toBeNull();
  });
});
