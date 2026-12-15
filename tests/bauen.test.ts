// Runde 3, Phase 3.6: Bauzeiten, Bauschlange, Bauarbeiter, Offline-Regel, längere Ausbildung (UMBAU-PLAN 2.8)
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { assign, gainXp, jobLevel, newResident, slotsOf } from '../src/engine/residents';
import { trainSec, unitDef } from '../src/engine/army';
import { applyOffline } from '../src/engine/save';
import { deserialize, SAVE_VERSION, serialize } from '../src/engine/state';
import { runBot } from '../src/engine/bot';
import type { Id } from '../src/engine/types';

const B = content.balance.build;

/** Alle Kosten eines Knotens bereitlegen (bis zur Lagergrenze, sonst reichlich). */
function pay(g: Game, id: Id) {
  for (const r of Object.keys(g.buyInfo(id).cost)) g.setRes(r, g.cap(r) ?? D(1e9));
}

/** Bewohner hinzufügen und an einen Platz setzen. */
function hire(g: Game, at: Id | null) {
  const r = newResident(g.state.residents, g.content);
  g.state.residents.list.push(r);
  r.at = at;
  g.recompute();
  return r;
}

describe('Bauzeiten (Platzhalter aus UMBAU-PLAN 2.8)', () => {
  // Runde 3, Phase 4: Urzeit 5,5 statt 6 min – sonst wartete der Bot vor dem Rathaus fast 2 min ohne Neuigkeit
  it('Level 5 je Epoche: 5,5 min … 30 Tage, Level 1 ein Zehntel, Level 2–4 geometrisch dazwischen', () => {
    expect(B.l5Sec).toEqual([330, 900, 2700, 7200, 18000, 50400, 129600, 345600, 1036800, 2592000]);
    const g = new Game(content);
    expect(g.epochOf('gatherer')).toBe(1);
    const t = [1, 2, 3, 4, 5].map((l) => g.buildTime('gatherer', l));
    expect(t[4]).toBe(330);
    expect(t[0]).toBe(33);
    for (let i = 1; i < 5; i++) expect(t[i] / t[i - 1]).toBeCloseTo(Math.pow(10, 1 / 4), 1);
    // Stufe II liegt in einer späteren Epoche und dauert länger
    expect(g.buildTime('gatherer_t2', 5)).toBeGreaterThan(t[4]);
    // Wohnhaus über Level 5: flacher weiter
    expect(g.buildTime('house', 6) / g.buildTime('house', 5)).toBeCloseTo(B.aboveGrowth, 2);
  });

  it('Gebäude haben Bauzeit; Held, Einheiten, Logistik, Gilden-Talente und das kostenlose erste Level nicht', () => {
    const g = new Game(content);
    for (const id of ['gatherer', 'woodstore', 'b_townhall', 'b_barracks', 'd_wall', 'workbench', 'house']) expect(g.hasBuildTime(id), id).toBe(true);
    for (const id of ['h_power', 'u_club', 'baskets', 'm_militia']) expect(g.hasBuildTime(id), id).toBe(false);
    expect(g.buildTime('lumberjack', 1)).toBe(0); // gratis und sofort (Start)
    expect(g.buildTime('lumberjack', 2)).toBeGreaterThan(0);
  });
});

