// Runde 3, Phase 6.5.5: Platz nach Gebäudegröße.
// Rechnet einmalig Größe (Fußabdruck-Radius), Winkel und Radius aller Plätze neu und zieht Ringe, Mauern, Türme,
// Fluss, Wald und Berge mit. Platz-IDs, Ringe, Sektoren und die Reihenfolge der Plätze bleiben.
//
//   npx tsx scripts/karte-plaetze.ts              → nur anzeigen (Ringe, Reihen, Abweichungen)
//   npx tsx scripts/karte-plaetze.ts --schreiben  → src/data/map.ts umschreiben
//
// Einmal-Werkzeug: Es sortiert nach der alten Lage (Radius, Winkel) aus src/data/map.ts. Nach dem Umschreiben stehen
// dort die neuen Werte; ein zweiter Lauf kann dann leicht andere Reihen bilden. Ab jetzt Plätze nur noch einzeln setzen.
import { readFileSync, writeFileSync } from 'node:fs';
import { mapLandscape, mapRings, mapSlots, polar, type MapRingId, type MapSlotDef } from '../src/data/map';

/**
 * Fußabdruck (Radius in Metern) je Platz, im Verhältnis wie in echt (Richtwerte aus UMBAU-PLAN.md Phase 6.5.5):
 * winzig 2–3 (Brunnen, Schrein), klein 3,5–4,5 (Hütte, Schmiede), mittel 5–6,5 (Mühle, Lager), groß 7–8 (Tempel),
 * sehr groß 9–10 (Fabriken), Wunder 14; Zonen 6–10. Jeder Platz braucht einen Eintrag.
 */
