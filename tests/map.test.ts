import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import {
  mapLandscape, mapRings, mapSectors, mapSlots, mapTowerNodes, mapTowerRows, mapPlots, plotLocal, plotsAt, mapWalls, towerSlotNode, polar, riverDistance, roadDistance,
  towerAngles, towerMapAngles, TOWER_SIZE, TOWER_GATE_DIST, GATE_HALF, wallMaterial, fillStage, FILL_STAGES, slotRadius, slotSize, type MapSlotDef,
} from '../src/data/map';
import { layoutFromGame, placeTowers } from '../src/map3d/layout';
import { grundHeightAt, splatKey } from '../src/map3d/grund';
import { backLink, cameFromMap, mapLink, nodeLink, parseNodeLink, wantsNewBuildings } from '../src/map3d/link';
import { Game } from '../src/engine/game';
import { newState } from '../src/engine/state';

const nodeIds = new Set(content.nodes.map((n) => n.id));
const xy = (angle: number, radius: number) => polar(angle, radius);
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

// Runde 3, Phase 1.5: Der Bebauungsplan ersetzt die Plätze des Prototyps; die alten Platz-IDs bleiben erhalten.
describe('3D-Karte: Bebauungsplan', () => {
  it('Platz-IDs sind eindeutig', () => {
    const ids = [...mapSlots.map((s) => s.id), ...mapWalls.map((w) => w.id)];
    for (const row of mapTowerRows) for (let i = 1; i <= row.count; i++) ids.push(`t_${row.ring}_${i}`);
    expect(new Set(ids).size).toBe(ids.length);
  });

  // Phase 6.5.5 (Spieler, 17.12.): Lage und Größe einmalig nach Gebäudegröße neu berechnet (scripts/karte-plaetze.ts),
  // map-ids.json hält seitdem die neue Lage fest. Die IDs bleiben, jede weitere Verschiebung ist ab hier ein Fehler.
  it('IDs sind stabil: jeder einmal vergebene Platz bleibt mit Winkel und Radius erhalten', () => {
    const snap = JSON.parse(readFileSync(new URL('./map-ids.json', import.meta.url), 'utf8')) as Record<string, [number, number]>;
    const now = new Map<string, [number, number]>(mapSlots.map((s) => [s.id, [s.angle, s.radius]]));
    for (const w of mapWalls) now.set(w.id, [0, w.radius]);
    for (const [id, pos] of Object.entries(snap)) expect(now.get(id), id).toEqual(pos);
    // Die Plätze des Prototyps (vor Phase 1.5) gibt es weiter
    for (const id of ['k_hall', 'k_fire', 'k_house1', 'k_townhall', 'k_hospital', 'k_barracks', 'k_range', 'k_stable', 'k_smithy', 'k_camp',
      's_sawmill', 's_platemill', 's_woodstore', 's_mason', 's_stonestore', 's_smelter', 's_foundry', 's_metalstore', 's_bloomery', 's_charcoal',
      's_mint', 's_tipmaker', 's_fletcher', 's_bowyer', 's_granary', 's_windmill', 's_weaver', 's_ropery', 's_warehouse', 's_scribe', 's_shrine',
      'r_forest', 'r_bushes', 'r_quarry', 'r_stones', 'r_copper', 'r_tin', 'r_iron', 'r_goldpan', 'r_hunt', 'r_field', 'r_pasture', 'r_fish', 'r_reeds',
      'w_inner', 'w_middle', 'w_outer']) expect(now.has(id), id).toBe(true);
  });

  it('Knoten existieren, geplante Knoten noch nicht, Epoche = Epoche des Knotens', () => {
    const cat = new Map(content.categories.map((c) => [c.id, c.ring]));
    for (const s of mapSlots) {
      expect(!!s.node && !!s.planned, s.id).toBe(false);
      if (s.node) {
        expect(nodeIds.has(s.node), s.node).toBe(true);
        const n = content.nodes.find((x) => x.id === s.node)!;
        expect(s.age, s.id).toBe(Math.max(n.ring ?? 0, cat.get(n.category) ?? 1));
      }
      // Gibt es den geplanten Knoten inzwischen, muss die einführende Phase `node` statt `planned` setzen.
      if (s.planned) expect(nodeIds.has(s.planned), `${s.id}: ${s.planned} gibt es schon – node setzen`).toBe(false);
      if (!s.reserve) expect(s.age >= 1 && s.age <= 10, s.id).toBe(true);
    }
    for (const w of mapWalls) if (w.node) expect(nodeIds.has(w.node), w.node).toBe(true);
    for (const t of mapTowerNodes) expect(nodeIds.has(t), t).toBe(true);
  });

  it('jeder Platz liegt ganz in seinem Ring und in seinem Sektor', () => {
    for (const s of mapSlots) {
      const r = mapRings.find((x) => x.id === s.ring)!;
      if (s.radius > 0) expect(s.radius - s.size >= r.inner && s.radius + (s.shift ?? 0) + (s.grow ?? s.size) <= r.outer, s.id).toBe(true);
      if (s.sector === 'kern') { expect(s.ring, s.id).toBe('kern'); continue; }
      const sec = mapSectors.find((x) => x.id === s.sector)!;
      expect(s.angle >= sec.from && s.angle < sec.to, s.id).toBe(true);
    }
  });

  /** Platz, den ein Gebäude mit der höchsten Ausbaustufe braucht. */
  const room = (s: MapSlotDef) => s.grow ?? s.size;
  /** Abstand der Mitte in voller Größe. */
  const full = (s: MapSlotDef) => slotRadius(s, 9);
  it('Plätze, die beim Wachsen nach außen rücken, stoßen auf keiner Stufe an, egal wie weit ihre Nachbarn sind', () => {
    for (const a of mapSlots.filter((s) => s.shift)) for (const b of mapSlots) {
      if (a === b) continue;
      for (let i = 1; i <= 6; i++) for (let j = 1; j <= 6; j++) {
        const gap = dist(xy(a.angle, slotRadius(a, i)), xy(b.angle, slotRadius(b, j))) - slotSize(a, i) - slotSize(b, j) - (b.free ?? 0);
        expect(gap, `${a.id} Stufe ${i} ↔ ${b.id} Stufe ${j}`).toBeGreaterThanOrEqual(-1e-6);
      }
    }
  });
  it('keine Überlappung: Plätze, Türme, Mauern, Straßen und Fluss', () => {
    const towers = mapTowerRows.flatMap((row) => towerMapAngles(row).map((a) => ({ ...xy(a, row.radius), id: `t_${row.ring}` })));
    for (let i = 0; i < mapSlots.length; i++) {
      const a = mapSlots[i], pa = xy(a.angle, full(a));
      for (let j = i + 1; j < mapSlots.length; j++) {
        const b = mapSlots[j];
        // Phase 6.5.5: um Gotteshäuser bleibt ihr freier Platz (`free`) unbebaut
        expect(dist(pa, xy(b.angle, full(b))) >= room(a) + room(b) + (a.free ?? 0) + (b.free ?? 0), `${a.id} ↔ ${b.id}`).toBe(true);
      }
      for (const t of towers) expect(dist(pa, t) >= room(a) + TOWER_SIZE, `${a.id} ↔ Turm ${t.id}`).toBe(true);
      for (const w of mapWalls) if (a.radius > 0) expect(Math.abs(full(a) - w.radius) >= room(a) + 0.6, `${a.id} ↔ ${w.id}`).toBe(true);
      const road = roadDistance(pa.x, pa.z);
      expect(road.dist >= room(a) + road.half, `${a.id} ↔ Straße`).toBe(true);
      // Wasserräder stehen im Fluss, alles andere am Ufer oder weiter weg
      if (a.model !== 'waterwheel') expect(riverDistance(pa.x, pa.z) >= a.size + mapLandscape.river.halfWidth, `${a.id} ↔ Fluss`).toBe(true);
      else expect(riverDistance(pa.x, pa.z) < 1, `${a.id} steht im Fluss`).toBe(true);
    }
  });

  it('jeder Sektor hat mindestens einen Reserveplatz', () => {
    for (const sec of [...mapSectors.map((s) => s.id), 'kern'] as const) {
      expect(mapSlots.some((s) => s.sector === sec && s.reserve), sec).toBe(true);
    }
  });

  it('Türme: 8/12/16, Turm 1 auf der Wellenseite (Süden), Turm 2 gegenüber', () => {
    expect(mapTowerRows.map((r) => r.count)).toEqual([8, 12, 16]);
    for (const row of mapTowerRows) {
      const a = towerAngles(row.count);
      expect(new Set(a).size).toBe(row.count);
      expect(a[0]).toBe(180);
      expect(a[1]).toBe(0);
    }
  });

  it('Phase 6.5.5: Türme stehen rechts und links neben den Toren, nie im Tor', () => {
    const dist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
    expect(mapTowerRows[0].gates).toEqual([0, 90, 180, 270]);
    for (const row of mapTowerRows) {
      const a = towerMapAngles(row);
      expect(new Set(a).size, row.ring).toBe(row.count);
      const flank = (TOWER_GATE_DIST / row.radius) * (180 / Math.PI);
      const half = (GATE_HALF / row.radius) * (180 / Math.PI);
      for (const t of a) {
        // jeder Turm flankiert ein Tor und steht außerhalb der Toröffnung
        expect(row.gates.some((g) => Math.abs(dist(t, g) - flank) < 0.1), `${row.ring} ${t}`).toBe(true);
        for (const g of row.gates) expect(dist(t, g) > half, `${row.ring} ${t}`).toBe(true);
      }
      // Turm 1 auf der Wellenseite (Süden), Turm 2 gegenüber – wie die Bau-Reihenfolge
      expect(dist(a[0], 180)).toBeLessThan(flank + 0.1);
      expect(dist(a[1], 0)).toBeLessThan(flank + 0.1);
    }
    // Kernmauer: 4 Tore mit je zwei Türmen
    const kern = towerMapAngles(mapTowerRows[0]);
    for (const g of mapTowerRows[0].gates) expect(kern.filter((t) => dist(t, g) < 10).length, String(g)).toBe(2);
  });

  it('die drei räumlichen Ringe bleiben', () => {
    expect(mapRings.map((r) => r.id)).toEqual(['kern', 'stadt', 'ring']);
  });
});