describe('Bauschlange', () => {
  it('Kauf bezahlt sofort, das Level kommt erst, wenn der Bau fertig ist', () => {
    const g = new Game(content);
    g.buy('lumberjack');
    g.simulate(60);
    g.drainEvents();
    const before = g.res('logs');
    expect(g.buy('gatherer')).toBe(true);
    expect(g.res('logs').lt(before)).toBe(true);
    expect(g.node('gatherer').level).toBe(0);
    expect(g.drainEvents().some((e) => e.type === 'buildStart' && e.id === 'gatherer')).toBe(true);
    expect(g.buyInfo('gatherer').block?.kind).toBe('building');
    const left = g.buildLeft('gatherer');
    expect(left).toBeCloseTo(33, 0); // ohne Bauarbeiter baut das Dorf mit Tempo 1 (Runde 3, Phase 4: L1 33 s statt 36 s)
    g.simulate(left - 2);
    expect(g.node('gatherer').level).toBe(0);
    g.simulate(3);
    expect(g.node('gatherer').level).toBe(1);
    const ev = g.drainEvents();
    expect(ev.some((e) => e.type === 'built' && e.id === 'gatherer')).toBe(true);
    expect(ev.some((e) => e.type === 'level' && e.id === 'gatherer')).toBe(true);
  });

  it('ohne Bauarbeiter ein Bauplatz; die Schlange nimmt noch queueExtra Aufträge, dann ist sie voll', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.state.nodes.stonecollector = { tier: 1, level: 1 };
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.buildSlots()).toBe(1);
    expect(g.queueCap()).toBe(1 + B.queueExtra);
    for (const id of ['lumberjack', 'gatherer']) {
      pay(g, id);
      expect(g.buy(id), id).toBe(true);
    }
    // dritter Auftrag (von Hand, damit die Schlange voll ist)
    g.state.build.queue.push({ id: 'woodstore', tier: 1, level: 1, total: 36, done: 0, cost: {} });
    pay(g, 'hunter');
    expect(g.buyInfo('hunter').block?.kind).toBe('queue');
    expect(g.buy('hunter')).toBe(false);
    // Knoten ohne Bauzeit (Gilde) gehen trotzdem
    pay(g, 'guild_hunter');
    expect(g.buyInfo('guild_hunter').ok).toBe(true);
    // Nur der erste läuft; die anderen warten
    g.simulate(10);
    expect(g.state.build.queue[0].done).toBeCloseTo(10, 0);
    expect(g.state.build.queue[1].done).toBe(0);
    expect(g.buildLeft('gatherer')).toBeGreaterThan(g.buildLeft('lumberjack'));
  });

  it('Abbrechen gibt die Kosten vollständig zurück', () => {
    const g = new Game(content);
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.recompute();
    pay(g, 'gatherer');
    const cost = g.buyInfo('gatherer').cost;
    const have = Object.fromEntries(Object.keys(cost).map((r) => [r, g.res(r).toNumber()]));
    g.buy('gatherer');
    expect(g.cancelBuild('gatherer')).toBe(true);
    for (const r of Object.keys(cost)) expect(g.res(r).toNumber()).toBeCloseTo(have[r], 6);
    expect(g.state.build.queue.length).toBe(0);
    expect(g.node('gatherer').level).toBe(1);
  });
});

describe('Bauarbeiter im Rathaus', () => {
  it('Plätze je Epoche: 2 in der Urzeit, wachsend bis 5 in Epoche 10', () => {
    expect(B.slots.length).toBe(10);
    expect(B.slots[9]).toBe(5);
    expect(Math.max(...B.slots)).toBe(5);
    for (let i = 1; i < 10; i++) expect(B.slots[i]).toBeGreaterThanOrEqual(B.slots[i - 1]);
    const g = new Game(content);
    expect(g.nodeById.get('b_townhall')!.job).toBe('buildworker');
    g.state.nodes.b_townhall = { tier: 1, level: 1 };
    g.recompute();
    expect(slotsOf(g, 'b_townhall')).toBe(B.slots[0]);
    g.state.age = 10;
    expect(slotsOf(g, 'b_townhall')).toBe(5);
  });

  it('jeder Bauarbeiter ist ein Bauplatz und baut nach seinem Level schneller; er lernt nur beim Bauen', () => {
    const g = new Game(content);
    g.state.nodes.b_townhall = { tier: 1, level: 1 };
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.recompute();
    const a = hire(g, null);
    const b = hire(g, null);
    expect(assign(g, a.id, 'b_townhall')).toBe(true);
    expect(assign(g, b.id, 'b_townhall')).toBe(true);
    g.recompute();
    expect(g.buildSlots()).toBe(2);
    expect(g.slotSpeed(0)).toBeCloseTo(B.levelSpeed[0]);
    // Ohne Auftrag lernt niemand
    g.simulate(120);
    expect(a.xp.buildworker ?? 0).toBe(0);
    for (const id of ['gatherer', 'hunter']) {
      pay(g, id);
      g.buy(id);
    }
    g.simulate(10);
    // Beide laufen gleichzeitig, beide Bauarbeiter lernen
    expect(g.state.build.queue[0].done).toBeGreaterThan(9);
    expect(g.state.build.queue[1].done).toBeGreaterThan(9);
    expect(a.xp.buildworker).toBeGreaterThan(0);
    expect(b.xp.buildworker).toBeGreaterThan(0);
    // Level 5 baut schneller
    a.xp.buildworker = 1000;
    expect(jobLevel(g, a, 'buildworker')).toBe(5);
    expect(g.slotSpeed(0)).toBeCloseTo(B.levelSpeed[4]);
  });

  it('wer den Bauarbeiter fertig gelevelt hat, lernt nichts anderes mehr', () => {
    const g = new Game(content);
    const r = g.state.residents.list[0];
    expect(gainXp(g, r, 'gatherer', 5)).toBe(false);
    expect(r.xp.gatherer).toBe(5);
    r.xp.buildworker = 1000;
    gainXp(g, r, 'gatherer', 30);
    expect(r.xp.gatherer).toBe(5);
    // Der Bauarbeiter selbst bleibt auf Level 5
    expect(jobLevel(g, r, 'buildworker')).toBe(5);
  });
});

