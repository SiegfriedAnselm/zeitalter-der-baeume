import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { paidCost } from '../src/data/migrations';
import { Game } from '../src/engine/game';
import { fillWorkplaces } from '../src/engine/residents';
import { D } from '../src/engine/num';
import { deserialize, OldSaveError, SAVE_VERSION, serialize } from '../src/engine/state';

const animalGoods = ['wool', 'cloth', 'feathers', 'leather'];

// Runde 3, Phase 2 (Plan 2.2): Nahrung ist wieder eine Mischform – Sorten mit Nährwert, „Nahrung“ ist ihr Vorrat.
describe('Nahrung (Runde 3, Phase 2): Sorten mit Nährwert', () => {
  // Runde 3, Phase 6: Mehl, Brot, Mühle und Bäckerei kommen mit der Eisenzeit zurück – vorher gibt es sie nicht
  it('Mehl, Brot, Mühle und Bäckerei erst ab der Eisenzeit (Epoche 4); Getreide ist eine Nahrungssorte', () => {
    const ids = content.resources.map((r) => r.id);
    for (const r of ['flour', 'bread']) expect(ids).toContain(r);
    for (const id of ['mill', 'bakery']) expect(content.nodes.find((n) => n.id === id)?.ring, id).toBe(4);
    const early = content.nodes.filter((n) => (n.ring ?? 1) < 4 && (content.categories.find((c) => c.id === n.category)?.ring ?? 1) < 4);
    expect(JSON.stringify(early.map((n) => n.effects))).not.toMatch(/"(flour|bread)"|prod%:(flour|bread)/);
    expect(content.resources.find((r) => r.id === 'bread')?.pool).toBe('food');
    expect(content.resources.find((r) => r.id === 'grain')?.pool).toBe('food');
  });

  it('Alle Nahrungsquellen liefern eine Nahrungssorte (Sammler Beeren, Jäger Fleisch, Fischer Fisch, Feld Getreide)', () => {
    const sortOf: Record<string, string> = { gatherer: 'berries', hunter: 'meat', fisher: 'fish', field: 'grain' };
    for (const [id, sort] of Object.entries(sortOf)) {
      const n = content.nodes.find((x) => x.id === id)!;
      expect(n.category).toBe('food');
      const main = n.effects.filter((e) => e.type !== 'stat');
      // Runde 3, Phase 4: Das Feld sät aus seiner Saatgut-Rücklage (Getreide + Wasser → Getreide) statt aus dem Nichts
      if (id === 'field') expect(main.every((e) => e.type === 'convert' && Object.keys(e.output).join() === sort && e.input.grain === 1), id).toBe(true);
      else expect(main.every((e) => e.type === 'produce' && e.res === sort), id).toBe(true);
      expect(content.resources.find((r) => r.id === sort)?.pool, sort).toBe('food');
    }
    // Nährwerte aus dem Plan: Fleisch 2, Beeren 1, gebratenes Fleisch 3
    const nut = (id: string) => content.resources.find((r) => r.id === id)?.nutrition;
    expect([nut('meat'), nut('berries'), nut('roastmeat')]).toEqual([2, 1, 3]);
  });

  it('Alle Kosten und Rezepte nennen nur bekannte Rohstoffe', () => {
    const known = new Set(content.resources.map((r) => r.id));
    const bad: string[] = [];
    for (const n of content.nodes) {
      for (const t of n.cost.tiers) for (const r of Object.keys(t)) if (!known.has(r)) bad.push(`${n.id}: ${r}`);
      for (const e of n.effects) {
        if (e.type === 'produce' && !known.has(e.res)) bad.push(`${n.id}: ${e.res}`);
        if (e.type === 'convert') for (const r of [...Object.keys(e.input), ...Object.keys(e.output)]) if (!known.has(r)) bad.push(`${n.id}: ${r}`);
      }
    }
    for (const a of content.ages) for (const r of Object.keys(a.cost)) if (!known.has(r)) bad.push(`Zeitalter ${a.n}: ${r}`);
    expect(bad).toEqual([]);
  });

  it('Fischer erscheint erst nach dem Jäger (nächster Schritt) und liefert Nahrung', () => {
    const g = new Game(content);
    g.state.stats['made:food'] = D(200);
    g.state.stats['made:planks'] = D(50);
    g.state.age = 2; // Runde 3: Fischer ist Jungsteinzeit
    g.state.nodes.gatherer = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('fisher')).toBe(false);
    g.state.nodes.hunter = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('fisher')).toBe(true);
    expect(g.isVisible('field')).toBe(false);
  });
});

