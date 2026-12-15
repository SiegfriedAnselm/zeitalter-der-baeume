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
  l2?: Cond;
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
/** Bewohner-Level (Runde 3, Phase 3; VERFLECHTUNG.md 1): Geselle = Level 3, Meister = Level 4 (Hauptberuf). */
const journeyman = (job: Id): Cond => ({ jobLevel: job, gte: 3 });
const master = (job: Id): Cond => ({ jobLevel: job, gte: 4 });
/**
 * Werkzeug-Verschleiß (Phase 4c): Grundwerkzeug `res` (1 je `per` Stück Ertrag) und bessere Werkzeuge als Wahl, die
 * länger halten und einen Bonus geben. Steinwerkzeuge greifen schon auf Stufe I ab Level 4 (`stone`), sonst ab Stufe II.
 */
const tool = (res: Id, per: number, alts: Array<[Id, number, number]> = [], from: { tier?: number; level?: number } = {}): Wear => ({
  res,
  per,
  fromTier: from.tier ?? 2,
  ...(from.level ? { fromLevel: from.level } : {}),
  ...(alts.length ? { alts: alts.map(([r, p, bonus]) => ({ res: r, per: p, bonus })) } : {}),
});
const stone = { tier: 1, level: 4 };

export const weaves: Record<Id, Weave> = {
  // ---------------------------------------------------------------- Holz
  // Runde 3, Phase 2: Wald (Landschaft, ein Level, keine Leiter); Förster ist Jungsteinzeit
  forest: { ladder: {} },
  forester: { ladder: { 4: ['food'], 5: ['ropes'] }, l5: R('forestcare'), t2: R('carpentry'), t3: R('forestry'), push: { hunter: 0.03 } },
  lumberjack: {
    // Runde 3, Phase 2: Fasern (Bastschnur) und Knochen (Keile) als Abnehmer der Urzeit
    ladder: { 2: ['stone'], 3: ['fibers'], 4: ['bones'], 5: ['ropes'] },
    l5: all(R('forestcare'), journeyman('woodcutter')),
    t2: all(R('carpentry'), N('forester', 1, 2)),
    t3: all(R('forestry'), N('b_camp', 5)),
    wear: tool('stoneaxe', 200, [['saw', 600, 0.25]], stone),
    push: { charcoal: 0.03 },
  },
  sawmill: {
    ladder: { 2: ['stone', 'ropes'], 4: ['blocks'], 5: ['food'] },
    l5: R('knots'),
    t2: all(R('carpentry'), N('mason', 3)),
    t3: all(R('forestry'), { res: 'saw', gte: 10 }),
    wear: tool('stoneaxe', 150, [['saw', 450, 0.3]], stone),
    push: { fletcher: 0.05 },
  },
  platemill: {
    ladder: { 2: ['stone'], 4: ['ropes'], 5: ['blocks'] },
    l5: R('glueboiling'),
    t2: all(R('carpentry'), N('sawmill', 1, 2)),
    t3: R('forestry'),
    wear: tool('scraper', 60, [['saw', 180, 0.2]], stone),
    push: { b_townhall: 0.02 },
  },
  // Runde 3, Phase 2.9: Lager der Urzeit ab Level 2 mit Rinde/Fell statt Seil – Seile sind der Engpass der Urzeit,
  // Rinde und Fell liegen oft am Lagerlimit
  woodstore: { ladder: { 2: ['bark'], 3: ['planks'], 4: ['ropes'], 5: ['blocks'] }, l5: R('storagepits'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Nahrung
  gatherer: {
    // Runde 3, Phase 2: Rinde (Körbe), Knochen (Grabhaken), Seil
    ladder: { 2: ['bark'], 3: ['bones'], 4: ['ropes'], 5: ['stone'] },
    l5: R('wickerwork'),
    t2: all(R('calendar'), R('pottery')),
    t3: R('ironplow'),
    wear: tool('diggingstick', 150, [['sickle', 450, 0.2]]),
    push: { b_hospital: 0.02 },
  },
  hunter: {
    // Runde 3, Phase 2: Schlingen aus Fasern, Klingen aus Feuerstein; ab L3 verschleißt der Jagdspeer (Kreislauf;
    // Phase 2.5: Jagdspeer statt Knochenspeer – Waffen gehen nur an Kämpfer)
    ladder: { 2: ['fibers'], 3: ['flint'], 4: ['ropes'], 5: ['bark'] },
    l5: R('trapping'),
    t2: all(R('calendar'), R('archery')),
    t3: all(R('ironplow'), N('bowyer', 3)),
    wear: tool('huntspear', 24, [], { tier: 1, level: 3 }),
    push: { sc_post: 0.05, trap_pits: 0.03 },
  },
  fisher: {
    // Runde 3, Phase 2.5: Speerfischen – der Jagdspeer ist auch das Werkzeug des Fischers (Stufe II statt Pfeilen)
    ladder: { 2: ['reed'], 3: ['huntspear'], 4: ['ropes'], 5: ['planks'] },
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
    wear: tool('diggingstick', 100, [['sickle', 300, 0.2], ['plow', 600, 0.4]], stone),
    push: { chickens: 0.05 },
  },
  granary: { ladder: { 2: ['bark'], 4: ['stone'], 5: ['blocks'] }, l5: R('storagepits'), t2: R('pottery'), t3: N('b_warehouse', 4) },

  // Runde 3, Phase 4: neue Glieder der Jungsteinzeit (Abnehmer aus anderen Ästen, Werkzeug-Verschleiß nach PK)
  well: { ladder: { 2: ['ropes'], 3: ['pots'], 4: ['planks'], 5: ['blocks'] }, l5: N('field', 4), t2: R('calendar') },
  oven: { ladder: { 2: ['pots'], 3: ['bark'], 4: ['bricks'], 5: ['blocks'] }, l5: R('pottery'), t2: R('calendar'), wear: tool('stonehammer', 120, [], stone) },
  pen: { ladder: { 2: ['planks'], 3: ['fibers'], 4: ['ropes'], 5: ['bricks'] }, l5: journeyman('herder'), t2: R('calendar') },
  tannery: { ladder: { 2: ['stone'], 3: ['pots'], 4: ['planks'], 5: ['bricks'] }, l5: journeyman('tanner'), t2: R('tanning'), wear: tool('scraper', 60, [], { tier: 1, level: 3 }), push: { armorer: 0.03 } },

  // ---------------------------------------------------------------- Stein
  claypit: { ladder: { 2: ['planks'], 3: ['bark'], 4: ['ropes'], 5: ['pots'] }, l5: journeyman('stonemason'), t2: R('masonry'), wear: tool('diggingstick', 100, [], { tier: 1, level: 3 }) },
  brickkiln: { ladder: { 2: ['logs'], 3: ['planks'], 4: ['blocks'], 5: ['pots'] }, l5: R('stoneshaping'), t2: R('masonry'), push: { d_wall: 0.02 } },
  potworks: { ladder: { 2: ['stone'], 3: ['bark'], 4: ['planks'], 5: ['bricks'] }, l5: journeyman('charcoaler'), t2: R('pottery'), push: { granary: 0.03 } },
  ancestorfire: { ladder: { 2: ['fur'], 3: ['stone'], 4: ['pots'], 5: ['bricks'] }, l5: R('writing'), t2: R('writing'), push: { campfire: 0.03 } },
  stonecollector: {
    // Runde 3, Phase 2: Tragenetz aus Fasern, Fellbeutel
    ladder: { 2: ['fibers'], 3: ['fur'], 4: ['ropes'], 5: ['bark'] },
    l5: N('baskets', 3),
    t2: all(R('masonry'), R('wheel')),
    t3: R('engineering'),
    push: { paths: 0.02 },
  },
  quarry: {
    ladder: { 2: ['ropes'], 4: ['plates'], 5: ['arrowheads'] },
    l5: all(R('stoneshaping'), N('d_wall', 3)),
    t2: all(R('masonry'), { res: 'chisel', gte: 10 }),
    t3: all(R('engineering'), N('d_wall', 3, 2)),
    wear: tool('stonehammer', 80, [['chisel', 240, 0.2], ['pickaxe', 480, 0.3]], stone),
  },
  mason: {
    ladder: { 2: ['logs'], 4: ['ropes'], 5: ['plates'] },
    l5: R('stoneshaping'),
    t2: all(R('masonry'), N('quarry', 1, 2)),
    t3: all(R('engineering'), master('stonemason')),
    wear: tool('stonehammer', 40, [['chisel', 150, 0.25]], stone),
    push: { d_wall: 0.03 },
  },
  stonestore: { ladder: { 2: ['logs'], 4: ['blocks'], 5: ['plates'] }, l5: R('storagepits'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Schilf
  reedcutter: { ladder: { 2: ['food'], 3: ['bones'], 4: ['fibers'], 5: ['ropes'] }, l5: N('hunter', 3) /* Runde 3: Fischer ist Jungsteinzeit */, t2: R('weaving'), t3: R('ropecraft'), push: { fisher: 0.03 } },
  ropery: {
    ladder: { 2: ['planks'], 4: ['stone'], 5: ['blocks'] },
    l5: R('knots'),
    t2: all(R('weaving'), N('weaver', 2)),
    t3: R('ropecraft'),
    push: { sawmill: 0.03 },
  },
  reedstore: { ladder: { 2: ['bark'], 3: ['planks'], 4: ['ropes'], 5: ['stone'] }, l5: R('wickerwork'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },

  // ---------------------------------------------------------------- Werkzeuge (Phase 4c)
  workbench: {
    // Runde 3, Phase 2: Werkplatz – Fell als Unterlage, Knochen als Druckstab
    ladder: { 2: ['fur'], 3: ['bones'], 4: ['ropes'], 5: ['stoneaxe'] },
    l5: all(R('stoneshaping'), journeyman('woodcutter')),
    t2: R('bronzecasting'),
    t3: R('ironworking'),
    push: { quarry: 0.03 },
  },
  toolstore: { ladder: { 2: ['fur'], 3: ['ropes'], 4: ['blocks'], 5: ['plates'] }, l5: R('storagepits'), t2: N('b_warehouse', 2), t3: N('b_warehouse', 4) },
  toolsmith: { ladder: { 2: ['leather'], 4: ['blocks'], 5: ['coins'] }, l5: all(R('ironworking'), journeyman('smith')), t2: R('blastfurnacebuild'), push: { sawmill: 0.03 } },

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
    ladder: { 2: ['leather'], 4: ['scraper'], 5: ['feathers'] },
    l5: all(R('archery'), journeyman('woodworker')),
    t2: R('husbandry'),
    wear: tool('scraper', 20, [['saw', 75, 0.2]]),
    push: { b_range: 0.03 },
  },
  armorer: { ladder: { 2: ['cloth'], 4: ['shears'], 5: ['ropes'] }, l5: R('tanning'), t2: R('bladehardening'), wear: tool('shears', 15, [['tongs', 60, 0.2]]), push: { g_armor: 0.02 } },
  // Abweichung: Kohle 1 je 4 Schwerter statt 1 je 2 – sonst fräße der Waffenschmied 25 % der Köhlerei (Grenze 15 %).
  weaponsmith: { ladder: { 2: ['leather'], 4: ['tongs'], 5: ['coins'] }, l5: R('bladehardening'), t2: R('damascus'), wear: { res: 'coal', per: 4 }, push: { b_smithy: 0.03 } },
  armory_store: { ladder: { 2: ['bones'], 3: ['ropes'], 4: ['blocks'], 5: ['bronze'] }, l5: R('archery'), t2: N('b_warehouse', 3) },

  // ---------------------------------------------------------------- Bronze
  coppermine: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['food'] }, l1: R('orelore'), l5: all(R('mining'), N('tw_wood', 3)), t2: R('alloys'), wear: tool('stonehammer', 60, [['chisel', 180, 0.2], ['pickaxe', 360, 0.3]]) },
  tinmine: { ladder: { 2: ['ropes'], 4: ['leather'], 5: ['chisel'] }, l5: all(R('mining'), N('coppermine', 4)), t2: R('alloys'), wear: tool('stonehammer', 30, [['chisel', 90, 0.2], ['pickaxe', 180, 0.3]]) },
  // Brennholz: 1 Stamm je Guss (2 Bronze)
  // Runde 3, Phase 5 (PK 0.2 Brennstoff): Holz oder Holzkohle (hält dreimal so lange, +25 %) – Wahl im Blatt
  smelter: { ladder: { 2: ['leather'], 4: ['bellows'], 5: ['cloth'] }, l5: R('bronzecasting'), t2: all(R('alloys'), N('charcoal')), wear: tool('logs', 2, [['coal', 6, 0.25]], { tier: 1 }) },
  foundry: { ladder: { 2: ['logs'], 4: ['leather'], 5: ['cloth'] }, l5: all(R('bronzecasting'), journeyman('smelter')), t2: R('alloys'), wear: tool('bellows', 30, [], stone), push: {} },
  metalstore: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['bronze'] }, l5: R('mining'), t2: N('b_warehouse', 3) },

  // ---------------------------------------------------------------- Weide
  shepherd: { ladder: { 2: ['ropes'], 4: ['shears'], 5: ['planks'] }, l5: all(N('field', 4), R('mooncalendar')), t2: R('husbandry'), wear: tool('shears', 50), push: { ropery: 0.05 } },
  weaver: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['shears'] }, l5: R('loom'), t2: R('husbandry'), push: { b_windmill: 0.03 } },
  chickens: { ladder: { 2: ['reed'], 4: ['planks'], 5: ['blocks'] }, l5: N('field', 3), t2: R('husbandry'), push: { fletcher: 0.03 } },
  cattle: { ladder: { 2: ['ropes'], 3: ['huntspear'], 4: ['blocks'], 5: ['scraper'] }, // Phase 2.5: Wildrinder mit Jagdspeeren einfangen
    l5: all(R('tanning'), N('field', 5)), t2: R('husbandry'), push: { field: 0.05, carts: 0.03 } },
  barn: { ladder: { 2: ['planks'], 4: ['ropes'], 5: ['blocks'] }, l5: R('loom'), t2: N('b_warehouse', 3) },
  // Runde 3, Phase 5: Ochsenzucht (Energie), Salz und Pökelei (Verderb), Flachs und Leinen
  oxpasture: { ladder: { 2: ['ropes'], 3: ['planks'], 4: ['leather'], 5: ['bronze'] }, l5: journeyman('oxherd'), t2: R('husbandry'), push: { field: 0.03 } },
  saltworks: {
    ladder: { 2: ['stone'], 3: ['pots'], 4: ['planks'], 5: ['bronze'] },
    l5: journeyman('saltboiler'),
    t2: R('salting'),
    // Brennstoff (PK 0.2): Holz, oder Holzkohle – hält dreimal so lange und gibt +25 %
    wear: tool('logs', 1, [['coal', 3, 0.25]], { tier: 1 }),
  },
  pickling: { ladder: { 2: ['planks'], 3: ['ropes'], 4: ['bricks'], 5: ['cloth'] }, l5: R('salting'), t2: R('salting'), push: { granary: 0.02 } },
  // Runde 3, Phase 6 (Eisenzeit): Mühle (Spreu, Bleirohre), Bäckerei (Pottasche), Räucherei (Mehl), Siederei
  mill: { ladder: { 2: ['stone'], 3: ['chaff'], 4: ['leadpipe'], 5: ['nails'] }, l5: R('waterwheel'), t2: R('ironplow'), push: { bakery: 0.03 } },
  bakery: { ladder: { 2: ['blocks'], 3: ['salt'], 4: ['potash'], 5: ['coins'] }, l5: journeyman('miller'), t2: R('ironplow') },
  smokehouse: { ladder: { 2: ['logs'], 3: ['flour'], 4: ['nails'], 5: ['bread'] }, l5: R('salting'), t2: R('ironplow'), push: { granary: 0.02 } },
  potashworks: { ladder: { 2: ['stone'], 3: ['planks'], 4: ['leadpipe'], 5: ['coins'] }, l5: N('charcoal', 4), t2: R('blastfurnacebuild') },
  flaxfield: { ladder: { 2: ['stone'], 3: ['ropes'], 4: ['planks'], 5: ['oxen'] }, l5: N('field', 4), t2: R('loom'), wear: tool('diggingstick', 100, [['sickle', 300, 0.2]]) },
  linenweaver: { ladder: { 2: ['planks'], 3: ['ropes'], 4: ['bricks'], 5: ['shears'] }, l5: R('loom'), t2: R('husbandry'), push: { bowyer: 0.03 } },
  yokes: { ladder: { 2: ['ropes'], 3: ['planks'], 4: ['bronze'], 5: ['cloth'] }, l5: R('yoke') },

  // ---------------------------------------------------------------- Gelehrsamkeit
  // Runde 3, Phase 2: Lagerfeuer – L2 braucht „Feuer machen“; Leiter aus Urzeit-Gütern
  campfire: { ladder: { 2: ['bark'], 3: ['bones'], 4: ['fibers'], 5: ['ropes'] }, l2: R('firemaking'), l5: N('b_townhall', 2), t2: R('writing'), t3: R('philosophy') },
  // Runde 3, Phase 5: Leinen als Schreibtuch (L4)
  scribe: { ladder: { 2: ['reed'], 4: ['linen'], 5: ['leather'] }, l5: R('writing'), t2: R('mathematics') },
  library: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['leather'] }, l5: N('scribe', 4), t2: R('mathematics'), t3: R('philosophy') },
  // Bücher (L5) gibt es erst in der Renaissance – bis dahin Platten
  university: { ladder: { 2: ['blocks'], 4: ['cloth', 'leather'], 5: ['plates'] }, l5: R('philosophy'), t2: R('education') },

  // ---------------------------------------------------------------- Eisen
  ironmine: { ladder: { 2: ['ropes'], 3: ['pigIron'], 4: ['leadpipe'], 5: ['food'] }, l5: all(R('ironworking'), N('d_wall', 3, 2)), t2: R('blastfurnacebuild'), wear: tool('chisel', 40, [['pickaxe', 150, 0.3]], { tier: 1 }) },
  charcoal: { ladder: { 2: ['stone'], 4: ['ropes'], 5: ['blocks'] }, l5: all(N('forester', 5), N('lumberjack', 1, 2)), t2: R('blastfurnacebuild'), push: { bloomery: 0.03 } },
  bloomery: { ladder: { 2: ['leather'], 4: ['coal'], 5: ['coins'] }, l5: R('ironworking'), t2: R('blastfurnacebuild'), wear: tool('bellows', 20, [], { tier: 1, level: 3 }) },
  // Runde 3, Phase 6 (Eisenzeit): Grobschmiede, Bleimine, Bleihütte – Pottasche als Flussmittel, Karren für die Grube
  forge: { ladder: { 2: ['bricks'], 3: ['tongs'], 4: ['potash'], 5: ['coins'] }, l5: all(R('ironworking'), journeyman('smith')), t2: R('blastfurnacebuild'), push: { toolsmith: 0.03 } },
  leadmine: { ladder: { 2: ['ropes'], 3: ['leadpipe'], 4: ['cart'], 5: ['planks'] }, l5: N('ironmine', 4), t2: R('blastfurnacebuild'), wear: tool('chisel', 40, [['pickaxe', 150, 0.3]], { tier: 1 }) },
  leadsmelter: { ladder: { 2: ['blocks'], 3: ['potash'], 4: ['pigIron'], 5: ['coins'] }, l5: R('ironworking'), t2: R('blastfurnacebuild') },

  // ---------------------------------------------------------------- Gold
  goldpan: { ladder: { 2: ['reed'], 4: ['cloth'], 5: ['planks'] }, l5: N('fisher', 5), t2: R('banking') },
  goldmine: { ladder: { 2: ['ropes'], 3: ['lead'], 4: ['plates'], 5: ['food'] }, l5: all(N('ironmine', 4), N('d_wall', 3, 2)), t2: R('banking'), wear: tool('chisel', 30, [['pickaxe', 120, 0.3]]) },
  // Runde 3, Phase 6: Bleisiegel (L3)
  mint: { ladder: { 2: ['coal'], 3: ['lead'], 4: ['tongs'], 5: ['blocks'] }, l5: all(R('currency'), journeyman('smith')), t2: R('banking') },
  treasury: { ladder: { 2: ['ropes'], 4: ['plates'], 5: ['coins'] }, l5: R('currency'), t2: N('b_warehouse', 5) },

  // ---------------------------------------------------------------- Logistik
  // Abweichung: Tragekörbe L5 Steine statt Stoff (Stoff gibt es erst in der Bronzezeit, Stufe I ist Steinzeit)
  baskets: { ladder: { 2: ['ropes'], 4: ['planks'], 5: ['stone'] }, l5: R('wickerwork'), t2: R('wheel') },
  stacking: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] }, l5: R('storagepits'), t2: R('wheel') },
  paths: { ladder: { 2: ['logs'], 4: ['blocks'], 5: ['ropes'] }, l5: N('stonecollector', 5), t2: R('wheel') },
  carts: { ladder: { 2: ['leather'], 4: ['ropes'], 5: ['chisel'] }, l5: all(R('wheel'), N('cattle', 3)), t2: R('roads') },
  // Runde 3, Phase 6: Fuhrwesen – Karren, Proviant (Mehl, Räucherfleisch), Spreu als Polster; Wasserräder
  porters: { ladder: { 2: ['cart'], 3: ['flour'], 4: ['chaff'], 5: ['smokedmeat'] }, l5: R('roads'), t2: R('engineering') },
  cartwright: { ladder: { 2: ['ropes'], 3: ['pigIron'], 4: ['chaff'], 5: ['coins'] }, l5: journeyman('wheelwright'), t2: R('engineering') },
  roadworks: { ladder: { 2: ['logs'], 3: ['cart'], 4: ['nails'], 5: ['smokedmeat'] }, l5: R('mathematics'), t2: R('engineering') },
  waterwheel1: { ladder: { 2: ['planks'], 3: ['blocks'], 4: ['leadpipe'], 5: ['coins'] } },
  waterwheel2: { ladder: { 2: ['planks'], 3: ['blocks'], 4: ['leadpipe'], 5: ['coins'] } },
  waterwheel3: { ladder: { 2: ['planks'], 3: ['blocks'], 4: ['leadpipe'], 5: ['coins'] }, l1: R('engineering') },
  waterwheel4: { ladder: { 2: ['planks'], 3: ['blocks'], 4: ['leadpipe'], 5: ['coins'] }, l1: R('mechanics') },

  // ---------------------------------------------------------------- Gebäude
  b_townhall: { ladder: { 2: ['bark'], 3: ['fur'], 4: ['ropes'], 5: ['bones'] }, l5: all(R('glueboiling'), { residents: 10 }), t2: R('masonry') },
  b_camp: { ladder: { 2: ['stone'], 4: ['blocks'], 5: ['plates'] }, l5: N('lumberjack', 5), t2: R('carpentry') },
  b_warehouse: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] }, l5: all(N('woodstore', 4), N('stonestore', 4)), t2: R('masonry') },
  // Runde 3, Phase 10: Windmühle ist Energiequelle (Wind) – Mörtel fürs Fundament, gefärbtes Tuch für die Segel
  b_windmill: { ladder: { 2: ['mortar'], 4: ['dyedcloth'] }, l5: N('fullingmill', 3) },
  // Runde 3, Phase 5: Verbände aus Leinen (L4)
  b_hospital: { ladder: { 2: ['pots'], 4: ['linen'], 5: ['leather'] }, l5: N('gatherer', 5), t2: R('herbalism') },
  b_barracks: { ladder: { 2: ['fur'], 3: ['bonespear'], 4: ['ropes'], 5: ['bones'] }, l5: N('d_wall', 5), t2: R('tactics') },
  b_range: { ladder: { 2: ['ropes'], 3: ['bones'], 4: ['fibers'], 5: ['arrowheads'] }, l5: R('archery'), t2: R('tactics') },
  b_stable: { ladder: { 2: ['food'], 4: ['ropes'], 5: ['plow'] }, l5: R('husbandry') },
  b_smithy: { ladder: { 2: ['leather'], 4: ['swords'], 5: ['coins'] }, l5: N('weaponsmith', 3) },

  // ---------------------------------------------------------------- Militär (Phase 5)
  // Bürgerwehr: Rüstungen und Spitzen ab L4, Hürde Heilerhütte 2 (Verwundete brauchen Pflege), stärkt das Krankenhaus.
  m_militia: { ladder: { 2: ['planks'], 4: ['armor'], 5: ['arrowheads'] }, l5: N('d_wall', 3) /* Runde 3: Heilerhütte ist Jungsteinzeit */, t2: R('tactics'), push: { b_hospital: 0.02 } },
  // Drill der Einheiten: eigene Leiter aus ihrer Ausrüstung, Hürde ihr Gebäude, Stufe II über Taktik bzw. Bogenschießen
  u_club: { ladder: { 2: ['fur'], 4: ['bonespear'], 5: ['ropes'] }, l5: N('b_barracks', 3), t2: R('tactics'), push: { d_wall: 0.02 } },
  u_sling: { ladder: { 2: ['fibers'], 4: ['arrowheads'], 5: ['fur'] }, l5: N('b_range', 3), t2: R('archery') },
  // Runde 3, Phase 5: Bronzespeer im Drill der Speerträger (L5) und der Späher (L5, Lanze)
  u_spear: { ladder: { 2: ['planks'], 4: ['armor'], 5: ['bronzespear'] }, l5: N('b_barracks', 4), t2: R('tactics') },
  u_archer: { ladder: { 2: ['feathers'], 4: ['bows'], 5: ['arrows'] }, l5: N('bowyer', 3), t2: R('tactics'), push: { tw_bow: 0.02 } },
  u_scout: { ladder: { 2: ['leather'], 4: ['ropes'], 5: ['bronzespear'] }, l5: N('b_stable', 3), t2: R('husbandry') },

  // ---------------------------------------------------------------- Verteidigung (nur vorhandene Knoten)
  d_wall: { ladder: { 2: ['stone'], 3: ['bark'], 4: ['fur'], 5: ['blocks'] }, l4: R('knots'), l5: R('firehardening'), t2: all(R('masonry'), N('mason', 4)) },
  // Holzturm: ab L2 Munition (Pfeile), ab L4 ein Gegenstand der Steinzeit (Pfeilspitzen), L5 Platten
  tw_wood: { ladder: { 2: { arrows: 4 }, 4: ['arrowheads'], 5: ['plates'] }, l4: R('firehardening'), l5: N('tipmaker', 3) /* Runde 3: Pfeilmacher ist Bronzezeit */, t2: R('archery') },

  // ---------------------------------------------------------------- Held: Ausrüstung kostet ab Level 2 echte Gegenstände
  g_weapon_m: { ladder: { 2: ['bonespear'], 3: ['bones'], 4: ['ropes'], 5: ['blocks'] } },
  g_weapon_r: { ladder: { 2: ['arrowheads'], 3: ['fibers'], 4: ['ropes'], 5: ['planks'] } },
  g_armor: { ladder: { 2: ['fur'], 3: ['bark'], 4: ['ropes'], 5: ['plates'] } },
  g_trinket: { ladder: { 2: ['ropes'], 4: ['blocks'], 5: ['plates'] } },
  // ---------------------------------------------------------------- Runde 3, Phase 10: Epoche 5–6 (Leiter = Abnehmer der neuen Güter)
  oatfield: { ladder: { 2: ['nails'], 4: ['steeltool'] }, t2: R('horsebreeding'), l5: R('horsebreeding') },
  stud: { ladder: { 2: ['oats'], 4: ['dyedcloth'] }, t2: R('horsebreeding'), l5: all(R('horsebreeding'), N('oatfield', 3)), push: { b_stable: 0.03 } },
  sheepfarm: { ladder: { 2: ['oats'], 4: ['lime'] }, t2: R('horsebreeding'), push: { weaver: 0.03 } },
  dyegarden: { ladder: { 2: ['glue'], 4: ['mortar'] }, t2: R('windmills') },
  fullingmill: { ladder: { 2: ['dyeplants'], 4: ['lime'] }, t2: R('windmills'), push: { weaver: 0.03 } },
  dyeworks: { ladder: { 2: ['glue'], 4: ['mortar'] }, t2: R('windmills') },
  sandpit: { ladder: { 2: ['ropes'], 4: ['steeltool'] }, t2: R('blastfurnacebuild') },
  limekiln: { ladder: { 2: ['sand'], 4: ['steeltool'] }, t2: R('blastfurnacebuild') },
  mortarmixer: { ladder: { 2: ['beams'], 4: ['steeltool'] }, t2: R('blastfurnacebuild') },
  glueworks: { ladder: { 2: ['lime'], 4: ['beams'] }, t2: R('windmills') },
  joiner: { ladder: { 2: ['glue'], 4: ['pitch'] }, t2: R('windmills'), l5: R('windmills'), push: { b_windmill: 0.03 } },
  pitchworks: { ladder: { 2: ['lime'], 4: ['beams'] }, t2: R('windmills') },
  steelworks: { ladder: { 2: ['beams'], 4: ['steeltool'] }, t2: R('hammermill'), l5: R('hammermill'), push: { toolsmith: 0.03 } },
  bellfoundry: { ladder: { 2: ['mortar'], 4: ['beams'] }, t2: R('hammermill') },
  platery: { ladder: { 2: ['beams'], 4: ['dyedcloth'] }, t2: R('chivalry') },
  bowmaker: { ladder: { 2: ['beams'], 4: ['pitch'] }, t2: R('chivalry') },
  coalpit: { ladder: { 2: ['lens'], 4: ['gunpowder'] }, t2: R('pumps'), wear: tool('steeltool', 80, [], { tier: 1 }) },
  blastfurnace: { ladder: { 2: ['mortar'], 4: ['glass'] }, t2: R('pumps'), l5: R('pumps'), push: { b_smithy: 0.03 } },
  glassworks: { ladder: { 2: ['mortar'], 4: ['sulfur'] }, t2: R('optics') },
  lensgrinder: { ladder: { 2: ['ink'], 4: ['paper'] }, t2: R('optics'), wear: tool('steeltool', 40, [], { tier: 1 }) },
  papermill: { ladder: { 2: ['ink'], 4: ['glass'] }, t2: R('printingpress') },
  inkworks: { ladder: { 2: ['paper'], 4: ['glass'] }, t2: R('printingpress') },
  printer: { ladder: { 2: ['lens'], 4: ['glass'] }, t2: R('printingpress'), l5: R('printingpress'), push: { university: 0.03 } },
  saltpeterworks: { ladder: { 2: ['ink'], 4: ['glass'] }, t2: R('gunpowder') },
  sulfurpit: { ladder: { 2: ['ropes'], 4: ['gunpowder'] }, t2: R('pumps'), wear: tool('steeltool', 80, [], { tier: 1 }) },
  powdermill: { ladder: { 2: ['paper'], 4: ['glass'] }, t2: R('gunpowder') },
  gunsmith: { ladder: { 2: ['paper'], 4: ['sulfur'] }, t2: R('gunpowder') },
  cannonfoundry: { ladder: { 2: ['paper'], 4: ['mortar'] }, t2: R('gunpowder') },
};

