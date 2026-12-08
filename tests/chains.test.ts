import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { fillWorkplaces, newResident } from '../src/engine/residents';
import { runBot } from '../src/engine/bot';
import { D, type Decimal } from '../src/engine/num';
import { effectValue, levelCost, tierAgeRequirement } from '../src/engine/formulas';

describe('Kettenregeln (alle Ketten)', () => {
  it('Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht', () => {
    const b = content.balance;
    const bad: string[] = [];
    const covered = new Set<string>();
    let checked = 0;
    for (const x of content.nodes) {
      for (const e of x.effects) {
        if (e.type !== 'convert') continue;
        for (const [r, amt] of Object.entries(e.input)) {
          // Lieferanten im selben Zweig (Kategorie); Eingänge aus anderen Ketten werden dort geprüft
          const makers = content.nodes.filter((n) => n.category === x.category && n.id !== x.id && n.effects.some((f) => (f.type === 'produce' && f.res === r) || (f.type === 'convert' && f.output[r] !== undefined)));
          if (!makers.length) continue;
          for (let L = 1; L <= 5; L++) {
            const need = effectValue(e, 1, L, b).toNumber() * amt;
            const supply = makers.reduce((sum, n) => {
              for (const f of n.effects) {
                if (f.type === 'produce' && f.res === r) return sum + effectValue(f, 1, L, b).toNumber();
                if (f.type === 'convert' && f.output[r] !== undefined) return sum + effectValue(f, 1, L, b).toNumber() * f.output[r];
              }
              return sum;
            }, 0);
            checked++;
            covered.add(x.id);
            if (supply < need * b.chainSurplus - 1e-9) bad.push(`${x.id} L${L}: braucht ${need} ${r}/min, Vorgänger liefern ${supply}`);
          }
        }
      }
    }
    expect(checked).toBeGreaterThan(50);
    // Holz, Bronze, die Weide (Wolle → Stoff), Schilf (Seile) und die Waffenkammer (Pfeile) sind abgedeckt
    for (const id of ['sawmill', 'platemill', 'smelter', 'weaver', 'ropery', 'fletcher']) expect(covered.has(id)).toBe(true);
    expect(bad).toEqual([]);
  });

  it('Verarbeiter haben eine Bearbeitungszeit und steilere Levelkosten als Sammler', () => {
    const g = new Game(content);
    const saw = g.nodeById.get('sawmill')!;
    const forester = g.nodeById.get('forester')!;
    // Sägewerk: 12 Stämme/min → 5 s je Stamm
    g.state.nodes.sawmill = { tier: 1, level: 1 };
    fillWorkplaces(g);
    expect(1 / g.machines.sawmill.max.toNumber()).toBeCloseTo(5);
    const ratio = (n: typeof saw) => {
      const c2 = levelCost(n, 1, 2, content.balance);
      const c3 = levelCost(n, 1, 3, content.balance);
      const r = Object.keys(c3)[0];
      return c3[r].toNumber() / c2[r].toNumber();
    };
    expect(ratio(saw)).toBeGreaterThan(ratio(forester));
  });

  it('Jedes Level kostet mehr als das vorige, nie weniger (alle Knoten, Stufe I und II)', () => {
    const g = new Game(content);
    for (const n of content.nodes) {
      const ring = n.ring ?? g.catById.get(n.category)?.ring ?? 1;
      for (const tier of [1, 2]) {
        let prev: Record<string, Decimal> | null = null;
        for (let L = 2; L <= (n.maxLevel ?? content.balance.maxLevel); L++) {
          const c = levelCost(n, tier, L, content.balance, 1, ring);
          if (prev) {
            for (const [r, v] of Object.entries(prev)) {
              expect(c[r]?.gte(v), `${n.id} ${tier}/${L}: ${r} sinkt`).toBe(true);
            }
          }
          prev = c;
        }
      }
    }
  });

  // Runde 3 (Level n = n Ressourcen) ersetzt „Level 1–3 nur Bäume, Level 4 + Nahrung, Level 5 + Nahrung + Seile“:
  // Die alte Leiter (Nahrung, Seile) bleibt in ihrer Reihenfolge, kommt aber früher; aufgefüllt mit Urzeit-Gütern.
  // Runde 3, Phase 2: Der Förster ist Jungsteinzeit; Beispiel ist der Holzfäller mit seiner Urzeit-Leiter
  it('Holzfäller: Level 1 gratis (Startberuf), dann Nahrung + Stein, Fasern, Knochen, Seil (Level n = n, Urzeit-Güter)', () => {
    const lj = content.nodes.find((n) => n.id === 'lumberjack')!;
    expect(Object.keys(levelCost(lj, 1, 1, content.balance))).toEqual([]);
    expect(Object.keys(levelCost(lj, 1, 2, content.balance))).toEqual(['food', 'stone']);
    expect(Object.keys(levelCost(lj, 1, 3, content.balance))).toEqual(['food', 'stone', 'fibers']);
    expect(Object.keys(levelCost(lj, 1, 5, content.balance))).toEqual(['food', 'stone', 'fibers', 'bones', 'ropes']);
  });
});

