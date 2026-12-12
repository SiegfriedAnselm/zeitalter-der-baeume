// Runde 3, Phase 6: Eisenzeit – Nebenprodukte blockieren, Ablassen, Wasserkraft, Logistik (Träger, Karren, Straßen),
// neue Ketten (Roheisen → Eisenbarren, Mühle/Bäckerei, Blei), Meilenstein E5, Migration v27
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { assign, newResident } from '../src/engine/residents';
import { armyUsed, dismiss } from '../src/engine/army';
import { SAVE_VERSION, deserialize, serialize } from '../src/engine/state';

const ironAge = (nodes: Record<string, [number, number]> = {}) => {
  const g = new Game(content);
  g.state.age = 4;
  for (const [id, [tier, level]] of Object.entries(nodes)) g.setStage(id, tier, level);
  g.recompute();
  return g;
};

describe('Nebenprodukte blockieren ab der Eisenzeit', () => {
  it('Rennofen: Roheisen + Schlacke; ist die Schlacke voll, steht er („byproduct“)', () => {
    const g = ironAge({ bloomery: [1, 2] });
    const r = g.recipesByNode.get('bloomery')![0];
    expect(Object.keys(r.output)).toContain('pigIron');
    expect(r.byproducts.slag?.blockedFromAge).toBe(4);
    g.state.res.ironOre = D(500);
    g.state.res.coal = D(500);
    g.state.res.slag = g.cap('slag')!;
    g.simulate(900); // erst füllt sich der Ausgangspuffer, dann steht der Ofen
    expect(g.machines.bloomery.limit).toBe('byproduct');
    expect(g.machines.bloomery.limitRes).toBe('slag');
  });

  it('Urzeit-/Bronzezeit-Linien blockieren nicht, auch nicht in Stufe IV (Linie zählt, nicht Stufe)', () => {
    const g = ironAge();
    for (const n of content.nodes) {
      const line = g.nodeById.get(n.base ?? n.id)!;
      if (g.epochOf(line.id) >= 4) continue;
      for (const r of g.recipesByNode.get(n.id) ?? []) for (const bp of Object.values(r.byproducts)) expect(bp.blockedFromAge, n.id).toBeUndefined();
    }
  });

  it('Ablassen: läuft weiter mit 75 %, Nebenprodukt verfällt (Statistik „dumped:“)', () => {
    const g = ironAge({ bloomery: [1, 2] });
    g.state.res.ironOre = D(500);
    g.state.res.coal = D(500);
    g.state.res.slag = g.cap('slag')!;
    expect(g.canDump('bloomery')).toBe(true);
    g.setDump('bloomery', true);
    g.simulate(30);
    expect(g.machines.bloomery.limit).not.toBe('byproduct');
    expect(g.stat('dumped:slag').toNumber()).toBeGreaterThan(0);
    expect(g.balance.dumpSpeed).toBe(0.75);
    // in der Bronzezeit gibt es nichts abzulassen
    const b = ironAge({ bloomery: [1, 1] });
    b.state.age = 3;
    b.recompute();
    expect(b.canDump('bloomery')).toBe(false);
  });

  it('Abnehmer für jedes blockierende Nebenprodukt (Schlacke → Wegebau, Asche → Siederei, Spreu → Ochsenfutter)', () => {
    const g = ironAge();
    expect(g.usedFor('slag').inputs).toContain('roadworks');
    expect(g.usedFor('ash').inputs).toContain('potashworks');
    expect(content.energy?.find((e) => e.id === 'ox')?.upkeepAlt?.grain?.res).toBe('chaff');
  });
});

