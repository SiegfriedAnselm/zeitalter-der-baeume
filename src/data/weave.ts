import type { Cond, CostDef, Effect, Id, NodeDef, Wear } from '../engine/types';
import { balance } from './balance';

/**
 * Verflechtung (VERFLECHTUNG.md Abschnitt 4, Epoche 1–3): je Knoten eine eigene Kostenleiter, Hürden, Verschleiß
 * und Querverbindungen. Die Tabelle wird beim Zusammenbau der Inhalte auf die Knoten gelegt (`weave`).
 *
 * - `ladder`: Zusatz-Rohstoffe ab Level 2 / 4 / 5 (kumulativ). Als Liste: Menge = Anteil aus `balance.ladderShares`
 *   × Durchschnitt der Grundkosten von Stufe I; als Objekt: feste Mengen (auf Grundkosten-Niveau).
 *   Der frühere Zweit-Rohstoff (`cost.second`) geht darin auf.
 * - `l5` / `l4` / `l1`: Hürde für dieses Level, `t2` / `t3`: Hürde für den Stufenwechsel.
 * - `wear`: Betriebsstoff ab Stufe II (`fromTier`), 1 Stück je `per` Stück Ertrag.
 * - `push`: Querverbindung – +Anteil je Gesamtlevel dieses Knotens auf einen Knoten in einem anderen Baum.
 */
interface Weave {
  ladder: Record<number, Id[] | Record<Id, number>>;
  l1?: Cond;
  l4?: Cond;
  l5?: Cond;
  t2?: Cond;
  t3?: Cond;
  wear?: Wear;
  push?: Record<string, number>;
}

// ------------------------------------------------------------ Kurzschreibweisen
const R = (id: Id): Cond => ({ flag: 'research:' + id });
const N = (id: Id, level = 1, tier = 1): Cond => ({ node: id, level, tier });
const all = (...c: Cond[]): Cond => ({ all: c });
/** Bewohner-Fähigkeit: Geselle ≥ 40 %, Meister ≥ 60 % (VERFLECHTUNG.md 1). */
const journeyman = (job: Id): Cond => ({ skill: job, gte: 0.4 });
const master = (job: Id): Cond => ({ skill: job, gte: 0.6 });
const tools = (per: number, fromTier = 2): Wear => ({ res: 'tools', per, fromTier });