describe('3D-Karte: Vollständigkeit', () => {
  const names = new Map<string, string>();
  for (const s of mapSlots) {
    names.set(s.name, s.id);
    for (const a of s.aka ?? []) names.set(a, s.id);
  }
  // Einträge der Spalte „Gebäude“, die kein eigener Platz sind (mit Grund)
  const notAPlace: Record<string, string> = {
    'Wald-Knoten': 'Landschaft: der Wald im Sektor Holz',
    'Bau': 'Kühlhaus wird gebaut, Platz „Kühlhaus“',
    'Großbau': 'Fusionsreaktor, Platz „Fusionsreaktor“',
    'Großguss': 'Teamjob in der Glockengießerei',
    'Zweimann-Säge': 'Teamjob in der Zimmerei',
    'Leitstand': 'Teamjob in der Raffinerie',
    'jedes Gebäude': 'Schrott fällt überall an',
    'dessen Werkzeug': 'Teil von „jedes Gebäude, dessen Werkzeug oder Maschine verschleißt“',
    'Maschine verschleißt': 'wie oben',
    'jedes Nahrungslager': 'verdorbene Nahrung, kein Gebäude',
  };

  it('jedes Gebäude aus docs/REZEPTE.md hat einen Platz', () => {
    const doc = readFileSync(new URL('../docs/REZEPTE.md', import.meta.url), 'utf8');
    const missing: string[] = [];
    let count = 0;
    for (const line of doc.split('\n')) {
      if (line.startsWith('## Prüfliste')) break;
      if (!line.startsWith('| ') || line.startsWith('| Gut') || line.startsWith('|---')) continue;
      const cols = line.split('|').map((c) => c.trim());
      if (cols.length < 6) continue;
      const cell = cols[4].replace(/\*\*[^*]*\*\*/g, '').replace(/\([^)]*\)/g, '');
      for (let part of cell.split(/[,/;]| und | oder /)) {
        part = part.trim().replace(/^\*+|\*+$/g, '').trim();
        if (!part || part === '–') continue;
        count++;
        if (!names.has(part) && !(part in notAPlace)) missing.push(part);
      }
    }
    expect(count).toBeGreaterThan(150);
    expect(missing).toEqual([]);
  });

  it('jeder vorhandene Knoten mit Ort hat einen Platz', () => {
    // Runde 3, Phase 2.9: auch Lagerung (alle Lager) und die Herstellung in der Wirtschaft (Werkzeuge, Waffenkammer)
    const realmsWithPlace = new Set(['resources', 'buildings', 'faith', 'storage']);
    const catsWithPlace = new Set(['tools', 'armory']);
    // Runde 3, Phase 2: Der Wald ist Landschaft (mapLandscape.forest.node), kein Bauplatz
    // Runde 3, Phase 8: Türme stehen auf Turmplätzen (tp_*); die Turmtypen (tw_*) sind keine Bauplätze mehr
    const slotIds = mapTowerRows.flatMap((r) => Array.from({ length: r.count }, (_, i) => towerSlotNode(r.ring, i + 1)));
    const placed = new Set<string>([...mapSlots.map((s) => s.node), ...mapWalls.map((w) => w.node), ...slotIds, mapLandscape.forest.node].filter(Boolean) as string[]);
    const cats = new Map(content.categories.map((c) => [c.id, c.realm]));
    // Runde 3, Phase 2.8: Stufen-Knoten stehen auf dem Platz ihrer Stufe I (Modell je Stufe)
    const missing = content.nodes
      .filter((n) => (n.stage ?? 1) === 1)
      .filter((n) => realmsWithPlace.has(cats.get(n.category) ?? '') || catsWithPlace.has(n.category) || n.id === 'house' || n.id === 'd_wall' || n.id.startsWith('tp_'))
      .filter((n) => !placed.has(n.id))
      .map((n) => n.id);
    expect(missing).toEqual([]);
  });
});

