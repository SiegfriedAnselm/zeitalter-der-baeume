import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { fillWorkplaces } from '../src/engine/residents';
import { runBot } from '../src/engine/bot';
import { D } from '../src/engine/num';

describe('Holz-Kette und langsamer Start', () => {
  // Runde 3, Phase 2: Start mit Wald (steht, voll), Holzfäller (gratis), Sammler (10 Holz) und Jäger; Förster Jungsteinzeit
  it('Start: Wald steht und ist voll, Holzfäller gratis, Sammler für 10 Holz (Nahrung vor Minute 1), Förster erst in der Jungsteinzeit', () => {
    const g = new Game(content);
    expect(g.node('forest').level).toBe(1);
    expect(g.res('trees').toNumber()).toBe(g.cap('trees')!.toNumber());
    expect(g.buyInfo('lumberjack').cost).toEqual({});
    expect(g.buy('lumberjack')).toBe(true);
    // Der erste Bewohner ist gratis und geht zum Holzfäller; nach gut einer halben Minute reicht das Holz für den Sammler
    expect(g.state.residents.list.length).toBe(1);
    let t = 0;
    while (!g.buy('gatherer') && t < 120) (g.simulate(1), t++);
    expect(t).toBeLessThan(50);
    // Runde 3, Phase 3.6: Der Sammler hat Bauzeit (Level 1 der Urzeit: ein Zehntel von 6 min) – Nahrung eine Minute
    // nach dem Auftrag statt ab Minute 1
    const build = g.buildLeft('gatherer');
    expect(build).toBeGreaterThan(0);
    expect(build).toBeLessThanOrEqual(40);
    g.simulate(60);
    expect(g.res('food').toNumber()).toBeGreaterThan(0); // Nahrung eine Minute nach dem Auftrag
    expect(g.isVisible('forester')).toBe(false);
    expect(g.nodeById.get('forester')!.ring).toBe(2);
  });

  // Runde 3: Das Sägewerk ist Jungsteinzeit – nach dem ersten Holz nur als „???“ mit Epochen-Hinweis
  it('Holzfäller ist ab Start sichtbar und gratis, Level 2 kostet Nahrung, Sägewerk danach angedeutet (Jungsteinzeit)', () => {
    const g = new Game(content);
    expect(g.isVisible('lumberjack')).toBe(true);
    expect(g.buy('lumberjack')).toBe(true);
    expect(Object.keys(g.buyInfo('lumberjack').cost)).toContain('food');
    fillWorkplaces(g); // Bewohner für den Holzfäller (hier geht es nur um die Freischaltung)
    g.simulate(60);
    expect(g.res('logs').toNumber()).toBeGreaterThan(10);
    expect(g.isVisible('sawmill')).toBe(false);
    expect(g.isTeased('sawmill')).toBe(true);
    expect(g.requirements('sawmill')[0]).toMatchObject({ kind: 'cond', ok: false, cond: { age: 2 } });
    g.state.age = 2;
    g.recompute();
    expect(g.isVisible('sawmill')).toBe(true);
    // Runde 3, Phase 2.9: Das Holzlager steht im Dorf-Ast Lagerung und kommt mit der Forschung „Holz stapeln“
    expect(g.isVisible('woodstore')).toBe(false);
    g.state.research.done.store_wood = g.state.time;
    g.state.flags['research:store_wood'] = '1';
    g.recompute();
    expect(g.isVisible('storage')).toBe(true);
    expect(g.isTeased('woodstore')).toBe(true);
    g.setRes('logs', D(60));
    g.recompute();
    expect(g.isVisible('woodstore')).toBe(true);
  });

  it('Holzfäller fällt einen Baum: acht Holz und eine Rinde; auf Level 1 so viel, wie nachwächst; lässt 10 Bäume stehen', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.woodstore = { tier: 1, level: 5 }; // genug Platz für das Holz
    g.state.res.trees = D(30);
    fillWorkplaces(g);
    g.simulate(60);
    // 2 Bäume gefällt, 2 nachgewachsen (Wald 2/min): Level 1 hält den Wald; ein Teil liegt im Eingangspuffer
    expect(g.res('trees').toNumber() + g.buffered('trees')).toBeCloseTo(30, 0);
    expect(g.res('logs').toNumber()).toBeCloseTo(16, 0);
    expect(g.res('bark').toNumber()).toBeCloseTo(2, 0);
    // Höhere Level fällen schneller, als der Wald nachwächst: Er schrumpft bis auf die Reserve
    g.state.nodes.lumberjack = { tier: 1, level: 4 };
    g.recompute();
    g.simulate(1800);
    expect(g.res('trees').toNumber()).toBeLessThan(13);
  });

  it('Verhältnisse: 1 Baum → 8 Holz + 1 Rinde → 16 Bretter → 8 Platten', () => {
    const conv = (id: string) => g.nodeById.get(id)!.effects.find((e) => e.type === 'convert') as any;
    const g = new Game(content);
    expect([conv('lumberjack').input, conv('lumberjack').output, conv('lumberjack').byproducts]).toEqual([{ trees: 1 }, { logs: 8 }, { bark: 1 }]);
    expect([conv('sawmill').input, conv('sawmill').output]).toEqual([{ logs: 1 }, { planks: 2 }]);
    expect([conv('platemill').input, conv('platemill').output]).toEqual([{ planks: 2 }, { plates: 1 }]);
  });

  it('Nebel: Plattenwerk erst sichtbar, wenn das Sägewerk gebaut ist', () => {
    const g = new Game(content);
    g.state.stats['made:trees'] = D(1000);
    g.state.stats['made:logs'] = D(1000);
    g.state.stats['made:planks'] = D(1000);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.age = 3; // Runde 3: Sägewerk Jungsteinzeit, Plattenwerk Bronzezeit
    g.recompute();
    expect(g.isVisible('sawmill')).toBe(true);
    expect(g.isVisible('platemill')).toBe(false);
    expect(g.isTeased('platemill')).toBe(true); // „???“ für den direkten Nachbarn
    expect(g.requirements('platemill')).toContainEqual(expect.objectContaining({ kind: 'cond', ok: false, cond: { node: 'sawmill' } }));
    g.state.nodes.sawmill = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('platemill')).toBe(true);
  });

  it('Engpass: Sägewerk wartet auf Holz, Wald läuft voll ohne Holzfäller', () => {
    const g = new Game(content);
    g.state.age = 2; // Runde 3, Phase 2: Förster und Sägewerk sind Jungsteinzeit
    g.state.res.trees = D(300);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.sawmill = { tier: 1, level: 5 }; // braucht 55 Stämme/min, bekommt 30
    g.state.nodes.woodstore = { tier: 1, level: 5 }; // Bretter stauen sich nicht
    g.state.res.stoneaxe = D(100); // Phase 4c: ab Level 4 verschleißt das Sägewerk Steinäxte – sonst 25 % (Runde 3) und kein Engpass
    g.state.nodes.well = { tier: 1, level: 3 }; // Runde 3, Phase 4: Der Förster gießt seine Setzlinge mit Brunnenwasser
    fillWorkplaces(g);
    g.simulate(120);
    expect(g.machines.sawmill.limit).toBe('input');
    expect(g.machines.sawmill.limitRes).toBe('logs');
    g.togglePause('lumberjack');
    g.simulate(1200); // Runde 3, Phase 2: der Wald ist größer (400 + 20 Bäume)
    expect(g.machines.forester.limit).toBe('output');
    expect(g.res('trees').eq(g.cap('trees')!)).toBe(true);
  });

  it('Holzlager erhöht die Kapazität aller Holzprodukte', () => {
    const g = new Game(content);
    const logs = g.cap('logs')!.toNumber();
    const planks = g.cap('planks')!.toNumber();
    g.state.nodes.woodstore = { tier: 1, level: 2 };
    g.recompute();
    // 140 × 2,6 (Lager wachsen je Level ×2,6; Phase 2b: 140 statt 90, weil Verarbeiter je Kettenschritt mehr kosten)
    expect(g.cap('logs')!.toNumber()).toBe(logs + 364);
    expect(g.cap('planks')!.toNumber()).toBe(planks + 364);
    expect(g.cap('trees')!.toNumber()).toBe(400); // Runde 3, Phase 2: 40 + 360 aus dem Wald
  });

  it('Verbraucher eines fehlenden Rohstoffs werden erkannt (Rätselhilfe)', () => {
    const g = new Game(content);
    g.state.nodes.sawmill = { tier: 1, level: 1 };
    g.recompute();
    expect(g.consumersOf('logs').map((n) => n.id)).toEqual(['sawmill']);
    g.togglePause('sawmill');
    expect(g.consumersOf('logs')).toEqual([]);
  });

  it('Alle Holz-Kosten passen in die Lager, wenn das Holzlager mitwächst', () => {
    // Level L jedes Holzknotens (Stufe I) muss bezahlbar sein, wenn die Lager auf L−1 stehen
    // (ab Level 4 kommen Nahrung und Steine dazu – dafür müssen Kornspeicher und Steinlager mitwachsen).
    // Phase 2b: Verarbeiter kosten je Kettenschritt mehr – sie brauchen je Schritt ein Lagerlevel mehr (höchstens 5).
    const g = new Game(content);
    for (const id of ['forester', 'lumberjack', 'sawmill', 'platemill', 'woodstore']) {
      for (let L = 2; L <= 5; L++) {
        const store = { tier: 1, level: Math.min(5, Math.max(0, L - 1 + (g.chainStep.get(id) ?? 0))) };
        // Phase 3: Seile für das Sägewerk – der Schilfschuppen wächst mit
        // Runde 3, Phase 2: Der Förster ist Jungsteinzeit (Steinäxte in der Leiter) – die Werkzeugkammer wächst mit
        g.state.nodes = { woodstore: store, granary: store, stonestore: store, reedstore: store, toolstore: store, forest: { tier: 1, level: 1 }, forester: { tier: 1, level: Math.max(1, L - 1) } };
        g.recompute();
        g.state.nodes[id] = { tier: 1, level: L - 1 };
        g.recompute();
        const info = g.buyInfo(id);
        for (const [r, v] of Object.entries(info.cost)) {
          expect(g.cap(r) === null || v.lte(g.cap(r)!), `${id} L${L}: ${v} ${r} > Lager ${g.cap(r)}`).toBe(true); // ohne Grenze (Wissen) passt alles
        }
      }
    }
  });

  // Runde 3: Sägewerk (Jungsteinzeit) und Plattenwerk (Bronzezeit) sind umgezogen; Phase 2: neuer Urzeit-Start
  it('Bot: Holzfäller < 2 min, Holzlager < 15 min, Sägewerk erst in der Jungsteinzeit', () => {
    const r = runBot(content, { seconds: 90 * 60 });
    const when = (text: string) => r.milestones.find((m) => m.text === text)?.t ?? Infinity;
    // Runde 3, Phase 2: Der Holzfäller steht ab Start bereit und kostet Nahrung – gekauft in den ersten 2 Minuten
    expect(when('gekauft: Holzfäller I')).toBeLessThan(120);
    // Runde 3, Phase 3.6: „gekauft“ heißt jetzt fertig gebaut – geprüft wird der Auftrag (wie früher der Kauf)
    expect(r.builds.find((b) => b.id === 'woodstore' && b.level === 1)?.start ?? Infinity).toBeLessThan(15 * 60);
    const age2 = r.ages.find((a) => a.age === 2)?.t ?? Infinity;
    expect(when('gekauft: Sägewerk I')).toBeGreaterThanOrEqual(age2);
  }, 60000);
});

