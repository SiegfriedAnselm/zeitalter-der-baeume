import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { feedsInto, levelCost } from '../src/engine/formulas';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
import { D } from '../src/engine/num';

const node = (id: string) => content.nodes.find((n) => n.id === id)!;

describe('Phase 2b: Kosten nach Position in der Kette', () => {
  it('Anfangsglieder zählen 0 Schritte, jedes Verarbeitungsglied einen mehr als sein Lieferant', () => {
    const g = new Game(content);
    const steps = (ids: string[]) => ids.map((id) => g.chainStep.get(id));
    expect(steps(['forester', 'lumberjack', 'sawmill', 'platemill', 'woodstore'])).toEqual([0, 0, 1, 2, 0]);
    expect(steps(['gatherer', 'hunter', 'fisher', 'field', 'granary'])).toEqual([0, 0, 0, 0, 0]);
    expect(steps(['stonecollector', 'quarry', 'mason'])).toEqual([0, 0, 1]);
    expect(steps(['coppermine', 'tinmine', 'smelter', 'foundry'])).toEqual([0, 0, 1, 2]);
    expect(steps(['shepherd', 'weaver', 'campfire', 'scribe'])).toEqual([0, 1, 0, 0]);
  });

  it('Erstes Glied bleibt so günstig wie bisher, jedes weitere kostet ×costPerChainStep, Lager bleiben gleich', () => {
    const g = new Game(content);
    const f = content.balance.costPerChainStep;
    expect(f).toBeGreaterThan(1);
    // Runde 3, Phase 2: Der Holzfäller ist der gratis Startberuf, der Sammler kostet 10 Holz (wie 0.7.3; Anfangsglied: ×1)
    expect(g.buyInfo('lumberjack').cost).toEqual({});
    expect(g.buyInfo('gatherer').cost.logs.toNumber()).toBe(10);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.stats['made:logs'] = D(100);
    g.state.stats['made:planks'] = D(500);
    g.checkDiscoveries(true);
    expect(g.buyInfo('sawmill').cost.logs.toNumber()).toBe(Math.ceil(30 * f));
    expect(g.buyInfo('platemill').cost.planks.toNumber()).toBe(Math.ceil(40 * f * f));
    expect(g.buyInfo('woodstore').cost.logs.toNumber()).toBe(40);
    // gilt auch je Level
    g.state.nodes.sawmill = { tier: 1, level: 2 };
    g.recompute();
    const plain = levelCost(node('sawmill'), 1, 3, content.balance);
    const scaled = levelCost(node('sawmill'), 1, 3, content.balance, f);
    expect(g.buyInfo('sawmill').cost.logs.toNumber()).toBe(scaled.logs.toNumber());
    expect(scaled.logs.toNumber()).toBeGreaterThan(plain.logs.toNumber() * (f - 0.01));
  });

  it('Verarbeitungsglieder kosten spätestens ab Level 3 einen Rohstoff aus einer anderen Kette (Runde 3: Level n = n)', () => {
    const g = new Game(content);
    const madeIn = (cat: string) => {
      const out = new Set<string>();
      for (const n of content.nodes.filter((x) => x.category === cat))
        for (const e of n.effects) {
          if (e.type === 'produce') out.add(e.res);
          if (e.type === 'convert') Object.keys(e.output).forEach((r) => out.add(r));
        }
      return out;
    };
    const bad: string[] = [];
    for (const n of content.nodes) {
      if ((g.chainStep.get(n.id) ?? 0) < 1) continue;
      const own = madeIn(n.category);
      // Runde 3: Level 2 = zwei Güter. Bis Level 3, damit Glieder, deren zweites Gut aus der eigenen Kette
      // kommt (Plattenwerk: Bretter), trotzdem früh eine fremde Kette berühren.
      const cost = levelCost(n, 1, 3, content.balance);
      if (!Object.keys(cost).some((r) => !own.has(r))) bad.push(n.id);
    }
    expect(bad).toEqual([]);
    // Sägewerk: Level 1 nur Stämme; Runde 3 (Level n = n): Level 2 Stämme + Steine, Level 3 dazu Seile
    expect(Object.keys(levelCost(node('sawmill'), 1, 1, content.balance))).toEqual(['logs']);
    expect(Object.keys(levelCost(node('sawmill'), 1, 2, content.balance))).toEqual(['logs', 'stone']);
    expect(Object.keys(levelCost(node('sawmill'), 1, 3, content.balance))).toEqual(['logs', 'stone', 'ropes']);
    // Steine gibt es, bevor das Sägewerk Level 2 braucht: Stein-Kategorie kommt mit der Nahrung (vor Bretter-Massen)
    expect(levelCost(node('sawmill'), 1, 2, content.balance).stone.toNumber()).toBeLessThanOrEqual(content.resources.find((r) => r.id === 'stone')!.baseCap!);
  });
});

describe('Phase 2b: Pfeile nur zwischen Gliedern, die einander beliefern', () => {
  it('Nahrungsquellen sind unabhängig, die Holz-Kette ist verbunden', () => {
    const pairs = (ids: string[]) => ids.slice(1).map((id, i) => feedsInto(node(ids[i]), node(id)));
    expect(pairs(['gatherer', 'hunter', 'fisher', 'field'])).toEqual([false, false, false]);
    expect(pairs(['forester', 'lumberjack', 'sawmill', 'platemill'])).toEqual([true, true, true]);
    expect(pairs(['coppermine', 'tinmine', 'smelter', 'foundry'])).toEqual([false, true, true]);
    expect(pairs(['stonecollector', 'quarry', 'mason'])).toEqual([false, true]);
  });
});

describe('Spielstand v7 → v8 (Phase 2b)', () => {
  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: lädt einen v7-Stand mit Wellen-Countdown: Countdown entfällt, die Welle wartet auf den Spieler', () => {
    const g = new Game(content);
    g.state.flags.waveSeen = '1';
    g.state.stats['made:planks'] = D(30);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 7;
    raw.waves = { ...raw.waves, comesAt: 120 };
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