/**
 * Bedingungen für den Aufstieg in die Jungsteinzeit erfüllen. Runde 3, Phase 4 (UMBAU-PLAN 2.5): Wellenziel und
 * Meilenstein „4 Bewohner mit Hauptberuf“ (vorher Welle, Rathaus L2, 7 Bewohner, je Urzeit-Kette ein Glied L3).
 */
function meetAge2(g: Game) {
  g.state.waves.best = content.balance.ageWaveTargets[2];
  g.state.nodes.b_townhall = { tier: 1, level: 2 };
  // Runde 3, Phase 2: Urzeit-Ketten sind Holz, Nahrung, Stein, Lagerfeuer und Werkplatz
  g.state.nodes.campfire = { tier: 1, level: 3 };
  g.state.nodes.workbench = { tier: 1, level: 3 };
  while (g.state.residents.list.length < 7) g.state.residents.list.push(newResident(g.state.residents, content)); // Runde 3, Phase 2: 7 Bewohner
  for (const r of g.state.residents.list.slice(0, 4)) r.career = [{ job: 'woodcutter', t: 0 }];
  g.recompute();
}

describe('Rohstoff-Ketten Zeitalter 1–3', () => {
  it('Stufen-Sperre richtet sich nach dem Einführungs-Zeitalter', () => {
    const b = content.balance;
    expect(tierAgeRequirement(2, b, 1)).toBe(2);
    expect(tierAgeRequirement(2, b, 3)).toBe(4);
    expect(tierAgeRequirement(20, b, 1)).toBe(9);
    // Runde 3: Eisen gehört zur Epoche 4 – Stufe II erst in Epoche 5 (Phase 2.8: eigener Knoten im Ring 5)
    const g = new Game(content);
    g.state.age = 4;
    g.state.nodes.ironmine = { tier: 1, level: 5 };
    g.recompute();
    expect(g.buyInfo('ironmine').block).toEqual({ kind: 'max' });
    expect(g.nodeById.get('ironmine_t2')!.ring).toBe(5);
    expect(g.isVisible('ironmine_t2')).toBe(false);
    g.state.age = 5;
    g.recompute();
    expect(g.isVisible('ironmine_t2')).toBe(true);
  });

  it('Kategorien erscheinen erst im passenden Zeitalter-Ring', () => {
    const g = new Game(content);
    g.state.stats['made:logs'] = D(100); // Runde 3, Phase 2: Stein kommt nach dem ersten Holz
    g.state.stats['made:planks'] = D(100);
    g.state.stats['made:food'] = D(100);
    g.checkDiscoveries(true);
    expect(g.isVisible('food')).toBe(true);
    expect(g.isVisible('stone')).toBe(true);
    expect(g.isVisible('bronze')).toBe(false);
    // Nebel: Ein Zeitalter-Ring ist erst sichtbar, wenn man in diesem Zeitalter ist – auch nicht als „???“
    expect(g.isTeased('bronze')).toBe(false);
    expect(g.isTeased('iron')).toBe(false);
    // Runde 3: Bronze ist Epoche 3
    expect(g.requirements('bronze')[0]).toMatchObject({ kind: 'cond', ok: false, cond: { age: 3 } });
    // Lagerfeuer gehört in die Urzeit – Runde 3, Phase 2: es kommt mit dem ersten Feuerstein
    expect(g.isVisible('lore')).toBe(false);
    g.state.stats['made:flint'] = D(1);
    g.checkDiscoveries(true);
    expect(g.isVisible('lore')).toBe(true);
    g.state.age = 2;
    g.checkDiscoveries(true);
    expect(g.isVisible('bronze')).toBe(false);
    g.state.age = 3;
    g.checkDiscoveries(true);
    expect(g.isVisible('bronze')).toBe(true);
  });

  it('Bronze: 3 Kupfer + 1 Zinn → 2 Bronze', () => {
    const g = new Game(content);
    g.state.nodes.smelter = { tier: 1, level: 1 };
    g.state.res.copper = D(30);
    g.state.res.tin = D(30);
    g.state.res.logs = D(30); // Brennholz (Verschleiß): 1 Stamm je 2 Bronze × wearPerMult
    fillWorkplaces(g);
    g.simulate(60);
    expect(g.res('bronze').toNumber()).toBeCloseTo(5, 1); // 2,5 Güsse/min
    expect(g.res('logs').toNumber()).toBeCloseTo(30 - 5 / (2 * content.balance.wearPerMult), 1);
    // Runde 3: Lager + Eingangspuffer der Schmelze
    expect(g.res('copper').toNumber() + g.buffered('copper')).toBeCloseTo(22.5, 1);
  });

  it('Rennofen wartet auf Kohle, wenn keine Köhlerei läuft', () => {
    const g = new Game(content);
    g.state.age = 3;
    g.state.nodes.ironmine = { tier: 1, level: 1 };
    g.state.nodes.bloomery = { tier: 1, level: 1 };
    g.recompute();
    g.simulate(60);
    expect(g.machines.bloomery.limit).toBe('input');
    expect(g.machines.bloomery.limitRes).toBe('coal');
  });

  it('Zeitalter-Aufstieg mit Doktrin wirkt', () => {
    const g = new Game(content);
    const a = content.ages[1];
    for (const [r, v] of Object.entries(a.cost)) g.setRes(r, D(v));
    g.state.nodes.lumberjack = { tier: 1, level: 5 };
    g.state.nodes.gatherer = { tier: 1, level: 3 };
    g.state.nodes.woodstore = { tier: 1, level: 5 };
    g.state.nodes.stonecollector = { tier: 1, level: 5 };
    g.state.nodes.hunter = { tier: 1, level: 5 };
    g.state.nodes.granary = { tier: 1, level: 4 };
    g.recompute();
    // Verflechtung: Der Aufstieg braucht einen Querschnitt (VERFLECHTUNG.md 7); Runde 3: in die Jungsteinzeit ohne Forschung
    expect(g.ageInfo().ok).toBe(false);
    expect(g.ageInfo().reqsOk).toBe(false);
    expect(g.ageInfo().tributeOk).toBe(true);
    meetAge2(g);
    expect(g.ageInfo().reqsOk).toBe(true);
    expect(g.ageInfo().ok).toBe(true);
    const prodBefore = g.stats['prod%:*'] ?? 0; // Rathaus wirkt schon
    expect(g.ageUp('craft')).toBe(true);
    expect(g.state.age).toBe(2);
    expect(g.state.doctrines[2]).toBe('craft');
    expect(g.stats['prod%:*'] - prodBefore).toBeCloseTo(0.15);
  });

  it('Bot erreicht Zeitalter 2 nicht vor 20 min und Zeitalter 3 deutlich später', () => {
    // Phase 4b (Verflechtung): Hürden, Bewohner und Querschnitts-Bedingungen ziehen beide Epochen in die Länge.
    // Phase 4c: Die Bronzezeit dauerte vorher vor allem wegen Stillständen (Stoff für Bewohner 18–20) über 12 h; ohne sie
    // gut 3 h. Zielzeiten gibt es nicht mehr (UMBAU-PLAN 2) – der Test bleibt Untergrenze gegen Abkürzungen:
    // Steinzeit mehr als 2 h, Bronzezeit mehr als 2 h (vorher: Eisenzeit erst nach dem Dreifachen der Steinzeit).
    // Runde 3: Die alte Steinzeit ist jetzt Urzeit + Jungsteinzeit. Die Untergrenze gilt für beide zusammen (Bronzezeit
    // nicht vor 2 h), jede der beiden Epochen dauert für sich mindestens 40 min.
    const r = runBot(content, { seconds: 4 * 3600 });
    const a2 = r.ages.find((a) => a.age === 2)!;
    const a3 = r.ages.find((a) => a.age === 3)!;
    expect(a2.t).toBeGreaterThan(40 * 60);
    expect(a3).toBeDefined();
    expect(a3.t - a2.t).toBeGreaterThan(40 * 60);
    // 0.7.3: Mit Nahrung ab Minute 2 (Sammler für 10 Holz) kommt der gierige Bot nach etwa 1 h 40 in die Bronzezeit
    // statt nach 2 h 14. Die Untergrenze sinkt deshalb auf 90 min; der Urzeit-Start wird in Phase 2 neu gebaut.
    expect(a3.t).toBeGreaterThan(90 * 60);
  }, 120000);
});