export const weaves: Record<Id, Weave> = {
  // ---------------------------------------------------------------- Holz
  forester: { ladder: { 4: ['food'], 5: ['ropes'] }, l5: R('forestcare'), t2: R('carpentry'), t3: R('forestry'), push: { hunter: 0.03 } },
  lumberjack: {
    ladder: { 2: ['food'], 4: ['stone'], 5: ['ropes'] },
    l5: all(R('forestcare'), journeyman('woodcutter')),
    t2: all(R('carpentry'), N('forester', 1, 2)),
    t3: all(R('forestry'), N('b_camp', 5)),
    wear: tools(200),
    push: { charcoal: 0.03 },
  },
  sawmill: {
    ladder: { 2: ['stone', 'ropes'], 4: ['blocks'], 5: ['food'] },
    l5: R('knots'),
    t2: all(R('carpentry'), N('mason', 3)),
    t3: all(R('forestry'), { res: 'tools', gte: 50 }),
    wear: tools(150),
    push: { fletcher: 0.05 },
  },
  platemill: {
    ladder: { 2: ['stone'], 4: ['ropes'], 5: ['blocks'] },
    l5: R('glueboiling'),
    t2: all(R('carpentry'), N('sawmill', 1, 2)),
    t3: R('forestry'),
    wear: tools(60),
    push: { b_longhouse: 0.02 },
  },
  woodstore: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['blocks'] }, l5: R('storagepits'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Nahrung
  gatherer: {
    ladder: { 2: ['reed'], 4: ['ropes'], 5: ['arrowheads'] },
    l5: R('wickerwork'),
    t2: all(R('calendar'), R('pottery')),
    t3: R('ironplow'),
    push: { b_hospital: 0.02 },
  },
  hunter: {
    ladder: { 2: ['arrowheads'], 4: ['arrows'], 5: ['ropes'] },
    l5: R('trapping'),
    t2: all(R('calendar'), R('archery')),
    t3: all(R('ironplow'), N('bowyer', 3)),
    wear: { res: 'arrows', per: 20 },
    push: { sc_scout: 0.05, trap_pits: 0.03 },
  },
  fisher: {
    ladder: { 2: ['reed'], 4: ['ropes'], 5: ['planks'] },
    l5: all(R('wickerwork'), N('ropery', 3)),
    t2: R('calendar'),
    t3: R('ironplow'),
    wear: { res: 'ropes', per: 40 },
    push: { goldpan: 0.05 },
  },
  field: {
    ladder: { 2: ['stone'], 4: ['blocks'], 5: ['ropes'] },
    l5: all(R('mooncalendar'), journeyman('farmer')),
    t2: all(R('calendar'), N('b_windmill')),
    t3: all(R('ironplow'), N('cattle', 3)),
    wear: tools(100),
    push: { chickens: 0.05 },
  },
  granary: { ladder: { 2: ['stone'], 4: ['reed'], 5: ['blocks'] }, l5: R('storagepits'), t2: R('pottery'), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Stein
  stonecollector: {
    ladder: { 2: ['reed'], 4: ['ropes'], 5: ['planks'] },
    l5: N('baskets', 3),
    t2: all(R('masonry'), R('wheel')),
    t3: R('engineering'),
    push: { paths: 0.02 },
  },
  quarry: {
    ladder: { 2: ['ropes'], 4: ['plates'], 5: ['arrowheads'] },
    l5: all(R('stoneshaping'), N('d_wall', 3)),
    t2: all(R('masonry'), { res: 'tools', gte: 20 }),
    t3: all(R('engineering'), N('d_wall', 3, 2)),
    wear: tools(80),
  },
  mason: {
    ladder: { 2: ['logs'], 4: ['ropes'], 5: ['plates'] },
    l5: R('stoneshaping'),
    t2: all(R('masonry'), N('quarry', 1, 2)),
    t3: all(R('engineering'), master('stonemason')),
    wear: tools(40),
    push: { d_wall: 0.03 },
  },
  stonestore: { ladder: { 2: ['logs'], 4: ['blocks'], 5: ['plates'] }, l5: R('storagepits'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Schilf
  reedcutter: { ladder: { 2: ['food'], 4: ['arrowheads'], 5: ['planks'] }, l5: N('fisher', 3), t2: R('weaving'), t3: R('ropecraft'), push: { fisher: 0.03 } },
  ropery: {
    ladder: { 2: ['planks'], 4: ['stone'], 5: ['blocks'] },
    l5: R('knots'),
    t2: all(R('weaving'), N('weaver', 2)),
    t3: R('ropecraft'),
    push: { sawmill: 0.03 },
  },
  reedstore: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['stone'] }, l5: R('wickerwork'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Waffenkammer
  tipmaker: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['blocks'] }, l5: all(R('stoneshaping'), N('mason', 3)), t2: R('archery'), t3: R('bladehardening') },
  fletcher: {
    ladder: { 2: ['reed'], 4: ['ropes'], 5: ['plates'] },
    l5: all(N('sawmill', 4), N('tw_wood', 3)),
    t2: all(R('archery'), N('chickens')),
    t3: R('bladehardening'),
    push: { tw_wood: 0.03 },
  },
  bowyer: {
    ladder: { 2: ['leather'], 4: ['tools'], 5: ['feathers'] },
    l5: all(R('archery'), journeyman('bowyer')),
    t2: R('husbandry'),
    wear: tools(20),
    push: { b_range: 0.03 },
  },
  armorer: { ladder: { 2: ['cloth'], 4: ['tools'], 5: ['ropes'] }, l5: R('tanning'), t2: R('bladehardening'), wear: tools(15), push: { g_armor: 0.02 } },
  // Abweichung: Kohle 1 je 4 Schwerter statt 1 je 2 – sonst fräße der Waffenschmied 25 % der Köhlerei (Grenze 15 %).
  weaponsmith: { ladder: { 2: ['leather'], 4: ['tools'], 5: ['coins'] }, l5: R('bladehardening'), t2: R('damascus'), wear: { res: 'coal', per: 4 }, push: { b_smithy: 0.03 } },
  armory_store: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['bronze'] }, l5: R('archery'), t2: N('b_warehouse', 3) },

  // ---------------------------------------------------------------- Bronze
  coppermine: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['food'] }, l1: R('orelore'), l5: all(R('mining'), N('tw_wood', 3)), t2: R('alloys'), wear: tools(60) },
  tinmine: { ladder: { 2: ['ropes'], 4: ['leather'], 5: ['tools'] }, l5: all(R('mining'), N('coppermine', 4)), t2: R('alloys'), wear: tools(30) },
  // Brennholz: 1 Stamm je Guss (2 Bronze)
  smelter: { ladder: { 2: ['leather'], 4: ['tools'], 5: ['cloth'] }, l5: R('bronzecasting'), t2: all(R('alloys'), N('charcoal')), wear: { res: 'logs', per: 2, fromTier: 1 } },
  foundry: { ladder: { 2: ['logs'], 4: ['leather'], 5: ['cloth'] }, l5: all(R('bronzecasting'), journeyman('smith')), t2: R('alloys'), push: {} },
  metalstore: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['bronze'] }, l5: R('mining'), t2: N('b_warehouse', 3) },

  // ---------------------------------------------------------------- Weide
  shepherd: { ladder: { 2: ['ropes'], 4: ['tools'], 5: ['planks'] }, l5: all(N('field', 4), R('mooncalendar')), t2: R('husbandry'), push: { ropery: 0.05 } },
  weaver: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['tools'] }, l5: R('loom'), t2: R('husbandry'), push: { b_windmill: 0.03 } },
  chickens: { ladder: { 2: ['reed'], 4: ['planks'], 5: ['blocks'] }, l5: N('field', 3), t2: R('husbandry'), push: { fletcher: 0.03 } },
  cattle: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['tools'] }, l5: all(R('tanning'), N('field', 5)), t2: R('husbandry'), push: { field: 0.05, carts: 0.03 } },
  barn: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['blocks'] }, l5: R('loom'), t2: N('b_warehouse', 3) },

  // ---------------------------------------------------------------- Gelehrsamkeit
  campfire: { ladder: { 2: ['reed'], 4: ['blocks'], 5: ['ropes'] }, l5: N('b_longhouse', 2), t2: R('writing'), t3: R('philosophy') },
  scribe: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['leather'] }, l5: R('writing'), t2: R('mathematics') },
  library: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['leather'] }, l5: N('scribe', 4), t2: R('mathematics'), t3: R('philosophy') },
  // Bücher (L5) gibt es erst in der Renaissance – bis dahin Platten
  university: { ladder: { 2: ['blocks'], 4: ['cloth', 'leather'], 5: ['plates'] }, l5: R('philosophy'), t2: R('education') },

  // ---------------------------------------------------------------- Eisen
  ironmine: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['food'] }, l5: all(R('ironworking'), N('d_wall', 3, 2)), t2: R('blastfurnacebuild'), wear: tools(40, 1) },
  charcoal: { ladder: { 2: ['stone'], 4: ['ropes'], 5: ['blocks'] }, l5: all(N('forester', 5), N('lumberjack', 1, 2)), t2: R('blastfurnacebuild'), push: { bloomery: 0.03 } },
  bloomery: { ladder: { 2: ['leather'], 4: ['coal'], 5: ['coins'] }, l5: R('ironworking'), t2: R('blastfurnacebuild') },
  blastfurnace: { ladder: { 2: ['leather'], 4: ['coins'], 5: ['tools'] }, l5: all(R('engineering'), master('smelter')), t2: R('blastfurnacebuild'), push: { b_smithy: 0.03 } },

  // ---------------------------------------------------------------- Gold
  goldpan: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['planks'] }, l5: N('fisher', 5), t2: R('banking') },
  goldmine: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['food'] }, l5: all(N('ironmine', 4), N('d_wall', 3, 2)), t2: R('banking'), wear: tools(30) },
  mint: { ladder: { 2: ['coal'], 4: ['tools'], 5: ['blocks'] }, l5: all(R('currency'), journeyman('trader')), t2: R('banking') },
  treasury: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['coins'] }, l5: R('currency'), t2: N('b_warehouse', 5) },

  // ---------------------------------------------------------------- Logistik
  // Abweichung: Tragekörbe L5 Steine statt Stoff (Stoff gibt es erst in der Bronzezeit, Stufe I ist Steinzeit)
  baskets: { ladder: { 2: ['ropes'], 4: ['planks'], 5: ['stone'] }, l5: R('wickerwork'), t2: R('wheel') },
  stacking: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] }, l5: R('storagepits'), t2: R('wheel') },
  paths: { ladder: { 2: ['logs'], 4: ['blocks'], 5: ['ropes'] }, l5: N('stonecollector', 5), t2: R('wheel') },
  carts: { ladder: { 2: ['leather'], 4: ['ropes'], 5: ['tools'] }, l5: all(R('wheel'), N('cattle', 3)), t2: R('roads') },

  // ---------------------------------------------------------------- Gebäude
  b_longhouse: { ladder: { 2: ['reed'], 4: ['blocks'], 5: ['plates'] }, l5: all(R('glueboiling'), { residents: 10 }), t2: R('masonry') },
  b_camp: { ladder: { 2: ['stone'], 4: ['blocks'], 5: ['plates'] }, l5: N('lumberjack', 5), t2: R('carpentry') },
  b_warehouse: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] }, l5: all(N('woodstore', 4), N('stonestore', 4)), t2: R('masonry') },
  b_windmill: { ladder: { 2: ['cloth'], 4: ['ropes'], 5: ['blocks'] }, l5: N('field', 5), t2: R('alloys') },
  b_hospital: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['leather'] }, l5: N('gatherer', 5), t2: R('herbalism') },
  b_barracks: { ladder: { 2: ['leather'], 4: ['armor'], 5: ['bows'] }, l5: N('d_wall', 5), t2: R('tactics') },
  b_range: { ladder: { 2: ['ropes'], 4: ['bows'], 5: ['feathers'] }, l5: R('archery'), t2: R('tactics') },
  b_stable: { ladder: { 2: ['food'], 4: ['ropes'], 5: ['tools'] }, l5: R('husbandry') },
  b_smithy: { ladder: { 2: ['leather'], 4: ['swords'], 5: ['coins'] }, l5: N('weaponsmith', 3) },

  // ---------------------------------------------------------------- Verteidigung (nur vorhandene Knoten)
  d_wall: { ladder: { 2: ['ropes'], 4: ['stone'], 5: ['blocks'] }, l4: R('knots'), l5: R('firehardening'), t2: all(R('masonry'), N('mason', 4)) },
  // Holzturm: ab L2 Munition (Pfeile), ab L4 ein Gegenstand der Steinzeit (Pfeilspitzen), L5 Platten
  tw_wood: { ladder: { 2: { arrows: 4 }, 4: ['arrowheads'], 5: ['plates'] }, l4: R('firehardening'), l5: N('fletcher', 3), t2: R('archery') },

  // ---------------------------------------------------------------- Held: Ausrüstung kostet ab Level 2 echte Gegenstände
  g_weapon_m: { ladder: { 2: ['arrowheads'], 4: ['ropes'], 5: ['blocks'] } },
  g_weapon_r: { ladder: { 2: ['arrows'], 4: ['ropes'], 5: ['planks'] } },
  g_armor: { ladder: { 2: ['ropes'], 4: ['arrowheads'], 5: ['plates'] } },
  g_trinket: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] } },
};