/** Spielstand mit gesetzten Knoten. */
function game(nodes: Record<string, [number, number]> = {}, age = 1) {
  const st = newState(content);
  st.age = age;
  const g = new Game(content, st);
  // Runde 3, Phase 2.8: [Stufe, Level] setzt den Stufen-Knoten (frühere Stufen ausgereizt und abgelöst)
  for (const [id, [tier, level]] of Object.entries(nodes)) g.setStage(id, tier, level);
  g.recompute();
  return g;
}

describe('3D-Karte: Versteck', () => {
  it('neues Spiel: nur das Hauptgebäude steht, keine Türme, keine Mauer', () => {
    const l = layoutFromGame(game());
    expect(l.slots.filter((s) => s.status === 'built').map((s) => s.def.id)).toEqual(['k_hall']);
    expect(l.towers.some((t) => t.status === 'built')).toBe(false);
    expect(l.walls.some((w) => w.status === 'built')).toBe(false);
  });

  it('nicht freigeschaltet = unsichtbar, freigeschaltet = Baustelle, gebaut = Modell', () => {
    const g = game({ lumberjack: [1, 2] });
    const l = layoutFromGame(g);
    for (const s of l.slots) {
      if (s.def.reserve || s.def.planned) expect(s.status, s.def.id).toBe('hidden');
      if (!s.def.node) continue;
      const want = g.isBuilt(s.def.node) ? 'built' : g.isVisible(s.def.node) ? 'site' : 'hidden';
      expect(s.status, s.def.id).toBe(want);
    }
    expect(l.slots.find((s) => s.def.id === 'r_lumber')!.status).toBe('built');
    // „???“ im Baum (angeteasert) reicht nicht: Der Platz bleibt unsichtbar
    const teased = content.nodes.find((n) => g.isTeased(n.id) && mapSlots.some((s) => s.node === n.id));
    if (teased) expect(l.slots.find((s) => s.def.node === teased.id)!.status).toBe('hidden');
  });

  it('Stufe und Level kommen vom Knoten', () => {
    const l = layoutFromGame(game({ lumberjack: [2, 4] }));
    const s = l.slots.find((x) => x.def.id === 'r_lumber')!;
    expect([s.tier, s.level]).toEqual([2, 4]);
  });

  it('Turm n nur mit Freischaltung: erst Turm 1 (Süden), dann 1 und 2', () => {
    const shown = (g: Game) => placeTowers(g).filter((t) => t.status !== 'hidden');
    const g0 = game();
    const before = shown(g0);
    // Ohne freigeschalteten Turmtyp kein Turm; jeder sichtbare gehört zu einem freigeschalteten Typ
    for (const t of before) expect(g0.isVisible(t.node!) || g0.isBuilt(t.node!)).toBe(true);
    // Runde 3, Phase 8: Turm n = Turmplatz tp_kern_n; das Modell kommt vom Typ des Platzes
    const g1 = game({ d_wall: [1, 1], tp_kern_1: [1, 1] });
    const t1 = shown(g1);
    // Phase 6.5.5: Turm 1 steht links neben dem Südtor, Turm 2 neben dem Nordtor (nicht mehr mitten im Tor)
    const [k1, k2] = towerMapAngles(mapTowerRows[0]);
    expect(Math.abs(k1 - 180)).toBeLessThan(6);
    expect(Math.min(k2, 360 - k2)).toBeLessThan(6);
    expect(t1[0]).toMatchObject({ id: 't_kern_1', angle: k1, status: 'built', node: 'tw_wood', slot: 'tp_kern_1' });
    expect(t1.every((t) => t.node && (g1.isVisible(t.node) || g1.isBuilt(t.node)))).toBe(true);
    const g2 = game({ d_wall: [1, 1], tw_bow: [1, 1], tp_kern_1: [1, 3], tp_kern_2: [1, 1] }, 3);
    g2.setSlotType('tp_kern_1', 'wood');
    const t2 = shown(g2);
    expect(t2.slice(0, 2).map((t) => [t.id, t.angle, t.node])).toEqual([['t_kern_1', k1, 'tw_wood'], ['t_kern_2', k2, 'tw_bow']]);
    expect(t2[0].level).toBe(3);
    // Die Plätze werden lückenlos in fester Reihenfolge belegt
    const idx = t2.map((t) => t.index);
    expect(idx).toEqual(idx.map((_, i) => i + 1));
  });

  it('Mauern 1–3: unsichtbar bis freigeschaltet, Baustoff je Stufe', () => {
    expect(wallMaterial(1)).toBe('palisade');
    expect(wallMaterial(3)).toBe('stone');
    expect(wallMaterial(9)).toBe('forcefield');
    const w = (g: Game) => layoutFromGame(g).walls;
    const l1 = w(game({ d_wall: [1, 2] }));
    expect(l1[0]).toMatchObject({ id: 'w_inner', status: 'built', material: 'palisade', level: 2 });
    expect(l1[1].status).toBe('hidden');
    expect(l1[2].status).toBe('hidden');
    expect(w(game({ d_wall: [3, 1] }, 3))[0].material).toBe('stone');
    expect(w(game({ d_wall: [1, 2], d_crenel: [1, 1] }))[0].details).toContain('crenels');
  });

  it('Wald schrumpft mit dem Baumbestand', () => {
    const g = game({ forester: [1, 1] });
    const D = g.res('trees').constructor as new (n: number) => ReturnType<Game['res']>;
    const cap = g.cap('trees')!.toNumber();
    g.state.res.trees = new D(cap);
    expect(layoutFromGame(g).land.forest).toBeCloseTo(1);
    g.state.res.trees = new D(cap / 4);
    expect(layoutFromGame(g).land.forest).toBeCloseTo(0.25);
  });

  it('Lagergebäude zeigen ihren Füllstand: leer, 25, 50, 75, 100 % (Spielerwunsch 15.12.2026)', () => {
    expect(FILL_STAGES).toEqual([0, 25, 50, 75, 100]);
    expect([0, 0.1, 0.13, 0.3, 0.5, 0.7, 0.9, 1].map(fillStage)).toEqual([0, 0, 25, 25, 50, 75, 100, 100]);
    const g = game({ woodstore: [1, 1], lumberjack: [1, 1], forester: [1, 1] });
    const D = g.res('logs').constructor as new (n: number) => ReturnType<Game['res']>;
    const slot = (id: string) => layoutFromGame(g).slots.find((s) => s.def.id === id)!;
    expect(slot('s_woodstore').fill).toBe(0);
    const cap = g.cap('logs')!.toNumber();
    g.state.res.logs = new D(cap / 2);
    expect(slot('s_woodstore').fill).toBe(50);
    g.state.res.logs = new D(cap);
    expect(slot('s_woodstore').fill).toBe(100);
    // Andere Gebäude und der Förster (Wald = Landschaft) haben keinen Füllstand
    expect(slot('r_lumber').fill).toBeUndefined();
    expect(slot('r_forest').fill).toBeUndefined();
  });

  it('Ley-Knoten erst ab Epoche 10, Straßen ab Epoche 4 gepflastert', () => {
    expect(layoutFromGame(game({}, 9)).land.ley).toBe(false);
    expect(layoutFromGame(game({}, 10)).land.ley).toBe(true);
    expect(layoutFromGame(game({}, 3)).land.paved).toBe(false);
    expect(layoutFromGame(game({}, 4)).land.paved).toBe(true);
  });
});

