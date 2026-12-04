import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { fillWorkplaces } from '../src/engine/residents';
import { runBot } from '../src/engine/bot';
import { D } from '../src/engine/num';

describe('Holz-Kette und langsamer Start', () => {
  it('Start: nur Förster, kostenlos, 10 Bäume/min', () => {
    const g = new Game(content);
    expect(g.buyInfo('forester').cost).toEqual({});
    expect(g.buy('forester')).toBe(true);
    g.simulate(60);
    expect(g.res('trees').toNumber()).toBeCloseTo(10, 1);
  });

  // Runde 3: Das Sägewerk ist Jungsteinzeit – nach den ersten Stämmen nur als „???“ mit Epochen-Hinweis
  it('Holzfäller erscheint nach 20 gepflanzten Bäumen, Sägewerk danach angedeutet (Jungsteinzeit)', () => {
    const g = new Game(content);
    g.buy('forester');
    g.simulate(115);
    expect(g.isVisible('lumberjack')).toBe(false);
    expect(g.isTeased('lumberjack')).toBe(true);
    g.simulate(10);
    expect(g.isVisible('lumberjack')).toBe(true);
    expect(g.buy('lumberjack')).toBe(true);
    fillWorkplaces(g); // Bewohner für den Holzfäller (hier geht es nur um die Freischaltung)
    g.simulate(30);
    expect(g.res('logs').toNumber()).toBeGreaterThan(5);
    expect(g.isVisible('sawmill')).toBe(false);
    expect(g.isTeased('sawmill')).toBe(true);
    expect(g.requirements('sawmill')[0]).toMatchObject({ kind: 'cond', ok: false, cond: { age: 2 } });
    g.state.age = 2;
    g.recompute();
    expect(g.isVisible('sawmill')).toBe(true);
    expect(g.isVisible('woodstore')).toBe(false);
    expect(g.isTeased('woodstore')).toBe(true);
  });

  it('Holzfäller zerlegt einen Baum in fünf Stämme und lässt 10 Bäume stehen', () => {
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.woodstore = { tier: 1, level: 5 }; // genug Platz für die Stämme
    g.state.res.trees = D(30);
    fillWorkplaces(g);
    g.simulate(60);
    // Runde 3: Ein Teil der Bäume liegt im Eingangspuffer des Holzfällers – Lager + Puffer ergeben die alte Rechnung
    expect(g.res('trees').toNumber() + g.buffered('trees')).toBeCloseTo(24, 1);
    expect(g.res('logs').toNumber()).toBeCloseTo(30, 0); // Lernen durch Tun hebt die Rate in der Minute minimal (Phase 4)
    g.simulate(600);
    expect(g.res('trees').toNumber()).toBeCloseTo(10, 5); // Reserve
  });

  it('Verhältnisse: 1 Baum → 5 Stämme → 10 Bretter → 5 Platten', () => {
    const conv = (id: string) => g.nodeById.get(id)!.effects.find((e) => e.type === 'convert') as any;
    const g = new Game(content);
    expect([conv('lumberjack').input, conv('lumberjack').output]).toEqual([{ trees: 1 }, { logs: 5 }]);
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

  it('Engpass: Sägewerk wartet auf Stämme, Wald läuft voll ohne Holzfäller', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 1 };
    g.state.nodes.lumberjack = { tier: 1, level: 1 };
    g.state.nodes.sawmill = { tier: 1, level: 5 }; // braucht 55 Stämme/min, bekommt 30
    g.state.nodes.woodstore = { tier: 1, level: 5 }; // Bretter stauen sich nicht
    g.state.res.stoneaxe = D(100); // Phase 4c: ab Level 4 verschleißt das Sägewerk Steinäxte – sonst 25 % (Runde 3) und kein Engpass
    fillWorkplaces(g);
    g.simulate(120);
    expect(g.machines.sawmill.limit).toBe('input');
    expect(g.machines.sawmill.limitRes).toBe('logs');
    g.togglePause('lumberjack');
    g.simulate(600);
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
    expect(g.cap('trees')!.toNumber()).toBe(40);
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
        g.state.nodes = { woodstore: store, granary: store, stonestore: store, reedstore: store, forester: { tier: 1, level: Math.max(1, L - 1) } };
        g.recompute();
        g.state.nodes[id] = { tier: 1, level: L - 1 };
        g.recompute();
        const info = g.buyInfo(id);
        for (const [r, v] of Object.entries(info.cost)) {
          expect(v.lte(g.cap(r)!), `${id} L${L}: ${v} ${r} > Lager ${g.cap(r)}`).toBe(true);
        }
      }
    }
  });

  // Runde 3: Sägewerk (Jungsteinzeit) und Plattenwerk (Bronzezeit) sind umgezogen. Der langsame Start bleibt:
  // Holzfäller nach ~2 min, das Holzlager als nächster Holz-Schritt in den ersten 10 min, das Sägewerk erst nach dem Aufstieg.
  it('Bot: Holzfäller nach ~2 min, Holzlager < 10 min, Sägewerk erst in der Jungsteinzeit', () => {
    const r = runBot(content, { seconds: 90 * 60 });
    const when = (text: string) => r.milestones.find((m) => m.text === text)?.t ?? Infinity;
    expect(when('entdeckt: Holzfäller')).toBeGreaterThan(90);
    expect(when('entdeckt: Holzfäller')).toBeLessThan(150);
    // 0.7.3: Der Sammler kommt jetzt sofort und zieht anfangs Käufe auf sich – Holzlager bis 12 min
    expect(when('gekauft: Holzlager I')).toBeLessThan(12 * 60);
    const age2 = r.ages.find((a) => a.age === 2)?.t ?? Infinity;
    expect(when('gekauft: Sägewerk I')).toBeGreaterThanOrEqual(age2);
  }, 60000);
});