describe('neue Güter der Eisenzeit', () => {
  it('jedes neue Gut hat mindestens 3 Abnehmer (Eingang, Kosten, Tribut, Nahrungsvorrat)', () => {
    const g = ironAge();
    const pool = (r: string) => content.resources.find((x) => x.id === r)?.pool;
    for (const r of ['pigIron', 'nails', 'chaff', 'potash', 'lead', 'leadpipe', 'cart', 'flour']) {
      const u = g.usedFor(r);
      const n = new Set([...u.inputs, ...u.costs, ...u.wear]).size + u.ages.length + (r === 'chaff' ? 1 : 0);
      expect(n, r).toBeGreaterThanOrEqual(3);
    }
    // Brot und Räucherfleisch sind Nahrungssorten – sie zahlen jede Nahrungs-Kost
    expect(pool('bread')).toBe('food');
    expect(pool('smokedmeat')).toBe('food');
    expect(g.usedFor('bread').costs.length).toBeGreaterThanOrEqual(3);
  });

  it('Grobschmiede schmiedet Eisenbarren aus Roheisen, Nägel und Bleirohr; Waffenschmied braucht Eisenbarren', () => {
    const g = ironAge();
    const outs = g.recipesByNode.get('forge')!.map((r) => Object.keys(r.output)[0]);
    expect(outs).toEqual(expect.arrayContaining(['iron', 'nails', 'leadpipe']));
    expect(g.usedFor('iron').inputs).toContain('weaponsmith');
  });

  it('Truppen ab der Eisenzeit essen Brot', () => {
    for (const id of ['sword', 'rider', 'pike', 'xbow', 'knight']) {
      const u = content.combat.units.find((x) => x.id === id)!;
      expect(u.train?.cost.bread, id).toBeGreaterThan(0);
    }
  });
});

describe('Wasserkraft', () => {
  it('Wasserräder liefern Antriebe; Mühle, Rennofen und Sägewerk haben einen Anschluss', () => {
    const g = ironAge({ waterwheel1: [1, 1], mill: [1, 1] });
    expect(g.energySupply('water')).toBe(2);
    for (const id of ['mill', 'bloomery', 'sawmill']) expect(g.nodeById.get(id)!.energy?.water, id).toBeGreaterThan(0);
    const id = g.stageNow('mill').id;
    const without = Number(g.machines[id].max);
    expect(g.setEnergy('mill', 'water')).toBe(true);
    g.recompute();
    expect(Number(g.machines[id].max)).toBeGreaterThan(without);
    expect(g.energyFree('water')).toBe(1);
    // kein Unterhalt: Wasser frisst nichts
    g.simulate(60);
    expect(g.energyRatio('water')).toBe(1);
  });

  it('Automatik: ein freier Antrieb löst den Ochsen an der Mühle ab (größerer Bonus, kein Futter)', () => {
    const g = ironAge({ waterwheel1: [1, 1], mill: [1, 1] });
    g.state.res.oxen = D(1);
    g.recompute();
    g.autoEnergy('ox');
    expect(g.energyOf('mill')).toBe('ox');
    g.autoEnergy('water');
    expect(g.energyOf('mill')).toBe('water');
    expect(g.energyFree('ox')).toBe(1);
  });

  it('Ochsen fressen Spreu statt Getreide (2 Spreu = 1 Getreide), solange Spreu da ist', () => {
    const g = ironAge({ field: [1, 3] });
    g.state.res.oxen = D(1);
    g.state.res.chaff = D(50);
    g.state.res.grain = D(200);
    g.setEnergy('field', 'ox');
    g.simulate(60);
    expect(g.stat('upkeep:chaff').toNumber()).toBeGreaterThan(0);
    expect(g.energyRatio('ox')).toBeCloseTo(1, 5);
  });
});

describe('Logistik', () => {
  const withPorters = (n: number, cart = 0, road = 0) => {
    const g = ironAge({ bloomery: [1, 1], forge: [1, 1], porters: [1, 3] });
    while (g.state.residents.list.length < n + 1) g.state.residents.list.push(newResident(g.state.residents, content));
    for (const r of g.state.residents.list.slice(0, n)) assign(g, r.id, 'porters', true);
    g.state.res.cart = D(cart);
    g.state.res.road = D(road);
    g.recompute();
    return g;
  };

  it('ohne Träger kommen 70 % an; Träger heben die Lieferung bis 100 %', () => {
    const g = withPorters(0);
    expect(g.needsCarriers(g.nodeById.get('forge')!)).toBe(true);
    expect(g.needsCarriers(g.nodeById.get('lumberjack')!)).toBe(false); // Urzeit-Linie
    expect(g.carryFactor('forge')).toBeCloseTo(0.7, 5);
    expect(g.carryFactor('lumberjack')).toBe(1);
    const h = withPorters(2);
    expect(h.carriersAtWork()).toBe(2);
    expect(h.carryFactor('forge')).toBeGreaterThan(0.7);
    expect(h.carryFactor('forge')).toBeLessThanOrEqual(1);
  });

  it('Karren verdoppeln einen Träger und verschleißen; Straßen erhöhen die Tragkraft und verfallen', () => {
    const a = withPorters(1);
    const b = withPorters(1, 3);
    expect(b.logi.carts).toBe(1);
    expect(b.logi.capacity).toBeCloseTo(a.logi.capacity * 2, 5);
    const c = withPorters(1, 0, 40);
    expect(c.logi.roads).toBeCloseTo(0.2, 5);
    expect(c.logi.capacity).toBeCloseTo(a.logi.capacity * 1.2, 5);
    expect(withPorters(1, 0, 1000).logi.roads).toBe(content.balance.logistics.roadCap);
    b.simulate(600);
    expect(b.res('cart').toNumber()).toBeLessThan(3);
    c.simulate(600);
    expect(c.res('road').toNumber()).toBeLessThan(40);
  });

  it('vor der Eisenzeit gibt es keine Logistik', () => {
    const g = ironAge({ forge: [1, 1] });
    g.state.age = 3;
    g.recompute();
    expect(g.logi.factor).toBe(1);
  });
});