describe('3D-Karte: Tipp → Knoten', () => {
  it('Link zum Knoten und zurück zur Karte', () => {
    const link = nodeLink('sawmill', 's_sawmill');
    expect(link.startsWith('./index.html?')).toBe(true);
    expect(parseNodeLink(link.slice(link.indexOf('?')))).toEqual({ node: 'sawmill', slot: 's_sawmill' });
    expect(parseNodeLink('?node=hunter')).toEqual({ node: 'hunter', slot: null });
    expect(parseNodeLink('')).toBeNull();
    expect(mapLink('s_sawmill')).toBe('./karte.html?slot=s_sawmill');
    expect(mapLink(null)).toBe('./karte.html');
  });

  it('Zurück-Pfeil der Karte führt ins laufende Spiel, nicht auf den Startbildschirm', () => {
    expect(cameFromMap(backLink().slice(backLink().indexOf('?')))).toBe(true);
    expect(parseNodeLink(backLink().slice(backLink().indexOf('?')))).toBeNull();
    expect(cameFromMap('')).toBe(false);
    const html = readFileSync(new URL('../karte.html', import.meta.url), 'utf8');
    expect(html).toContain(`href="${backLink()}"`);
  });

  it('jeder Knoten eines Platzes liegt in einer Kategorie (der Sprung findet ihn)', () => {
    const cats = new Set(content.categories.map((c) => c.id));
    for (const s of mapSlots) if (s.node) expect(cats.has(content.nodes.find((n) => n.id === s.node)!.category), s.id).toBe(true);
  });
});