const SIZE: Record<string, number> = {
  // Kern
  k_hall: 9, s_scribe: 4, k_library: 6.5, s_shrine: 2.5, k_temple: 7, k_fire: 2.5, k_house1: 4, k_townhall: 7,
  k_ancestor: 3, k_workshop: 5, k_university: 7, k_priests: 5, k_pilgrims: 3.5, k_siege: 6, k_observatory: 5.5,
  k_res1: 5, k_barracks: 7, k_range: 5.5, k_camp: 6, k_hospital: 5, s_warehouse: 6, k_stable: 6, k_smithy: 5,
  // Stadt · Stein
  s_stonestore: 5, s_marblestore: 5, s_stein_res1: 5, s_mason: 4.5, s_brickkiln: 4.5, s_pottery: 4, s_polisher: 4,
  s_limekiln: 4.5, s_mortar: 4, s_glass: 5.5, s_lens: 4, s_theater: 7.5, s_artists: 4.5, s_schools: 5.5, s_festivals: 6,
  s_runes: 4.5,
  // Stadt · Erz
  s_metalstore: 5, s_steelstore: 5.5, s_erz_res1: 5, s_smelter: 5, s_foundry: 5.5, s_bellfoundry: 5.5, s_banesmith: 4.5,
  s_wire: 6, s_cable: 6.5, s_crystal: 5.5, s_sanctum: 10, s_electro: 7, s_electronics: 7, s_optics: 6, s_battery: 7,
  s_erz_res3: 5,
  // Stadt · Eisen
  s_treasury: 5, s_toolstore: 4.5, s_eisen_res1: 5, s_bloomery: 4, s_forge: 4.5, s_toolsmith: 4.5, s_steelworks: 5.5,
  s_mint: 5, s_blastfurnace: 7.5, s_hammer: 5.5, s_cartwright: 4.5, s_roads: 4, s_conveyor: 4.5, s_depotstore: 6,
  s_scrap: 6.5, s_eisen_res2: 5,
  // Stadt · Waffen
  s_armorystore: 5, s_magazine: 5, s_waffen_res1: 5, s_workbench: 3, s_tipmaker: 3.5, s_bowyer: 4, s_armorer: 4,
  s_weaponsmith: 4.5, s_plater: 4.5, s_longbow: 4, s_saltpeter: 5, s_powdermill: 5.5, s_cannonfoundry: 6.5,
  s_gunsmith: 4.5, s_fletcher: 3.5,
  // Stadt · Nahrung
  s_granary: 4.5, s_coldstore: 6, s_nahrung_res1: 5, s_well: 2, s_oven: 3, s_pickling: 4, s_saltworks: 5, s_mill: 6,
  s_bakery: 4.5, s_brewery: 6, s_potash: 4.5, s_apothecary: 4, s_alchemy: 4.5, s_shadow: 4.5, s_smokehouse: 4,
  // Stadt · Vieh
  s_barn: 6, s_tankstore: 6, s_vieh_res1: 5, s_tannery: 4.5, s_lightchamber: 5, s_academy: 7, s_vieh_res2: 5,
  s_elders: 6, s_ritual: 5, s_cleanstore: 5.5, s_vieh_res3: 5, s_rocketfuel: 7, s_hellmaw: 7, l_ley3: 3,
  // Stadt · Textil
  s_reedstore: 4.5, s_textil_res1: 5, s_decay: 4, s_ropery: 5, s_weaver: 5, s_linen: 4, s_textil_res2: 5, s_fulling: 5,
  s_dyeworks: 5, s_parchment: 4, s_textil_res3: 5, s_monastery: 8, s_printer: 5, s_pumpworks: 5, s_textil_res4: 5,
  // Stadt · Holz
  s_woodstore: 5, s_holz_res1: 5, s_charcoal: 4.5, s_sawmill: 6, s_platemill: 6, s_glue: 4, s_carpentry: 5.5, s_pitch: 4,
  s_cooper: 4, s_papermill: 5.5, s_ink: 3.5, s_artifact: 4.5, s_golem: 7, s_holz_res2: 5,
  // Ring · Stein
  r_stones: 6, r_quarry: 10, r_clay: 8, r_marble: 10, r_sand: 8, r_gravel: 7, r_pyramid: 14, r_cement: 9, r_concrete: 6,
  r_datacenter: 8, r_ailab: 7, r_ethics: 5.5, r_refinery: 10,
  // Ring · Erz
  r_copper: 9, r_tin: 9, r_lead: 9, r_coal: 10, r_lithium: 9, r_mana: 6, r_cathedral: 14, r_coke: 8, r_bessemer: 9,
  r_rolling: 10, r_powerplant: 10, r_siliconworks: 8, r_chipfab: 9, r_erz_res1: 8,
  // Ring · Eisen
  r_iron: 9, r_goldpan: 6, r_goldmine: 9, r_dome: 14, r_palace: 14, r_stud: 9, l_ley1: 4, r_steam: 6, r_factory: 9,
  r_locoworks: 10, r_engines: 9, r_vehicles: 9, r_robots: 9, r_nanolab: 6,
  // Ring · Waffen
  r_sulfur: 8, r_oilrig: 6, l_ley2: 4, r_tower: 14, r_hellgate: 14, r_heavengate: 14, r_arms: 8, r_ammo: 8, r_balloon: 10,
  r_armorworks: 9, r_drones: 7, r_rockets: 9, r_waffen_res3: 8,
  // Ring · Nahrung
  r_hunt: 10, r_bushes: 8, r_field: 10, r_oats: 10, r_herbs: 7, r_elevator: 14, r_cannery: 8, r_chemfactory: 9,
  r_chemworks: 9, r_pharma: 8, r_tires: 8, r_solar: 8, r_fusion: 10,
  // Ring · Vieh
  r_pen: 7, r_cattle: 10, r_chickens: 6, r_shipyard: 9, r_oxen: 10, f_wheel1: 3,
  // Ring · Textil
  r_pasture: 10, r_flax: 10, r_sheep: 9, r_reeds: 6, r_fish: 4.5, r_dyegarden: 7, f_wheel2: 3, f_wheel3: 3, f_wheel4: 3,
  // Ring · Holz
  r_lumber: 10, r_forest: 9, l_ley4: 4, s_windmill: 6,
};

/** Abstand zwischen zwei Fußabdrücken (Höfe, Wege), zu Straßen und zu Mauern/Türmen. */
const GAP = 2;
const WALL_GAP = 3;
const TOWER = 1.8;

/** Am Fluss: Wasserräder stehen im Fluss, Werft, Fischer und Schilf direkt am Ufer (Wasserseite zum Fluss). */
const RIVER_SLOTS = new Set(['f_wheel1', 'f_wheel2', 'f_wheel3', 'f_wheel4', 'r_shipyard', 'r_fish', 'r_reeds']);

const SECTORS: Record<string, [number, number]> = {
  stein: [0, 45], erz: [45, 90], eisen: [90, 135], waffen: [135, 180],
  nahrung: [180, 225], vieh: [225, 270], textil: [270, 315], holz: [315, 360],
};