/** Nur Hürden (keine eigene Leiter): Fallen und Aufklärung (VERFLECHTUNG.md 4, Verteidigung). */
export const gatesOnly: Record<Id, NodeDef['gates']> = {
  trap_pits: { level: { 4: R('trapping') } },
  trap_spikes: { level: { 4: R('trapping') } },
  trap_pitch: { level: { 1: N('charcoal') } },
  sc_scout: { level: { 3: N('hunter', 3) } },
  sc_ranger: { level: { 3: { any: [N('carts'), N('b_stable')] } } },
};

/** Querverbindungen, die keine einzelnen Knoten treffen (Kennzahlen je Gesamtlevel des Gebers). */
export const statPushes: Record<Id, Array<{ key: string; amount: number; cap?: number }>> = {
  b_longhouse: [{ key: 'residents.cap', amount: 1 }],
  campfire: [{ key: 'learn%:*', amount: 0.02 }],
  scribe: [{ key: 'learn%:*', amount: 0.05 }],
  library: [{ key: 'eureka%', amount: -0.03 }],
  university: [{ key: 'research%', amount: 0.02 }],
  foundry: [{ key: 'job%:gatherer', amount: 0.01 }],
  mint: [{ key: 'cost%:*', amount: -0.01, cap: 0.05 }],
};