describe('3D-Karte: Modelle', () => {
  it('alles bis Epoche 2 hat ein fertiges Modell, spätere Plätze bekommen einen Platzhalter', () => {
    for (const s of mapSlots) if (!s.reserve && s.age <= 2) expect(s.model, s.id).toBeTruthy();
  });

  it('jedes Modell passt bei jeder Stufe und jedem Level auf seinen Platz', async () => {
    const { buildSlotModel, footprint } = await import('../src/map3d/models');
    const seen = new Set<string>();
    for (const s of mapSlots) {
      const key = `${s.model}-${s.size}`;
      if (s.reserve || seen.has(key)) continue;
      seen.add(key);
      for (const tier of [1, 3, 6]) for (const level of [1, 5, 12]) {
        const obj = buildSlotModel(s.model, s.size, tier, level, [], 0x888888, s.age);
        expect(footprint(obj) <= s.size + 0.01, `${s.id} Stufe ${tier} Level ${level}`).toBe(true);
      }
    }
  });
});

describe('Schalter „Gebäude auf der Karte“', () => {
  it('gilt aus den Einstellungen, die Adresse geht vor', () => {
    const on = JSON.stringify({ theme: 'time', newBuildings: true });
    expect(wantsNewBuildings('', on)).toBe(true);
    expect(wantsNewBuildings('?slot=s_pottery', on)).toBe(true);
    expect(wantsNewBuildings('?bau=0', on)).toBe(false);
    expect(wantsNewBuildings('?bau=1', null)).toBe(true);
    expect(wantsNewBuildings('', null)).toBe(false);
    expect(wantsNewBuildings('', '{}')).toBe(false);
    expect(wantsNewBuildings('', 'kaputt')).toBe(false);
  });
});

