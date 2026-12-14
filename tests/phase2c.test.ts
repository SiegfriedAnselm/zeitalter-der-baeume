import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { scoutReport, type KnownEnemy } from '../src/engine/combat';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

function announced(): Game {
  const g = new Game(content);
  g.state.stats['made:logs'] = D(60); // Runde 3: erste Welle nach 60 Stämmen (vorher 15 Bretter)
  g.simulate(1);
  return g;
}

function withStageAt(stage: number, wave: number): Game {
  const g = withStage(stage);
  g.state.waves.next = wave;
  return g;
}

/** Runde 3, Phase 9: Aufklärung in Stufen – alle Stufen bis `stage` gebaut, aktive Stufe gesetzt. */
function withStage(stage: number, level = 1): Game {
  const g = announced();
  for (const n of content.nodes) if (n.scout && n.scout.stage <= stage) g.state.nodes[n.id] = { tier: 1, level: n.scout.stage === stage ? level : 2 };
  g.state.scout.stage = stage;
  g.recompute();
  return g;
}

const fields = (e: KnownEnemy) => ['hp', 'dmg', 'speed', 'armor', 'flying'].filter((k) => (e as any)[k] !== undefined);

// Runde 3, Phase 9: Spähtrupp/Kundschafter/Kriegsrat sind durch Aufklärungsstufen 0–10 ersetzt (ENTSCHEIDUNGEN.md);
// die Tests prüfen dieselben Zusagen (ohne Aufklärung nichts, Wissen wächst schrittweise, ein Knoten je Stufe).
describe('Phase 2c: Gegner-Wissen nur durch Aufklärung', () => {
  it('ohne Aufklärung: keine Gegnerwerte und keine Prognose in den UI-Daten', () => {
    const g = announced();
    const r = scoutReport(g);
    expect(r.stage).toBe(0);
    expect(Object.values(r.known).every((v) => !v)).toBe(true);
    expect(r.current.wave).toBe(1);
    expect(r.current.groups).toBeNull();
    expect(r.current.range).toBeUndefined();
    expect(r.next).toEqual([]);
    expect(r.boss).toBeNull();
    expect(r.forecast).toBeNull();
    // Bosswellen werden trotzdem als solche angezeigt
    g.state.waves.next = 10;
    expect(scoutReport(g).current.boss).toBe(true);
    expect(JSON.stringify(scoutReport(g))).not.toMatch(/"(hp|dmg|speed|armor|flying|won)"/);
  });

  it('jede Stufe schaltet genau das versprochene Wissen frei', () => {
    for (const wave of [5, 25, 61]) {
      for (let s = 1; s <= 6; s++) {
        const g = withStage(s);
        g.state.waves.next = wave;
        const r = scoutReport(g);
        expect(r.stage).toBe(s);
        // Schätzung: die echte (sichtbare) Gegnerzahl liegt in der Spanne
        const real = scoutReport(withStageAt(7, wave)).current.groups!.filter((e) => !e.traits?.includes('camo')).reduce((a, e) => a + e.count, 0);
        const [lo, hi] = r.current.range!;
        expect(lo <= real && real <= hi, `Stufe ${s}, Welle ${wave}: ${real} in [${lo}, ${hi}]`).toBe(true);
        expect(r.current.mostly !== undefined).toBe(s === 4);
        expect(r.current.shares !== undefined).toBe(s === 5);
        expect(r.current.groups !== null).toBe(s === 6);
        if (s === 6) expect(r.current.groups!.every((e) => e.approx && fields(e).length === 0)).toBe(true);
        expect([r.boss, r.forecast]).toEqual([null, null]);
        expect(r.next).toEqual([]);
      }
    }
    // Stufe 7: genau, mit Werten, Boss und Prognose
    let r = scoutReport(withStage(7));
    expect(r.current.range).toBeUndefined();
    expect(r.current.groups!.every((e) => !e.approx && fields(e).join() === 'hp,dmg,speed,armor,flying')).toBe(true);
    expect(r.boss?.wave).toBe(10);
    expect(r.forecast?.won).toBe(true);
    // Stufe 9: die nächsten drei Wellen
    r = scoutReport(withStage(9));
    expect(r.next.map((w) => w.wave)).toEqual([2, 3, 4]);
    expect(scoutReport(withStage(10)).known.magic).toBe(true);
  });

  it('höheres Level macht die Spanne enger', () => {
    const g1 = withStage(2, 1);
    const g5 = withStage(2, 6);
    g1.state.waves.next = g5.state.waves.next = 40;
    const w = (g: Game) => scoutReport(g).current.range![1] - scoutReport(g).current.range![0];
    expect(w(g5)).toBeLessThan(w(g1));
  });

  it('Getarnte erscheinen erst ab Stufe 7', () => {
    // Getarnte gibt es ab Epoche 6: erste Welle mit getarnten Gegnern suchen
    const at = (stage: number, wave: number) => {
      const g = withStageAt(stage, wave);
      g.state.age = 6;
      g.recompute();
      return scoutReport(g).current;
    };
    let wave = 0;
    for (let w = 1; w < 400 && !wave; w++) if (at(7, w).groups!.some((e) => e.traits?.includes('camo'))) wave = w;
    expect(wave).toBeGreaterThan(0);
    const six = at(6, wave);
    expect(six.groups!.length).toBeLessThan(at(7, wave).groups!.length);
    expect(six.groups!.some((e) => e.traits?.includes('camo'))).toBe(false);
  });

  it('jede Stufe 1–10 hat genau einen Knoten in den Daten', () => {
    const per: Record<number, number> = {};
    for (const n of content.nodes) if (n.scout) per[n.scout.stage] = (per[n.scout.stage] ?? 0) + 1;
    for (let s = 1; s <= 10; s++) expect(per[s], `Stufe ${s}`).toBe(1);
    expect(Object.keys(per).length).toBe(10);
    // jedes Wissen hängt an einer Stufe
    for (const id of Object.keys(content.combat.intel)) expect(content.combat.intelStage[id], id).toBeGreaterThan(0);
  });

  it('Kategorie Aufklärung erscheint mit der ersten angekündigten Welle, die Stufen nacheinander', () => {
    const g = new Game(content);
    expect(g.isVisible('def_scout')).toBe(false);
    const a = announced();
    expect(a.isVisible('def_scout')).toBe(true);
    expect(a.isVisible('sc_post')).toBe(true);
    expect(a.isVisible('sc_scouts')).toBe(false);
    a.state.nodes.sc_post = { tier: 1, level: 2 };
    a.state.age = 3;
    a.recompute();
    a.checkDiscoveries(true);
    expect(a.isVisible('sc_scouts')).toBe(true);
    expect(a.isVisible('sc_signal')).toBe(false);
  });

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: ein v8-Stand lädt ohne geschenkte Aufklärung', () => {
    const g = announced();
    g.state.waves.next = 7;
    g.state.waves.best = 6;
    const raw = JSON.parse(serialize(g.state));
    raw.version = 8;
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(() => deserialize(JSON.stringify(raw), content)).toThrow(OldSaveError);
    try {
      deserialize(JSON.stringify(raw), content);
    } catch (e) {
      expect((e as OldSaveError).raw).toBe(JSON.stringify(raw));
    }
  });
});