/** Wohnhaus: wechselt alle 5 Level das Material, mit Hürden ab Level 6, 11 und 16. */
const houseWeave: Pick<NodeDef, 'gates'> & { extras: Record<number, Record<Id, number>> } = {
  extras: { 2: { food: 10 }, 6: { planks: 12, reed: 12 }, 11: { blocks: 10, cloth: 10 }, 16: { plates: 10, leather: 10 } },
  gates: { level: { 6: N('b_longhouse', 3), 11: N('b_hospital'), 16: N('scribe') } },
};

/** Mengen einer Leiter-Stufe: Anteil × Durchschnitt der Grundkosten von Stufe I (mindestens 1). */
export function ladderExtras(cost: CostDef, ladder: Weave['ladder']): Record<number, Record<Id, number>> {
  const base = cost.tiers[0] ?? {};
  const vals = Object.values(base);
  const avg = vals.length ? vals.reduce((a, v) => a + v, 0) / vals.length : 0;
  const out: Record<number, Record<Id, number>> = {};
  for (const [l, step] of Object.entries(ladder)) {
    const share = balance.ladderShares[Number(l)] ?? 0.5;
    out[Number(l)] = Array.isArray(step) ? Object.fromEntries(step.map((r) => [r, Math.max(1, Math.round(avg * share))])) : { ...step };
  }
  return out;
}