describe('Boden-Maske nur bei Bedarf neu zeichnen', () => {
  it('Füllstand, Stufe und Level ändern sie nicht, ein neues Gebäude schon', () => {
    const layout = layoutFromGame(new Game(content));
    const key = splatKey(layout);
    const same = { ...layout, slots: layout.slots.map((s) => ({ ...s, level: s.level + 1, tier: 2, fill: 3 as never })) };
    expect(splatKey(same)).toBe(key);
    const i = layout.slots.findIndex((s) => s.status !== 'built');
    const built = { ...layout, slots: layout.slots.map((s, k) => (k === i ? { ...s, status: 'built' as const } : s)) };
    expect(splatKey(built)).not.toBe(key);
    expect(splatKey({ ...layout, land: { ...layout.land, paved: !layout.land.paved } })).not.toBe(key);
    expect(splatKey(layout, new Set(['r_lumber']))).not.toBe(key);
  });
});

// Gruppe 3.2 (Spieler, 22.12.): Feld und Pferch werden mit den Epochen größer
describe('3D-Karte: Äcker und Koppeln', () => {
  const area = (slot: string, age: number) => plotsAt(age).filter((p) => p.slot === slot).reduce((n, p) => n + p.w * p.d, 0);
  const edge = (p: (typeof mapPlots)[number]) => {
    const out: Array<{ x: number; z: number }> = [], c = polar(p.angle, p.radius), a = (-p.angle * Math.PI) / 180;
    for (let i = -8; i <= 8; i++) for (let j = -8; j <= 8; j++) { const x = (i / 16) * p.w, z = (j / 16) * p.d; out.push({ x: c.x + x * Math.cos(a) + z * Math.sin(a), z: c.z - x * Math.sin(a) + z * Math.cos(a) }); }
    return out;
  };

  it('kommen erst ab der Bronzezeit dazu und werden in den ausgearbeiteten Epochen nie weniger', () => {
    for (const slot of ['r_field', 'r_pen']) {
      expect(area(slot, 2)).toBe(0);
      expect(area(slot, 3)).toBeGreaterThan(600);
      for (let age = 4; age <= 6; age++) expect(area(slot, age), `${slot} E${age}`).toBeGreaterThanOrEqual(area(slot, age - 1));
    }
  });

  it('wachsen im Mittelalter weiter, auch bei Haferfeld, Schäferei und Gestüt, und verschwinden später nicht', () => {
    expect(area('r_field', 5)).toBeGreaterThan(area('r_field', 4) + 1000);
    expect(area('r_pen', 5)).toBeGreaterThan(area('r_pen', 4) + 1000);
    for (const slot of ['r_oats', 'r_sheep', 'r_stud']) { expect(area(slot, 4)).toBe(0); expect(area(slot, 5)).toBeGreaterThan(1000); }
    for (const slot of ['r_field', 'r_pen', 'r_oats', 'r_sheep', 'r_stud']) for (let age = 6; age <= 10; age++) expect(area(slot, age), `${slot} in Epoche ${age}`).toBeGreaterThan(300);
  });

  it('halten Abstand zu Gebäuden ihrer Zeit, Straßen, Mauern, Fluss und zueinander', () => {
    for (const p of mapPlots) {
      const pts = edge(p), last = (p.until ?? 11) - 1, gap = (x: number, z: number) => { const l = plotLocal(p, x, z); return Math.hypot(Math.max(0, Math.abs(l.x) - p.w / 2), Math.max(0, Math.abs(l.z) - p.d / 2)); };
      for (const s of mapSlots) { if (s.reserve || s.age > last) continue; const c = polar(s.angle, s.radius); expect(gap(c.x, c.z) - (s.grow ?? s.size) - (s.free ?? 0), `${p.kind} an ${s.id}`).toBeGreaterThan(1); }
      for (const q of pts) {
        const road = roadDistance(q.x, q.z);
        expect(road.dist - road.half).toBeGreaterThan(4);
        expect(riverDistance(q.x, q.z) - mapLandscape.river.halfWidth).toBeGreaterThan(4);
        for (const w of mapWalls) expect(Math.abs(Math.hypot(q.x, q.z) - w.radius)).toBeGreaterThan(4);
        expect(grundHeightAt(q.x, q.z)).toBeCloseTo(0, 5);
        for (const o of mapPlots) if (o !== p && o.from <= last && p.from < (o.until ?? 11)) { const l = plotLocal(o, q.x, q.z); expect(Math.abs(l.x) > o.w / 2 || Math.abs(l.z) > o.d / 2, `${p.kind} in ${o.kind}`).toBe(true); }
      }
    }
  });
});