describe('Weide (Phase 2): Tiere', () => {
  // Runde 3, Phase 4 (PK Epoche 2): Leder macht jetzt auch die Gerberei aus Fell (Fell kommt vom Jäger und vom Pferch –
  // also weiter nur von Tieren); Wolle, Stoff und Federn bleiben bei der Weide.
  it('Wolle, Stoff, Federn und Leder kommen nur von Tieren', () => {
    const g = new Game(content);
    for (const r of animalGoods) {
      const makers = g.makersOf(r);
      expect(makers.length).toBeGreaterThan(0);
      const ok = (id: string) => g.nodeById.get(id)!.category === 'herding' || (r === 'leather' && g.nodeById.get(id)!.base === 'tannery');
      expect(makers.every((n) => ok(n.id)), r).toBe(true);
    }
    expect(g.makersOf('fur').map((n) => n.base ?? n.id)).toEqual(expect.arrayContaining(['hunter', 'pen']));
  });

  it('Jedes Tier-Gut hat Abnehmer (Verarbeitung, Level-Kosten oder Zeitalter)', () => {
    const g = new Game(content);
    for (const r of animalGoods) {
      const u = g.usedFor(r);
      expect(u.inputs.length + u.costs.length + u.ages.length, r).toBeGreaterThan(0);
    }
    // Stoff braucht der Aufstieg in die Eisenzeit (Runde 3: Epoche 4); Runde 3, Phase 5: statt Leder stehen jetzt Leinen und
    // Pökelfleisch im Tribut (neue Ketten der Bronzezeit), Leder bleibt in vielen Level-Kosten
    expect(g.usedFor('cloth').ages).toContain(4);
    expect(g.usedFor('linen').ages).toContain(4);
    expect(g.usedFor('saltmeat').ages).toContain(4);
    expect(g.usedFor('leather').costs.length).toBeGreaterThan(5);
    // Federn für Pfeile (Phase 3: über den Pfeilmacher ab Stufe II); die Pfeile brauchen Bogenturm und Fernkämpfer
    expect(g.usedFor('feathers').inputs).toContain('fletcher');
    expect(g.usedFor('arrows').costs).toEqual(expect.arrayContaining(['tw_bow', 'b_range', 'u_archer']));
  });

  it('Weide erscheint erst in der Bronzezeit; Nebel pro Kettenschritt', () => {
    const g = new Game(content);
    expect(g.isVisible('herding')).toBe(false);
    expect(g.isTeased('herding')).toBe(false);
    g.state.age = 2;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('herding')).toBe(false); // Runde 3: Weide ist Bronzezeit = Epoche 3
    g.state.age = 3;
    g.recompute();
    g.checkDiscoveries(true);
    expect(g.isVisible('herding')).toBe(true);
    expect(g.isVisible('shepherd')).toBe(true);
    g.state.stats['made:wool'] = D(100);
    g.state.stats['made:feathers'] = D(100);
    g.recompute();
    // Weberei und Hühnerhof erst, wenn der Schafhirte steht; Viehweide erst nach dem Hühnerhof
    expect(g.isVisible('weaver')).toBe(false);
    expect(g.isVisible('chickens')).toBe(false);
    expect(g.requirements('weaver')[0]).toMatchObject({ kind: 'cond', ok: false, cond: { node: 'shepherd' } });
    g.state.nodes.shepherd = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('weaver')).toBe(true);
    expect(g.isVisible('chickens')).toBe(true);
    expect(g.isVisible('cattle')).toBe(false);
    g.state.nodes.chickens = { tier: 1, level: 1 };
    g.recompute();
    expect(g.isVisible('cattle')).toBe(true);
  });

  it('Weberei: 2 Wolle → 1 Stoff, mit Reserve und Auslastungsregler', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.weaver = { tier: 1, level: 1 };
    g.state.res.wool = D(30);
    fillWorkplaces(g);
    g.simulate(60);
    // 5,5 Stoff/min aus 11 Wolle (Phase 4c: Weberei 4 → 5,5 Gänge/min); die letzten 10 Wolle bleiben als Reserve liegen
    expect(g.res('cloth').toNumber()).toBeCloseTo(5.5, 0);
    // Runde 3: Lager + Eingangspuffer der Weberei (der Puffer zählt nicht zum Lager)
    expect(g.res('wool').toNumber() + g.buffered('wool')).toBeCloseTo(19, 0);
    g.state.res.wool = D(14);
    g.simulate(120);
    expect(g.res('wool').toNumber()).toBeGreaterThanOrEqual(10 - 1e-6);
    g.setLoad('weaver', 0);
    const before = g.res('cloth').toNumber();
    g.state.res.wool = D(50);
    g.simulate(60);
    expect(g.res('cloth').toNumber()).toBe(before);
    expect(g.machines.weaver.limit).toBe('paused');
  });

  it('Viehweide liefert Leder und Fleisch/Milch (Nahrung), Hühnerhof Federn und Eier', () => {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.cattle = { tier: 1, level: 1 };
    g.state.nodes.chickens = { tier: 1, level: 1 };
    g.state.nodes.granary = { tier: 1, level: 3 };
    fillWorkplaces(g);
    g.simulate(60);
    expect(g.res('leather').toNumber()).toBeCloseTo(3, 0);
    expect(g.res('feathers').toNumber()).toBeCloseTo(5, 0);
    expect(g.res('food').toNumber()).toBeCloseTo(15, 0);
  });
});

