import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { weaves } from '../src/data/weave';
import { convertInput, levelCost, mainOutput, wearOptions } from '../src/engine/formulas';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { fillWorkplaces } from '../src/engine/residents';
import { deserialize, OldSaveError, serialize } from '../src/engine/state';
import type { Cond, NodeDef } from '../src/engine/types';

/**
 * Umbau Phase 4b – Verflechtung: die acht Regeln aus VERFLECHTUNG.md Abschnitt 9, dazu Hürden, Verschleiß,
 * Querverbindungen und die Spielstand-Migration v9 → v10.
 */
const b = content.balance;
const byId = new Map(content.nodes.map((n) => [n.id, n]));
const woven = Object.keys(weaves).map((id) => byId.get(id)!);
const chainLink = (n: NodeDef) => n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
const research = new Map(content.research.map((r) => [r.id, r]));
const catRealm = new Map(content.categories.map((c) => [c.id, c.realm]));

/** Alle Kosten eines Knotens auf Stufe/Level (Grundkosten + Kostenleiter). */
const costAt = (n: NodeDef, tier: number, level: number) => levelCost(n, tier, level, b, 1, n.ring ?? 1);

/** Rohstoff → Kette (Kategorie seines ersten Herstellers). */
const chainOf = (() => {
  const m = new Map<string, string>();
  for (const n of content.nodes)
    for (const e of n.effects) {
      const out = mainOutput(e);
      if (out && !m.has(out.res)) m.set(out.res, n.category);
      if (e.type === 'convert') for (const r of Object.keys(e.output)) if (!m.has(r)) m.set(r, n.category);
    }
  return (r: string) => m.get(r) ?? r;
})();

/** Alle Bedingungen in einer Bedingung (rekursiv). */
function leaves(c: Cond | undefined): Cond[] {
  if (!c || c === true) return [];
  if ('all' in c) return c.all.flatMap(leaves);
  if ('any' in c) return c.any.flatMap(leaves);
  if ('atLeast' in c) return c.of.flatMap(leaves);
  if ('not' in c) return leaves(c.not);
  return [c];
}