/** Nur Hürden (keine eigene Leiter): Fallen und Aufklärung (VERFLECHTUNG.md 4, Verteidigung). */
export const gatesOnly: Record<Id, NodeDef['gates']> = {
  trap_pits: { level: { 4: R('trapping') } },
  trap_spikes: { level: { 4: R('trapping') } },
  trap_pitch: { level: { 1: N('charcoal') } },
  sc_post: { level: { 3: N('hunter', 3) } },
  sc_scouts: { level: { 3: { any: [N('carts'), N('b_stable')] } } },
};

/** Querverbindungen, die keine einzelnen Knoten treffen (Kennzahlen je Gesamtlevel des Gebers). */
export const statPushes: Record<Id, Array<{ key: string; amount: number; cap?: number }>> = {
  b_townhall: [{ key: 'residents.cap', amount: 1 }],
  campfire: [{ key: 'learn%:*', amount: 0.02 }],
  scribe: [{ key: 'learn%:*', amount: 0.05 }],
  library: [{ key: 'eureka%', amount: -0.03 }],
  university: [{ key: 'research%', amount: 0.02 }],
  foundry: [{ key: 'job%:gatherer', amount: 0.01 }],
  mint: [{ key: 'cost%:*', amount: -0.01, cap: 0.05 }],
};

/**
 * Wohnhaus: Hürden ab Level 6, 11 und 16. Die Kosten stehen seit Runde 3, Phase 3 als Tabelle am Wohnhaus selbst
 * (`guilds.ts`, ein Gut späterer Epochen je Level).
 */
const houseWeave: Pick<NodeDef, 'gates'> = {
  gates: { level: { 6: N('b_townhall', 3), 11: N('b_hospital'), 16: N('scribe') } },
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
  if (w.l2) level[2] = w.l2;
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
      return { ...n, cost, gates: houseWeave.gates };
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