const L = mapLandscape.roads;
const roadHalf = (axis: number) => (axis % 360 === L.gate ? L.gateHalfWidth : L.halfWidth);
const deg = (rad: number) => (rad * 180) / Math.PI;
const round1 = (x: number) => Math.round(x * 10) / 10;

interface Placed { id: string; angle: number; radius: number; size: number }

/**
 * Füllt einen Winkelbereich [from, to] (beide Ränder Straßen) Reihe für Reihe von innen nach außen.
 * Jede Reihe ist ein Bogen; ein Platz kommt in die aktuelle Reihe, solange alle hineinpassen, sonst beginnt die nächste.
 */
function packWedge(items: MapSlotDef[], from: number, to: number, start: number, roadFrom: number, roadTo: number): { placed: Placed[]; end: number } {
  const placed: Placed[] = [];
  let rowStart = start;
  let row: MapSlotDef[] = [];
  const fits = (list: MapSlotDef[]) => {
    const maxS = Math.max(...list.map((s) => SIZE[s.id]));
    const c = rowStart + maxS;
    const clear = (s: MapSlotDef, axis: number) => deg(Math.asin(Math.min(1, (SIZE[s.id] + roadHalf(axis) + GAP / 2) / c)));
    const a0 = from + clear(list[0], roadFrom);
    const a1 = to - clear(list[list.length - 1], roadTo);
    const need = list.reduce((sum, s) => sum + 2 * deg(Math.asin(Math.min(1, (SIZE[s.id] + GAP / 2) / c))), 0);
    return { ok: a1 - a0 >= need, c, a0, a1, need, maxS };
  };
  const flush = () => {
    if (!row.length) return;
    const f = fits(row);
    // Platz übrig: gleichmäßig zwischen die Gebäude und an die Ränder verteilen
    const slack = (f.a1 - f.a0 - f.need) / (row.length + 1);
    let a = f.a0 + slack;
    for (const s of row) {
      const w = 2 * deg(Math.asin(Math.min(1, (SIZE[s.id] + GAP / 2) / f.c)));
      placed.push({ id: s.id, angle: round1(a + w / 2), radius: round1(f.c), size: SIZE[s.id] });
      a += w + slack;
    }
    rowStart = f.c + f.maxS + GAP;
    row = [];
  };
  for (const s of items) {
    if (row.length && !fits([...row, s]).ok) flush();
    row.push(s);
    // Ein einzelner Platz passt immer irgendwann: Reihe weiter außen beginnen, bis er Platz hat
    while (!fits(row).ok) rowStart += 1;
  }
  flush();
  return { placed, end: rowStart - GAP };
}

const order = (a: MapSlotDef, b: MapSlotDef, base = 0) =>
  a.radius - b.radius || ((a.angle - base + 360) % 360) - ((b.angle - base + 360) % 360);