// Runde 3, Phase 2: Der Wald ist ein Knoten – er schrumpft beim Fällen und wächst langsam nach; ein kleiner Wald bremst
// Jäger und Sammler (Lebensraum), in der Urzeit höchstens um 25 %, ab der Jungsteinzeit voll.
describe('Wald (Runde 3, Phase 2)', () => {
  it('wächst ohne Förster langsam nach (2 Bäume/min) bis zur Waldgrenze', () => {
    const g = new Game(content);
    expect(g.cap('trees')!.toNumber()).toBe(400);
    g.state.res.trees = D(20);
    g.simulate(300);
    expect(g.res('trees').toNumber()).toBeCloseTo(30, 0);
    g.simulate(4 * 3600);
    expect(g.res('trees').toNumber()).toBe(g.cap('trees')!.toNumber());
  });

  it('schrumpft, wenn mehr gefällt wird als nachwächst', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    fillWorkplaces(g);
    g.state.nodes.lumberjack = { tier: 1, level: 3 };
    g.recompute();
    const before = g.res('trees').toNumber();
    g.simulate(600);
    expect(g.res('trees').toNumber()).toBeLessThan(before - 10);
  });

  it('kleiner Wald bremst Jäger und Sammler: Urzeit höchstens 25 %, ab Epoche 2 voll', () => {
    const g = new Game(content);
    const gatherer = g.nodeById.get('gatherer')!;
    const hunter = g.nodeById.get('hunter')!;
    expect(gatherer.habitat).toBe('trees');
    expect(hunter.habitat).toBe('trees');
    expect(content.balance.habitatBrake[0]).toBeLessThanOrEqual(0.25);
    expect(g.habitatFactor(gatherer)).toBe(1); // voller Wald
    g.state.res.trees = D(0);
    expect(g.habitatFactor(gatherer)).toBeCloseTo(0.75);
    g.state.res.trees = D(200); // halb voll
    expect(g.habitatFactor(hunter)).toBeCloseTo(0.875);
    g.state.age = 2;
    g.state.res.trees = D(0);
    expect(g.habitatFactor(hunter)).toBeCloseTo(0);
    // Die Bremse wirkt auf die echte Leistung
    const run = (trees: number) => {
      const h = new Game(content);
      h.state.nodes.gatherer = { tier: 1, level: 1 };
      h.state.res.trees = D(trees);
      h.setLoad('forest', 0); // Wald wächst im Test nicht nach
      h.recompute();
      h.simulate(120);
      return h.res('berries').toNumber() + h.buffered('berries');
    };
    expect(run(0) / run(400)).toBeCloseTo(0.75, 1);
  });

  it('Knoten-Blatt und Karte sehen den Füllstand des Waldes', () => {
    const g = new Game(content);
    g.state.res.trees = D(100);
    expect(g.habitatFill(g.nodeById.get('hunter')!)).toBeCloseTo(0.25);
  });
});