describe('Spielstand v6 → v7 (Phase 2)', () => {
  /** Ein Bronzezeit-Stand im alten Format (Version 6) mit Getreide, Mehl, Brot, Mühle und Bäckerei. */
  function oldSave(): string {
    const g = new Game(content);
    g.state.age = 2;
    g.state.nodes.forester = { tier: 1, level: 3 };
    g.state.nodes.field = { tier: 1, level: 2, load: 0.5 };
    const raw = JSON.parse(serialize(g.state));
    raw.version = 6;
    raw.res = { ...raw.res, food: '§100', grain: '§40', flour: '§10', bread: '§25', blocks: '§5' };
    raw.stats = { ...raw.stats, 'made:food': '§500', 'made:grain': '§200', 'made:flour': '§30', 'made:bread': '§60' };
    raw.nodes.mill = { tier: 1, level: 3, load: 0.25 };
    raw.nodes.bakery = { tier: 1, level: 1 };
    raw.discovered = { ...raw.discovered, mill: true, bakery: true, 'res:grain': true, 'res:bread': true };
    return JSON.stringify(raw);
  }

  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: rechnet Getreide, Mehl und Brot in Nahrung um', () => {
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    expect(SAVE_VERSION).toBeGreaterThanOrEqual(13);
    expect(() => deserialize(oldSave(), content)).toThrow(OldSaveError);
  });

  it('Erstattung = Summe aller bezahlten Level', () => {
    const def = { id: 'x', category: 'food', name: 'X', icon: 'gear', desc: '', effects: [], cost: { tiers: [{ planks: 10 }] } };
    const paid = paidCost(def, 1, 2, content);
    expect(paid.planks.toNumber()).toBe(10 + Math.ceil(10 * content.balance.costLevelMult));
  });

  it('Spielstand-Schnitt: der alte Stand bleibt als Rohtext erhalten – vorher: der umgewandelte Stand läuft weiter', () => {
    // Runde 3: Spielstand-Schnitt (SAVE_CUT_VERSION 13) – Stände vor v13 werden nicht mehr migriert, sondern abgelehnt;
    // der Rohtext bleibt zum Sichern erhalten (ENTSCHEIDUNGEN.md). Ersetzt die alte Migrations-Prüfung dieses Tests.
    try {
      deserialize(oldSave(), content);
      expect.unreachable();
    } catch (e) {
      expect(JSON.parse((e as OldSaveError).raw).version).toBe(6);
      expect((e as OldSaveError).version).toBe(6);
    }
  });
});