export function computeLayout() {
  for (const s of mapSlots) if (SIZE[s.id] === undefined) throw new Error(`Größe fehlt: ${s.id}`);
  const out = new Map<string, Placed>();
  const rings: Record<MapRingId, { inner: number; outer: number }> = {} as never;

  // Kern: Hauptgebäude in der Mitte, die übrigen Plätze im Kreis darum (nur die Torstraße im Süden unterbricht)
  const hall = mapSlots.find((s) => s.id === 'k_hall')!;
  out.set(hall.id, { id: hall.id, angle: 0, radius: 0, size: SIZE[hall.id] });
  const kern = mapSlots.filter((s) => s.ring === 'kern' && s.id !== 'k_hall').sort((a, b) => order(a, b, 180));
  const k = packWedge(kern, 180, 540, SIZE[hall.id] + GAP + 1, 180, 180);
  for (const p of k.placed) out.set(p.id, { ...p, angle: round1(p.angle % 360) });
  const kernOuter = Math.ceil(k.end + WALL_GAP + TOWER + 1);
  rings.kern = { inner: 0, outer: kernOuter };

  // Stadt und Ring: je Sektor eigener Keil zwischen zwei Straßen
  let inner = kernOuter;
  for (const ring of ['stadt', 'ring'] as const) {
    let end = inner;
    for (const [sec, [from, to]] of Object.entries(SECTORS)) {
      const items = mapSlots.filter((s) => s.ring === ring && s.sector === sec && !RIVER_SLOTS.has(s.id)).sort((a, b) => order(a, b));
      if (!items.length) continue;
      const w = packWedge(items, from, to, inner + WALL_GAP + TOWER, from, to);
      for (const p of w.placed) out.set(p.id, p);
      end = Math.max(end, w.end);
      if (process.env.DEBUG) console.log(ring, sec, items.length, Math.round(w.end), [...new Set(w.placed.map((p) => p.radius))].join(' '));
    }
    const outer = Math.ceil(end + WALL_GAP + TOWER + 1);
    rings[ring] = { inner, outer };
    inner = outer;
  }

  // Fluss: alte Linie, radial so weit nach außen geschoben, dass er hinter den Weiden und Feldern im Westen fließt
  const oldRing = mapRings.find((r) => r.id === 'ring')!;
  const west = [...out.values()].filter((p) => p.angle >= 225 && p.angle < 315 && mapSlots.find((s) => s.id === p.id)!.ring === 'ring');
  const westEnd = Math.max(...west.map((p) => p.radius + p.size));
  const riverMin = Math.min(...mapLandscape.river.points.map(([, r]) => r));
  const riverScale = (westEnd + 16 + mapLandscape.river.halfWidth) / riverMin;
  const river = mapLandscape.river.points.map(([a, r]) => [a, round1(r * riverScale)] as [number, number]);

  // Am Fluss: Wasserräder im Fluss, Ufer-Gebäude direkt am Innenufer (Abstand zur Flussmitte = halbe Breite + Fußabdruck)
  const riverPts = river.map(([a, r]) => polar(a, r));
  const riverDist = (a: number, r: number) => {
    const { x, z } = polar(a, r);
    let best = Infinity;
    for (let i = 0; i + 1 < riverPts.length; i++) {
      const p = riverPts[i], q = riverPts[i + 1];
      const dx = q.x - p.x, dz = q.z - p.z;
      const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)));
      best = Math.min(best, Math.hypot(x - (p.x + t * dx), z - (p.z + t * dz)));
    }
    return best;
  };
  for (const s of mapSlots.filter((x) => RIVER_SLOTS.has(x.id))) {
    const size = SIZE[s.id];
    // Flussmitte auf diesem Winkel: kleinster Abstand von innen nach außen
    let mid = rings.stadt.outer;
    for (let r = rings.stadt.outer; r < rings.ring.outer + 200; r += 0.1) if (riverDist(s.angle, r) < riverDist(s.angle, mid)) mid = r;
    let radius = mid;
    if (s.model !== 'waterwheel') {
      const want = mapLandscape.river.halfWidth + size + 0.3;
      radius = mid;
      while (riverDist(s.angle, radius) < want) radius -= 0.1;
      radius = Math.floor(radius * 10) / 10;
    }
    out.set(s.id, { id: s.id, angle: s.angle, radius: round1(radius), size });
  }

  const scale = rings.ring.outer / oldRing.outer;
  return { out, rings, river, scale, riverScale };
}

function main() {
  const { out, rings, river, scale, riverScale } = computeLayout();
  console.log('Ringe:', rings, 'Maßstab außen ×', scale.toFixed(2), 'Fluss ×', riverScale.toFixed(2));
  console.log('Fluss:', JSON.stringify(river));
  if (!process.argv.includes('--schreiben')) {
    for (const s of mapSlots) {
      const p = out.get(s.id)!;
      console.log(`${s.id.padEnd(16)} ${String(s.size).padStart(4)} → ${String(p.size).padStart(4)}  ${polar(p.angle, p.radius).x.toFixed(0).padStart(5)}/${polar(p.angle, p.radius).z.toFixed(0).padStart(5)}  r ${p.radius}`);
    }
    return;
  }
  const file = 'src/data/map.ts';
  let src = readFileSync(file, 'utf8');
  for (const p of out.values()) {
    const re = new RegExp(`(\\{ id: '${p.id}', ring: '\\w+', sector: '\\w+', )angle: [\\d.]+, radius: [\\d.]+, size: [\\d.]+`);
    if (!re.test(src)) throw new Error(`Platz nicht gefunden: ${p.id}`);
    src = src.replace(re, `$1angle: ${p.angle}, radius: ${p.radius}, size: ${p.size}`);
  }
  writeFileSync(file, src);
  console.log(`${out.size} Plätze in ${file} geschrieben. Ringe, Mauern, Türme, Fluss, Wald und Berge bitte mit den Werten oben setzen.`);
}

main();