describe('Grobschmiede ohne Zutaten (Spielerwunsch 0.11.0)', () => {
  it('wartet auf Roheisen, nicht auf Blei, solange es noch nie Blei gab', () => {
    const g = ironAge({ forge: [1, 1] });
    g.state.res.coal = D(30);
    g.simulate(5);
    expect(g.machines.forge.limit).toBe('input');
    expect(g.machines.forge.limitRes).toBe('pigIron');
  });

  it('gibt es Blei schon, darf die Automatik das Bleirohr wählen', () => {
    const g = ironAge({ forge: [1, 1] });
    g.state.res.lead = D(10);
    g.simulate(5);
    expect(g.res('leadpipe').toNumber()).toBeGreaterThan(0);
  });
});

describe('Aufstieg ins Mittelalter', () => {
  it('Meilenstein: 20 Soldaten, davon 10 Schwertkämpfer, und 5 Träger', () => {
    const g = ironAge();
    expect(g.check({ soldiers: 1 })).toBe(false);
    expect(g.check({ carriers: 1 })).toBe(false);
    const e5 = content.ages.find((a) => a.n === 5)!;
    expect(e5.milestone).toEqual([{ soldiers: 20 }, { soldiers: 10, unit: 'sword' }, { carriers: 5 }]);
    for (const r of Object.keys(e5.cost)) expect(content.resources.some((x) => x.id === r), r).toBe(true);
  });
});

describe('Soldaten entlassen', () => {
  it('macht Plätze frei (einfache zuerst), Ausrüstung kommt zurück', () => {
    const g = ironAge();
    g.state.army.units.spear = { plain: 1, geared: 2 };
    const before = armyUsed(g, 'b_barracks');
    const gear = content.combat.units.find((u) => u.id === 'spear')!.train!.gear;
    const [r0, v0] = Object.entries(gear)[0];
    const had = g.res(r0).toNumber();
    expect(dismiss(g, 'spear', 2)).toBe(2);
    expect(g.state.army.units.spear).toMatchObject({ plain: 0, geared: 1 });
    expect(armyUsed(g, 'b_barracks')).toBe(before - 2);
    expect(g.res(r0).toNumber()).toBeCloseTo(had + v0, 5);
    expect(dismiss(g, 'spear', 5)).toBe(1);
    expect(dismiss(g, 'spear', 1)).toBe(0);
  });
});

describe('Spielstand v27', () => {
  it('Ablassen übersteht Speichern', () => {
    const g = ironAge({ bloomery: [1, 1] });
    g.setDump('bloomery', true);
    const s = deserialize(serialize(g.state), content);
    expect(s.version).toBe(SAVE_VERSION);
    expect(s.nodes.bloomery.dump).toBe(true);
  });

  it('v26 → v27: wer einen Rennofen hat, bekommt die Grobschmiede auf Level 1', () => {
    const g = ironAge({ bloomery: [1, 2] });
    const raw = JSON.parse(serialize(g.state));
    raw.version = 26;
    delete raw.nodes.forge;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(29); // 0.11.0: die Kette läuft weiter bis v29
    expect(s.nodes.forge).toMatchObject({ tier: 1, level: 1 });
    expect(s.log.some((l: { text: string }) => l.text.includes('Grobschmiede'))).toBe(true);
    // ohne Rennofen: nichts geschenkt
    const h = new Game(content);
    const raw2 = JSON.parse(serialize(h.state));
    raw2.version = 26;
    expect(deserialize(JSON.stringify(raw2), content).nodes.forge).toBeUndefined();
  });
});