function gatesOf(w: Weave): NodeDef['gates'] {
  const level: Record<number, Cond> = {};
  const tier: Record<number, Cond> = {};
  if (w.l1) level[1] = w.l1;
  if (w.l4) level[4] = w.l4;
  if (w.l5) level[5] = w.l5;
  if (w.t2) tier[2] = w.t2;
  if (w.t3) tier[3] = w.t3;
  return { level, tier };
}

/** Verflechtung auf die Knoten legen (Kostenleiter statt `second`, Hürden, Verschleiß, Querverbindungen). */
export function weave(nodes: NodeDef[]): NodeDef[] {
  const pushes: Record<Id, Effect[]> = {};
  for (const [src, w] of Object.entries(weaves))
    for (const [target, amount] of Object.entries(w.push ?? {}))
      (pushes[src] ??= []).push({ type: 'stat', key: 'node%:' + target, amount, perTotalLevel: true });
  for (const [src, list] of Object.entries(statPushes))
    for (const p of list) (pushes[src] ??= []).push({ type: 'stat', key: p.key, amount: p.amount, perTotalLevel: true, cap: p.cap });
  return nodes.map((n) => {
    if (n.id === 'house') {
      const { second: _s, ...cost } = n.cost;
      return { ...n, cost: { ...cost, extras: houseWeave.extras }, gates: houseWeave.gates };
    }
    const w = weaves[n.id];
    let out: NodeDef = n;
    if (w) {
      const { second: _s, ...cost } = n.cost;
      const effects = n.effects.map((e, i) => {
        const main = n.effects.findIndex((x) => x.type === 'produce' || x.type === 'convert');
        return w.wear && i === main && (e.type === 'produce' || e.type === 'convert') ? { ...e, wear: w.wear } : e;
      });
      out = { ...n, cost: { ...cost, extras: ladderExtras(n.cost, w.ladder) }, gates: gatesOf(w), effects };
    }
    if (gatesOnly[n.id]) out = { ...out, gates: gatesOnly[n.id] };
    if (pushes[n.id]) out = { ...out, effects: [...out.effects, ...pushes[n.id]] };
    return out;
  });
}