describe('Offline (UMBAU-PLAN 2.8): alle Zeitgeber voll, nur die Produktion gebremst', () => {
  it('ein Bau läuft die ganze Abwesenheit weiter, die Produktion nur mit der Offline-Leistung', () => {
    const mk = () => {
      const g = new Game(content);
      g.state.nodes.lumberjack = { tier: 1, level: 1 };
      g.state.nodes.gatherer = { tier: 1, level: 1 };
      g.recompute();
      pay(g, 'gatherer');
      g.buy('gatherer');
      g.setRes('logs', D(0));
      return g;
    };
    const online = mk();
    const off = mk();
    const sec = 100;
    expect(online.buildLeft('gatherer')).toBeLessThan(sec);
    online.simulate(sec);
    const sum = applyOffline(off, off.state.savedAt + sec * 1000)!;
    // Bau fertig, genau wie online
    expect(off.node('gatherer').level).toBe(2);
    expect(sum.built).toEqual([{ id: 'gatherer', level: 2 }]);
    expect(off.state.time).toBeCloseTo(online.state.time, 6);
    // Holz: offline nur ein Teil
    const ratio = off.res('logs').toNumber() / online.res('logs').toNumber();
    expect(ratio).toBeGreaterThan(0);
    expect(ratio).toBeLessThan(sum.efficiency + 0.05);
    expect(off.prodScale).toBe(1);
  });
});

describe('Ausbildung dauert länger', () => {
  it('Keulenkrieger: 20 s × trainMult', () => {
    const g = new Game(content);
    expect(content.balance.army.trainMult).toBe(3);
    const u = unitDef(g, 'club')!;
    expect(trainSec(g, u, false)).toBeCloseTo(60, 6);
  });
});

describe('Spielstand v20 → v21 (Ladetest)', () => {
  it('ohne Bauschlange: alte Käufe gelten als fertig gebaut, das Spiel läuft weiter', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 3 };
    g.state.nodes.gatherer = { tier: 1, level: 2 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 20;
    delete raw.build;
    const s = deserialize(JSON.stringify(raw), content);
    expect(s.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(31); // 0.13.0: v31 (Aufklärungsstufen, Held: Ausdauer, Schmuck, Edelsteine)
    expect(s.build).toEqual({ queue: [] });
    expect(s.nodes.lumberjack.level).toBe(3);
    expect(s.nodes.gatherer.level).toBe(2);
    const h = new Game(content, s);
    pay(h, 'gatherer');
    expect(h.buy('gatherer')).toBe(true);
    // Ein laufender Bau wird mitgespeichert
    const t = deserialize(serialize(h.state), content);
    expect(t.build.queue.map((o) => o.id)).toEqual(['gatherer']);
    expect(t.build.queue[0].cost).toBeDefined();
  });
});

describe('Bot und Sim', () => {
  it('ein laufender Bau zählt nicht als Stillstand; die Sim kennt alle Bauaufträge', () => {
    const r = runBot(content, { seconds: 20 * 60 });
    expect(r.builds.length).toBeGreaterThan(5);
    // Phase 7: Bauarbeiter-Level und Gilde machen schneller (levelSpeed bis ×1,8, Gilde +15 % je Level) – ein Bau
    // darf also kürzer dauern als seine Grundzeit, aber nie sofort fertig sein
    const fastest = Math.max(...content.balance.build.levelSpeed) * 2;
    expect(r.builds.filter((b) => b.end !== undefined).every((b) => b.end! - b.start >= b.total / fastest - 2)).toBe(true);
    expect(r.idle.filter((x) => x.from < 1200).every((x) => x.length <= 180)).toBe(true);
  });
});