describe('Phase 4b – Regeln aus VERFLECHTUNG.md 9', () => {
  it('1. jeder Knoten aus Epoche 1–3 hat eine eigene Kostenleiter, kein Rückfall auf perAge, kein Zweit-Rohstoff', () => {
    for (const n of woven.filter((x) => x.id !== 'forest')) {
      expect(n, 'fehlt').toBeDefined();
      // Runde 3: Leiter und Zweit-Rohstoff gehen in cost.levels auf (Level n = n Ressourcen)
      expect(n.cost.second, n.id).toBeUndefined();
      expect((n.cost.levels?.[0]?.length ?? 0) > 1, n.id).toBe(true);
    }
    // Jedes Kettenglied der Epochen 1–3 (außer Gilden-Knoten) ist in der Tabelle
    // Runde 3, Phase 2: Landschaft (Wald: steht von Anfang an, kostet nichts, ein Level) hat nichts zu kaufen
    const landscape = (n: NodeDef) => n.cost.tiers.every((t) => !Object.keys(t).length);
    const links = content.nodes.filter((n) => chainLink(n) && (n.ring ?? 1) <= 3 && !n.id.startsWith('guild_') && !n.job && !landscape(n));
    const missing = links.filter((n) => !weaves[n.id]).map((n) => n.id);
    expect(missing).toEqual([]);
  });

  it('2. ab Level 5 berührt jeder Knoten mindestens drei verschiedene Ketten', () => {
    // Entscheidung (ENTSCHEIDUNGEN.md): gezählt wird bei Level 5 (Level 4 bringt erst den zweiten Zusatz), und eine
    // „Kette“ ist ein Erzeugnis (Stämme, Bretter, Platten …) – sonst verletzte schon die Tabelle selbst die Regel
    // (Steinlager: Steine, Bretter, Stämme, Quader, Platten = nur Holz- und Steinkategorie).
    for (const n of woven.filter((x) => (x.maxLevel ?? 5) >= 5)) {
      const goods = new Set(Object.keys(costAt(n, 1, 5)));
      expect(goods.size, `${n.id}: ${[...goods].join(', ')}`).toBeGreaterThanOrEqual(3);
      // Und mindestens zwei Kategorien (nie nur die eigene Kette)
      expect(new Set([...goods].map(chainOf)).size, n.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('3. jede Stufe II/III eines Kettenglieds hat eine Forschungs-Hürde', () => {
    for (const n of woven.filter(chainLink)) {
      for (const t of [2, 3]) {
        if ((n.maxTier ?? b.tierAgeCap) < t) continue;
        const c = n.gates?.tier?.[t];
        if (t === 3 && !c) continue; // Stufe III nur, wo die Tabelle sie nennt (Epoche 3)
        const hasResearch = leaves(c).some((x) => typeof x === 'object' && 'flag' in x && x.flag.startsWith('research:'));
        expect(hasResearch, `${n.id} Stufe ${t}`).toBe(true);
      }
    }
  });

  it('4. jedes Heureka zeigt auf einen anderen Baum als die Forschung selbst', () => {
    for (const r of content.research) {
      for (const c of leaves(r.eureka?.cond)) {
        if (typeof c !== 'object') continue;
        if ('flag' in c) expect(c.flag.startsWith('research:'), r.id).toBe(false);
        if ('node' in c) expect(catRealm.get(byId.get(c.node)?.category ?? ''), r.id).not.toBe('knowledge');
        if ('res' in c || 'stat' in c) expect(JSON.stringify(c), r.id).not.toContain('knowledge');
      }
    }
  });

  it('5. jedes Gut der Epochen 1–3 hat mindestens 3 Abnehmer', () => {
    // Güter = Erzeugnisse; Rohstoffe, die nur ein Verarbeiter weiterverarbeitet (Bäume, Erze), zählen als Zwischenstufe.
    const goods = new Set<string>();
    const processed = new Set<string>();
    for (const n of content.nodes) for (const e of n.effects) if (e.type === 'convert') for (const r of Object.keys(convertInput(e, 1))) processed.add(r);
    for (const n of content.nodes.filter((x) => (x.ring ?? 1) <= 3 && chainLink(x)))
      for (const e of n.effects) {
        const out = mainOutput(e);
        if (out && !(e.type === 'produce' && processed.has(out.res))) goods.add(out.res);
      }
    const users: Record<string, Set<string>> = {};
    const use = (r: string, id: string) => (users[r] ??= new Set()).add(id);
    // Runde 3, Phase 2.8: je Linie (Stufe I), Stufen über die Schleife
    for (const n of content.nodes.filter((x) => (x.ring ?? 1) <= 3 && (x.stage ?? 1) === 1)) {
      for (let t = 1; t <= Math.min(3, n.maxTier ?? 3); t++)
        for (const r of Object.keys(costAt(n, t, Math.min(5, n.maxLevel ?? 5)))) use(r, n.id);
      for (const e of n.effects) {
        if (e.type === 'convert') for (const r of Object.keys(convertInput(e, 1))) use(r, n.id);
        // Verschleiß: jedes Werkzeug, das das Glied annimmt (Phase 4c: Grundwerkzeug und bessere als Wahl)
        if ((e.type === 'produce' || e.type === 'convert') && e.wear) for (const o of wearOptions(e.wear)) use(o.res, n.id);
      }
    }
    // Runde 3, Phase 2: Nahrungssorten werden über den Nahrungsvorrat bezahlt – seine Abnehmer zählen für jede Sorte
    for (const r of content.resources) if (r.pool) for (const id of users[r.pool] ?? []) use(r.id, id);
    // Rohstoffe, die nur Zwischenstufe einer einzigen Kette sind (Bäume → Stämme), zählen ihren Verarbeiter
    const thin = [...goods].filter((r) => (users[r]?.size ?? 0) < 3 && r !== 'trees');
    expect(thin.map((r) => `${r}: ${[...(users[r] ?? [])].join(', ')}`)).toEqual([]);
  });

  it('6. kein Kreis im Hürden-Graph, und jede Hürde zeigt auf Erreichbares', () => {
    // Ecken sind Ausbaupunkte „Knoten@Stufe.Level“: Ein Punkt hängt an seiner Hürde und am vorigen Ausbaupunkt
    // desselben Knotens. So ist „Holzfäller Stufe III braucht Lager L5, Lager L5 braucht Holzfäller I L5“ kein Kreis.
    const edges = new Map<string, string[]>();
    const add = (from: string, to: string) => edges.set(from, [...(edges.get(from) ?? []), to]);
    const key = (t: number, l: number) => t * 10 + l;
    const points = new Map<string, number[]>();
    for (const n of content.nodes) {
      const ks = [
        ...Object.keys(n.gates?.level ?? {}).flatMap((l) => [1, 2, 3].map((t) => key(t, Number(l)))),
        ...Object.keys(n.gates?.tier ?? {}).map((t) => key(Number(t), 1)),
      ].sort((a, b) => a - b);
      points.set(n.id, [...new Set(ks)]);
    }
    const pointOf = (id: string, k: number) => {
      // höchster Ausbaupunkt mit Hürde, der zum Erreichen von k nötig ist
      const ks = (points.get(id) ?? []).filter((x) => x <= k);
      return ks.length ? `n:${id}@${ks[ks.length - 1]}` : null;
    };
    for (const n of content.nodes) {
      const ks = points.get(n.id)!;
      for (let i = 1; i < ks.length; i++) add(`n:${n.id}@${ks[i]}`, `n:${n.id}@${ks[i - 1]}`);
      const conds: Array<[number[], Cond]> = [
        ...Object.entries(n.gates?.level ?? {}).map(([l, c]): [number[], Cond] => [[1, 2, 3].map((t) => key(t, Number(l))), c]),
        ...Object.entries(n.gates?.tier ?? {}).map(([t, c]): [number[], Cond] => [[key(Number(t), 1)], c]),
      ];
      for (const [froms, cond] of conds)
        for (const c of leaves(cond)) {
          if (typeof c !== 'object') continue;
          for (const from of froms) {
            const v = `n:${n.id}@${from}`;
            if ('node' in c) {
              expect(byId.has(c.node), `${n.id} → ${c.node}`).toBe(true);
              const p = pointOf(c.node, key(c.tier ?? 1, c.level ?? 1));
              if (p) add(v, p);
            }
            if ('flag' in c && c.flag.startsWith('research:')) {
              const rid = c.flag.slice('research:'.length);
              expect(research.has(rid), `${n.id} → ${rid}`).toBe(true);
              add(v, 'r:' + rid);
            }
          }
          if ('skill' in c && c.skill !== '*') expect(content.professions.some((p) => p.id === c.skill), `${n.id} → ${c.skill}`).toBe(true);
        }
    }
    for (const r of content.research) for (const q of r.requires ?? []) {
      expect(research.has(q), `${r.id} → ${q}`).toBe(true);
      add('r:' + r.id, 'r:' + q);
    }
    // Tiefensuche auf Kreise
    const state = new Map<string, 1 | 2>();
    const cycle: string[] = [];
    const visit = (v: string, path: string[]): boolean => {
      if (state.get(v) === 2) return false;
      if (state.get(v) === 1) {
        cycle.push(...path, v);
        return true;
      }
      state.set(v, 1);
      for (const w of edges.get(v) ?? []) if (visit(w, [...path, v])) return true;
      state.set(v, 2);
      return false;
    };
    for (const v of edges.keys()) if (visit(v, [])) break;
    expect(cycle).toEqual([]);
  });

  it('6b. vom frischen Spielstand aus ist jede Forschung erreichbar (Voraussetzungen vor ihr erforschbar)', () => {
    const done = new Set<string>();
    let grew = true;
    while (grew) {
      grew = false;
      for (const r of content.research)
        if (!done.has(r.id) && (r.requires ?? []).every((q) => done.has(q))) {
          done.add(r.id);
          grew = true;
        }
    }
    expect(content.research.filter((r) => !done.has(r.id)).map((r) => r.id)).toEqual([]);
  });

  it('7. Verschleiß frisst bei Level 5 höchstens 15 % der Herstellung des Betriebsstoffs', () => {
    const rate = (id: string, tier: number, level = 5) => {
      const g = new Game(content);
      g.state.nodes[id] = { tier, level };
      fillWorkplaces(g);
      g.recompute();
      return g.machines[id].max.toNumber();
    };
    for (const n of woven) {
      const e = n.effects.find((x) => (x.type === 'produce' || x.type === 'convert') && x.wear);
      if (!e || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) continue;
      const tier = e.wear.fromTier ?? 2;
      if ((n.maxTier ?? 9) < tier) continue;
      const out = mainOutput(e)!;
      const worn = (rate(n.id, tier) * out.amount) / (e.wear.per * b.wearPerMult);
      const makers = content.nodes.filter((m) => m.effects.some((x) => mainOutput(x)?.res === e.wear!.res) && (m.ring ?? 1) <= 3);
      const made = Math.max(
        ...makers.map((m) => {
          const me = m.effects.find((x) => mainOutput(x)?.res === e.wear!.res)!;
          return rate(m.id, Math.min(tier, m.maxTier ?? 9)) * mainOutput(me)!.amount;
        }),
      );
      expect(worn / made, `${n.id} verschleißt ${e.wear.res}`).toBeLessThanOrEqual(0.15);
    }
  });

  it('7b. fehlender Betriebsstoff halbiert nur, stoppt nie', () => {
    const g = new Game(content);
    g.setStage('lumberjack', 2, 1);
    g.setStage('forester', 2, 5);
    g.state.res.trees = D(1e4);
    g.setStage('woodstore', 2, 5);
    g.state.res.stoneaxe = D(0); // Phase 4c: der Holzfäller verschleißt Steinäxte (Säge als Wahl)
    fillWorkplaces(g);
    g.simulate(30);
    expect(g.machines.lumberjack_t2.worn).toBe(true); // Runde 3, Phase 2.8: Stufe II ist ein eigener Knoten
    const half = g.stat('made:logs').toNumber();
    expect(half).toBeGreaterThan(0);
    const g2 = new Game(content);
    g2.setStage('lumberjack', 2, 1);
    g2.setStage('forester', 2, 5);
    g2.state.res.trees = D(1e4);
    g2.setStage('woodstore', 2, 5);
    g2.state.res.stoneaxe = D(1e3);
    fillWorkplaces(g2);
    g2.simulate(30);
    expect(g2.machines.lumberjack_t2.worn).toBeFalsy();
    expect(half / g2.stat('made:logs').toNumber()).toBeCloseTo(b.wearMissing, 1);
    expect(g2.res('stoneaxe').toNumber()).toBeLessThan(1e3);
  });

  it('8. kein Level ist billiger als das vorige', () => {
    for (const n of content.nodes) {
      const tiers = Math.min(n.maxTier ?? 3, 3);
      for (let t = 1; t <= tiers; t++)
        for (let l = 2; l <= (n.maxLevel ?? b.maxLevel); l++) {
          const prev = costAt(n, t, l - 1);
          const cur = costAt(n, t, l);
          for (const [r, v] of Object.entries(prev)) expect(cur[r]?.gte(v), `${n.id} ${t}/${l} ${r}`).toBe(true);
        }
    }
  });
});

describe('Phase 4b – Hürden, Querverbindungen, Aufstieg', () => {
  it('Hürde sperrt Level 5 und erscheint in der „Benötigt“-Liste', () => {
    // Runde 3, Phase 2: Der Förster ist Jungsteinzeit – Beispiel ist jetzt der Holzfäller (Urzeit)
    const g = new Game(content);
    g.state.nodes.lumberjack = { tier: 1, level: 4 };
    for (const r of Object.keys(costAt(byId.get('lumberjack')!, 1, 5))) g.setRes(r, D(1e9));
    g.recompute();
    const info = g.buyInfo('lumberjack');
    expect(info.block?.kind).toBe('gate');
    expect(info.gates?.length).toBeGreaterThan(0);
  });

  it('Querverbindung: Förster hebt seinen Ziel-Knoten, sichtbar in der Vorschau', () => {
    const push = Object.entries(weaves.forester.push ?? {})[0];
    expect(push).toBeDefined();
    const [target, amount] = push;
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 5 };
    g.recompute();
    expect(g.pushMult(target)).toBeCloseTo(1 + amount * 5, 5);
    expect(g.pushesOn(target)[0]).toMatchObject({ src: 'forester' });
  });

  // Runde 3, Phase 4 (UMBAU-PLAN 2.5): Der Querschnitt aus VERFLECHTUNG.md 7 ist abgelöst – genau drei Bedingungen:
  // Wellenziel, Tribut, Epochen-Meilenstein (Urzeit: 4 Bewohner mit Hauptberuf)
  it('Aufstieg in Epoche 2 verlangt Wellenziel, Tribut und Meilenstein', () => {
    const g = new Game(content);
    const ai = g.ageInfo();
    expect(ai.wave && ai.wave.kind === 'cond' && ai.wave.cond).toEqual({ wave: content.balance.ageWaveTargets[2] });
    expect(Object.keys(ai.cost).length).toBeGreaterThanOrEqual(3);
    expect(ai.milestone.map((x) => x.kind === 'cond' && x.cond)).toEqual([{ mainJobs: 4 }]);
    expect(ai.reqsOk).toBe(false);
    expect(ai.ok).toBe(false);
  });
});

describe('Spielstand v9 → v10 (Phase 4b)', () => {
  it('Spielstand-Schnitt: wird abgelehnt statt migriert – vorher: gekaufte Level bleiben, auch wenn ihre Hürde nicht erfüllt ist', () => {
    const g = new Game(content);
    g.state.nodes.forester = { tier: 1, level: 5 };
    g.setStage('lumberjack', 2, 3);
    const raw = JSON.parse(serialize(g.state));
    raw.version = 9;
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
