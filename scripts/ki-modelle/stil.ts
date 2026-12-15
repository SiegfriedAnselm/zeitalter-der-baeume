// Zentraler Stil-Rahmen, Epochen-Materialien und Gebäude-Beschreibungen für die lokale KI-3D-Pipeline.
// Alles an einer Stelle, damit Look, Licht, Perspektive und Epochen-Stil leicht anpassbar bleiben.
// Nach Änderungen hier einfach `npx tsx scripts/ki-modelle/liste.ts` ausführen, um `gebaeude.json` zu aktualisieren.

export interface StyleFrame {
  /** Einheitlicher Vorspann für alle Prompts (Realismus, Asset-Typ). */
  prefix: string;
  /** Einheitlicher Nachspann (Perspektive, neutrales Licht ohne harte Schatten, grauer Studio-Grund). */
  suffix: string;
  /** Negativ-Prompt (wird von Modellen genutzt, die Negativ-Prompts unterstützen, z. B. SDXL). */
  negative: string;
}

export interface EpochStyle {
  name: string;
  /** Material- und Baustil-Beschreibung auf Englisch für konsistente Bild-KI-Ergebnisse. */
  materials: string;
}

export interface TierVariant {
  stufe: 1 | 2 | 3;
  zusatz: string;
}

export type Bauart = 'fest' | 'beweglich';

export interface MovablePartInfo {
  /** Wiederverwendbare Kennung des beweglichen Einzelteils (z. B. part_waterwheel). */
  teilId: string;
  /** Deutscher Name des beweglichen Teils. */
  teilName: string;
  /** Kurze Beschreibung der Bewegung in Three.js. */
  bewegung: string;
  /** Wo das bewegliche Teil am festen Grundkörper sitzt. */
  anbau: string;
  /** Empfohlene Herkunft des beweglichen Teils: sauber rund in Three.js-PBR oder separates KI-GLB. */
  quelle: 'threejs-pbr' | 'ki-separat';
}

/**
 * Alle Gebäude/Objekte mit einem echten beweglichen 3D-Bauteil (22 von 215).
 * Ihre Grundkörper-Prompts in BUILDING_PROMPTS erzeugen bewusst nur den festen Teil
 * OHNE das bewegliche Bauteil, damit Three.js Rad, Flügel, Geschütz o. Ä. sauber drehen kann.
 * Alle übrigen 193 Objekte sind `fest` (reine Effekte wie Rauch/Flammen/Fensterlicht legt Three.js oben drauf).
 */
export const MOVABLE_BUILDINGS: Record<string, MovablePartInfo> = {
  // ── Wasserräder (6 Gebäude teilen sich ein sauberes PBR-Wasserrad) ──
  mill: {
    teilId: 'part_waterwheel',
    teilName: 'Wasserrad',
    bewegung: 'Rotation um Seitenachse',
    anbau: 'Seitenwand mit hölzerner Wasserzulauf-Rinne',
    quelle: 'threejs-pbr',
  },
  waterwheel: {
    teilId: 'part_waterwheel',
    teilName: 'Wasserrad',
    bewegung: 'Rotation im Mühlkanal',
    anbau: 'Mittige Achslager im Steinkanal',
    quelle: 'threejs-pbr',
  },
  hammerworks: {
    teilId: 'part_waterwheel',
    teilName: 'Wasserrad + Schwanzhammer',
    bewegung: 'Rad-Rotation & Hammer-Schlag',
    anbau: 'Seitenwand mit Antriebswelle',
    quelle: 'threejs-pbr',
  },
  fullingmill: {
    teilId: 'part_waterwheel',
    teilName: 'Wasserrad',
    bewegung: 'Rotation um Seitenachse',
    anbau: 'Seitenwand mit Achsstumpf',
    quelle: 'threejs-pbr',
  },
  blastfurnace: {
    teilId: 'part_waterwheel',
    teilName: 'Gebläse-Wasserrad',
    bewegung: 'Rotation am Gebläse-Anbau',
    anbau: 'Seitenwand des Gebläsehauses',
    quelle: 'threejs-pbr',
  },
  papermill: {
    teilId: 'part_waterwheel',
    teilName: 'Wasserrad',
    bewegung: 'Rotation um Seitenachse',
    anbau: 'Seitenwand mit Achsstumpf',
    quelle: 'threejs-pbr',
  },

  // ── Wind-Rotoren (2 Gebäude) ──
  b_windmill: {
    teilId: 'part_windmill_sails',
    teilName: 'Windmühlenflügel',
    bewegung: 'Rotation der Flügelwelle',
    anbau: 'Vorderer Hauben-Achsstumpf',
    quelle: 'threejs-pbr',
  },
  w_tower: {
    teilId: 'part_wind_turbine',
    teilName: 'Windturbinen-Rotor',
    bewegung: 'Kontinuierliche Rotor-Drehung',
    anbau: 'Oberer Naben-Ring',
    quelle: 'threejs-pbr',
  },

  // ── Mechanische Industrie- & Werk-Teile (7 Gebäude) ──
  observatory: {
    teilId: 'part_observatory_dome',
    teilName: 'Drehbare Sternwarten-Kuppel mit Fernrohr',
    bewegung: 'Langsame 360°-Drehung (Y-Achse)',
    anbau: 'Oberer Ringkranz des Turms',
    quelle: 'threejs-pbr',
  },
  coalpit: {
    teilId: 'part_pulley_wheel',
    teilName: 'Förderturm-Seilscheibe',
    bewegung: 'Rotation der Seilscheibe',
    anbau: 'Oberes Förderturm-Achslager',
    quelle: 'threejs-pbr',
  },
  pumpworks: {
    teilId: 'part_pump_beam',
    teilName: 'Balancier-Hebel & Pumpengestänge',
    bewegung: 'Auf- und Ab-Wippen',
    anbau: 'Oberes Mauerlager am Giebel',
    quelle: 'threejs-pbr',
  },
  cementworks: {
    teilId: 'part_rotary_kiln',
    teilName: 'Drehrohrofen-Trommel',
    bewegung: 'Rotation um Längsachse',
    anbau: 'Gemauerte Stützpfeiler',
    quelle: 'threejs-pbr',
  },
  mixingplant: {
    teilId: 'part_mixer_drum',
    teilName: 'Rotierende Mischtrommel',
    bewegung: 'Rotation um Trommelachse',
    anbau: 'Offenes Stahlgerüst',
    quelle: 'threejs-pbr',
  },
  oilrig: {
    teilId: 'part_pumpjack_beam',
    teilName: 'Pferdekopf-Pumpenarm',
    bewegung: 'Auf- und Ab-Wippen',
    anbau: 'Zentrales Stahlgestell-Lager',
    quelle: 'threejs-pbr',
  },
  w_elevator: {
    teilId: 'part_elevator_climber',
    teilName: 'Aufzugs-Kapsel (Climber) & Seil',
    bewegung: 'Auf- und Abfahrt entlang des Seils',
    anbau: 'Zentrale Startring-Führung',
    quelle: 'threejs-pbr',
  },

  // ── Drehbare Turm-Geschütze (4 Türme) ──
  tw_ballista: {
    teilId: 'part_ballista',
    teilName: 'Drehbare Balliste',
    bewegung: 'Ausrichtung auf Ziel (Y-Achse)',
    anbau: 'Dachplattform-Drehpodest',
    quelle: 'ki-separat',
  },
  tw_trebuchet: {
    teilId: 'part_trebuchet',
    teilName: 'Trebuchet-Gestell & Wurfarm',
    bewegung: 'Drehung & Wurfarm-Schwung',
    anbau: 'Bastionsdach-Drehring',
    quelle: 'ki-separat',
  },
  tw_mortar: {
    teilId: 'part_mortar',
    teilName: 'Drehbarer Mörser auf Lafette',
    bewegung: 'Ausrichtung auf Ziel (Y-Achse)',
    anbau: 'Mittlerer Geschützring der Redoute',
    quelle: 'ki-separat',
  },
  tw_laser: {
    teilId: 'part_laser_turret',
    teilName: 'Drehbarer Laser-Kopf',
    bewegung: 'Drehung & Ausrichtung auf Ziel',
    anbau: 'Oberer Turm-Drehring',
    quelle: 'ki-separat',
  },

  // ── Schwebende Magie-Elemente in Epoche 10 (3 Gebäude) ──
  runeworks: {
    teilId: 'part_floating_crystal',
    teilName: 'Schwebender Kristall-Obelisk',
    bewegung: 'Schweben & langsame Rotation',
    anbau: 'Über dem Runenkreis im Hof',
    quelle: 'threejs-pbr',
  },
  leywell: {
    teilId: 'part_floating_monoliths',
    teilName: 'Kreisende Runen-Monolithen',
    bewegung: 'Umkreisen & Schweben über Brunnenbecken',
    anbau: 'Ring über dem Brunnenbecken',
    quelle: 'threejs-pbr',
  },
  artifactsmith: {
    teilId: 'part_floating_ring',
    teilName: 'Schwebender Goldring',
    bewegung: 'Rotation & Schweben über Kristall-Amboss',
    anbau: 'Über dem zentralen Kristall-Amboss',
    quelle: 'threejs-pbr',
  },
};

/**
 * Globaler Stil-Rahmen: gleiches diffuses Tageslicht (keine harten Schatten, damit Three.js-Sonne/Mond
 * sauber beleuchten kann), gleiche 3/4-Vogelperspektive, freigestellt auf neutralem Grau (#d8d8d8).
 */
export const STYLE_FRAME: StyleFrame = {
  prefix: 'Photorealistic 3D strategy game architectural asset of',
  suffix:
    'isolated single structure standing solidly on a thin flat circular ground skirt, three-quarter front elevated view at 30 degrees, centered with clean margin on all sides, soft even overcast daylight with no harsh cast shadows, plain solid light neutral gray background (#d8d8d8), realistic weathered PBR surfaces, authentic historical proportions, no cartoon exaggeration, crisp silhouettes',
  negative:
    'people, humans, animals walking, text, watermark, logo, border, frame, harsh shadows, night lighting, sky, clouds, trees outside base, surrounding village, multiple buildings, blurry, cartoon, stylized toy, plastic sheen, floating parts',
};

/** Epochengerechte Materialien für alle 10 Zeitalter (kein Fachwerk in Urzeit/Eisenzeit!). */
export const EPOCH_STYLES: Record<number, EpochStyle> = {
  1: {
    name: 'Urzeit',
    materials:
      'Paleolithic primitive construction using rough-hewn logs, weathered animal hides, lashed plant-fiber ropes, uncut fieldstones, bone stakes, dried reeds, packed earth',
  },
  2: {
    name: 'Jungsteinzeit',
    materials:
      'Neolithic early settlement construction using wattle-and-daub mud walls, thick reed thatch roofs, split timber posts, sun-dried clay bricks, rough fieldstone foundations',
  },
  3: {
    name: 'Bronzezeit',
    materials:
      'Bronze Age architecture using dressed rough limestone blocks, heavy adze-hewn timber beams, ochre lime plaster, reed or early clay roof tiles, patinated bronze fittings, woven cloth awnings',
  },
  4: {
    name: 'Eisenzeit (Antike)',
    materials:
      'Iron Age and Classical Antiquity architecture using mortared rubble stone and cut limestone masonry, earthy clay plaster, weathered terracotta roof tiles or heavy thatch, dark forged iron hardware, seasoned oak timbers',
  },
  5: {
    name: 'Mittelalter',
    materials:
      'Medieval European architecture using cut ashlar stonework, steep slate or wooden shingle roofs, dark oak half-timbered upper stories, forged iron hinges, weathered mortar',
  },
  6: {
    name: 'Renaissance',
    materials:
      'Renaissance architecture using fine red brickwork, carved sandstone and marble trim, tall leaded glass windows, patinated copper or clay tile roofs, ornate wooden gables',
  },
  7: {
    name: 'Industrialisierung',
    materials:
      '19th-century Industrial Revolution architecture using soot-stained red factory brick, riveted dark cast-iron beams, corrugated steel roofing, tall brick smokestacks, stone and early concrete foundations',
  },
  8: {
    name: 'Moderne',
    materials:
      '20th-century modern industrial and civic architecture using poured reinforced concrete, painted corrugated steel cladding, framed glass curtain walls, steel piping, weathered asphalt and concrete pads',
  },
  9: {
    name: 'Zukunft',
    materials:
      'Near-future hard-sci-fi architecture using matte white ceramic composite panels, brushed dark titanium frames, angled photovoltaic solar glass, subtle cyan LED status strips, clean modular engineering',
  },
  10: {
    name: 'Zeitalter der Magie und des Glaubens',
    materials:
      'High-fantasy realistic monumental architecture using carved dark basalt and pale marble stonework, inlaid burnished gold filigree, glowing arcane violet and warm amber crystal conduits, gothic pointed arches',
  },
};

/**
 * Optionale Stufen-Varianten für zentrale Gebäude, die im Spiel sichtbar in Stufe I / II / III wachsen.
 * Standardmäßig nur als optionale Erweiterung in `gebaeude.json` enthalten (`--mit-stufen` im PC-Skript).
 */
export const DEFAULT_TIER_VARIANTS: TierVariant[] = [
  { stufe: 1, zusatz: 'small humble tier 1 starter build, basic raw materials, compact footprint' },
  { stufe: 2, zusatz: 'reinforced tier 2 expanded structure, sturdier masonry and timber framing, added work yard details' },
  { stufe: 3, zusatz: 'impressive masterwork tier 3 complex, ornate roof detailing, rich storage crates and craftsmanship' },
];

/** Gebäude-IDs, für die `gebaeude.json` Stufen-Varianten (I/II/III) vorbereitet. */
export const TIERED_BUILDING_IDS = new Set([
  'hall',
  'house',
  'b_townhall',
  'b_barracks',
  'b_warehouse',
  'sawmill',
  'granary',
  'bloomery',
  'forge',
  'mill',
  'smelter',
  'temple',
  'library',
]);

/**
 * Konkrete, realistische Objekt-Beschreibungen je Modell-ID (deckt alle 206 einzigartigen Plätze + 9 Türme ab).
 * Fehlt ein künftiges Gebäude hier, erzeugt `liste.ts` automatisch einen sauberen Fallback aus Name + Sektor + Epoche.
 */
export const BUILDING_PROMPTS: Record<string, string> = {
  // ── Kern ──────────────────────────────────────────────
  hall: 'a prehistoric chieftain lodge and central gathering longhouse with sturdy timber ridgepole, animal hide entrance flaps, stone hearth ring and carved wooden totem posts',
  scribe: 'a Bronze Age scribe house with thick mudbrick walls, shaded portico, clay tablet drying racks, reed baskets of scrolls and flat timber roof',
  library: 'an ancient Bronze Age archive and library hall with plastered stone colonnade, terracotta tiled roof and shelves of clay tablets visible under a wide portico',
  shrine: 'a classical Iron Age wayside stone shrine with fluted limestone columns, carved stone altar basin, bronze incense brazier and terracotta pediment roof',
  temple: 'a grand Classical Antiquity marble and limestone temple with stepped stone podium, Doric columns, carved triangular pediment and terracotta roof tiles',
  campfire: 'a prehistoric tribal stone-ringed campfire with stacked split firewood logs, charred stones, glowing ember pit, wooden cooking spit tripod and small leather supply pouches',
  house: 'a small Paleolithic circular dwelling hut built from bent birch branches covered in stitched deer hides, weighted down with fieldstones and a smoke hole at the top',
  b_townhall: 'a larger prehistoric clan council longhouse made of rough timber logs, woven reed walls, heavy animal-hide roof and a central stone-lined meeting porch',
  ancestorfire: 'a Neolithic sacred ancestor fire mound surrounded by standing megalithic fieldstones, a deep stone-rimmed hearth, stacked ritual firewood and carved wooden stakes',
  b_workshop: 'an Iron Age craftsman workshop with stone lower walls, clay-plastered timber frame, open front awning, wooden workbenches, hand tools, barrels and iron fittings',
  university: 'a Classical Antiquity lyceum academy with a U-shaped limestone courtyard colonnade, red terracotta roofs, stone benches and scroll podiums',
  priests: 'a Classical stone priestly residence and cloister house with plastered walls, small colonnaded porch, terracotta tiles and ceremonial stone urns',
  pilgrims: 'a Classical stone-paved pilgrim shrine gate and covered stone rest pavilion with low limestone walls, votive niches and worn stone steps',
  siegeworks: 'a medieval siege engineering workshop with massive timber framing, wooden crane hoist, heavy timber beams, coiled ropes and a partially assembled wooden catapult frame',
  observatory: 'a Renaissance cylindrical stone-and-brick astronomical observatory tower base with arched sandstone windows, carved stone cornice and a clean flat circular copper track ring on top ready for a separate rotating dome (no dome or telescope on top)',
  b_barracks: 'a prehistoric warrior long-hut fortified with sharpened timber stakes, heavy animal-hide roof, stone weapon racks with clubs and bone spears at the entrance',
  b_range: 'a prehistoric archery and sling training shelter with a wooden lean-to roof, lashed reed target mats on wooden frames and bundles of flint stones and spears',
  b_camp: 'a prehistoric war-camp compound with three hide tents around a central gravel yard, lashed wooden palisade corner posts and racks of primitive shields',
  b_hospital: 'a Neolithic herbal healer hut with wattle-and-daub walls, thick reed thatch roof, wooden drying racks of medicinal herbs, clay mortar bowls and clean water jars',
  b_warehouse: 'a sturdy Neolithic central storehouse built on short stone pilings with split-log walls, overhanging reed thatch roof, wooden ramp and woven grain baskets',
  b_stable: 'a Bronze Age timber and stone horse stable with open wooden stalls, sloped reed-and-clay roof, hay troughs, wooden paddock fence and leather harnesses',
  b_smithy: 'an Iron Age military war-smithy with heavy stone forge chimney, open timber shed over a brick hearth, iron anvil on an oak stump, quenching barrel and weapon racks',

  // ── Stein & Baustoffe ─────────────────────────────────
  stonestore: 'a primitive prehistoric stone stockpile enclosure made of low dry-stacked fieldstone walls, timber posts and sorted mounds of flint and river boulders',
  marblestore: 'a Classical Antiquity marble storage yard with limestone retaining walls, timber A-frame lifting hoist and neatly stacked rough-cut white marble blocks',
  mason: 'a Neolithic stonemason workshop with an open timber-posted thatch shed, heavy stone cutting table, wooden mallets, chisels and stacks of squared limestone blocks',
  brickkiln: 'a Neolithic domed clay brick kiln made of mudbrick with an arched firing tunnel, smoke vent at the crown and neat rows of drying clay bricks beside it',
  potworks: 'a Neolithic pottery workshop with a wattle-and-daub hut, outdoor clay beehive firing kiln, wooden potter wheel bench and stacked terracotta amphorae and bowls',
  polisher: 'a Classical stone polishing hall with a tiled open timber pavilion, heavy stone grinding troughs, water cistern and smooth polished marble slabs',
  limekiln: 'a medieval cylindrical stone lime kiln built into a stepped masonry base with iron-bound firing arch, upper loading ramp and white limestone heaps',
  mortarmixer: 'a medieval masonry mortar-mixing yard with a circular stone mixing basin, timber stirring beam, covered lime shed and wooden buckets of sand and mortar',
  glassworks: 'a Renaissance brick glasshouse with a tall central conical brick furnace chimney, glowing brick glory-hole arch, stacked firewood and cooling racks of glass vessels',
  lensgrinder: 'a Renaissance optical lens-grinding workshop with arched leaded windows, stone facade, wooden precision grinding benches and brass frames visible by the entrance',
  theater: 'a Classical Antiquity semicircular limestone amphitheater miniature with tiered stone seating rows, central circular orchestra floor and carved stone stage backdrop',
  artists: 'a Classical sculptor atelier with a stone colonnaded studio, terracotta tile roof, timber crane jib and unfinished white marble statues and column capitals',
  schools: 'a Classical public schoolhouse with rectangular plastered limestone walls, shaded columned portico, terracotta roof and carved stone entrance steps',
  festivals: 'a Classical festive plaza pavilion with stone-paved circular terrace, four carved limestone pillars, draped woven cloth canopy and ceremonial bronze braziers',
  runeworks: 'a mystical stone rune-carving workshop with dark carved basalt walls, gothic arches and an open courtyard floor inlaid with a glowing gold rune circle pedestal (no floating crystal or levitating objects)',
  stonecollector: 'a prehistoric stone-gathering site with scattered fieldstone boulders, mossy flint outcrops, wicker carrying baskets and crude wooden digging levers',
  quarry: 'a Neolithic open terraced limestone quarry pit with stepped raw rock faces, wooden ramp, timber tripod hoist and piles of rough quarried stone blocks',
  claypit: 'a Neolithic excavated wet clay pit with stepped earthen banks, wooden plank walkways, wicker baskets filled with raw gray-ochre clay and wooden spades',
  marblequarry: 'a Classical Antiquity stepped white marble quarry with cleanly cut gleaming marble cliff terraces, heavy timber shear-leg crane and cut marble monoliths',
  sandpit: 'a futuristic automated silica sand extraction facility with stepped pale sand terraces, clean white composite hopper silos and compact electric conveyor boom',
  gravelcrusher: 'a 19th-century industrial steam-powered stone crusher plant with dark riveted iron hopper, red brick engine house, heavy steel jaw-crusher chute and gravel piles',
  w_pyramid: 'a colossal ancient Egyptian great pyramid wonder with steep smooth sloping faces of polished white limestone casing stones, perfectly sharp straight edges rising to a single point crowned by a gleaming solid gold pyramidion capstone, a small columned sandstone mortuary temple with a dark entrance at the foot of the front face, an avenue of crouching lion-bodied sphinx statues and two tall carved granite obelisks flanking the approach',
  cementworks: 'an early industrial Portland cement works with a red brick furnace tower, soot-stained brick smokestack, limestone silos and two low stepped concrete roller piers with an open gap between them (no rotary kiln drum mounted)',
  mixingplant: 'an industrial concrete batching plant with riveted steel aggregate hoppers, corrugated iron chute tower, stone foundation pad and an open lower steel cradle frame ready for a separate mixing drum (no rotating drum mounted)',
  datacenter: 'a sleek futuristic hyper-scale data center building with matte white modular composite walls, dark louvered cooling arrays, rooftop solar fins and soft cyan status light strips',
  ailab: 'a futuristic AI research institute with curved white ceramic-composite architecture, large tinted glass dome, cylindrical quantum server core and subtle cyan lighting',
  ethicscouncil: 'a futuristic civic ethics council hall with balanced circular white stone-and-composite rotunda, clean vertical glass fins, symmetrical ramps and calm architectural lines',
  refinery: 'a modern industrial oil refinery complex with vertical steel distillation fractionating columns, tangled silver pipe racks, spherical pressure tanks and concrete pad',

  // ── Erz & Schmelze ────────────────────────────────────
  metalstore: 'a Bronze Age metal ingot storehouse with thick stone walls, heavy timber double doors bound in bronze straps, tiled roof and stacked copper and bronze bars',
  steelstore: 'a medieval fortified steel warehouse with cut ashlar stonework, iron-barred small windows, steep slate roof and stacked steel bars under a timber overhang',
  leadsmelter: 'an Iron Age lead smelting house with a squat stone-and-clay shaft furnace, short smoke flue chimney, stacked grey lead pigs and charcoal baskets',
  smelter: 'a Bronze Age ore smelting workshop with twin clay-lined stone furnaces, leather hand-bellows, stone chimney hood, charcoal piles and bronze crucibles',
  foundry: 'a Bronze Age bronze foundry with an open stone-and-timber hall, central glowing hearth pit, clay casting molds, long tongs and stacked bronze ingots',
  bellfoundry: 'a medieval stone bell foundry with a tall timber-framed casting hall, brick melting furnace chimney, wooden hoist gantry and a cast bronze church bell in the yard',
  banesmith: 'an anti-magic forge citadel built from heavy dark iron-banded stone and cold-iron grates, massive rune-suppressing anvil yard and silver-salted stone pillars',
  wiredrawing: 'a modern brick-and-concrete wire drawing factory hall with sawtooth skylight roof, steel spool racks of copper wire coils outside and industrial loading dock',
  cableworks: 'a modern heavy electrical cable factory with corrugated steel industrial hall, giant wooden cable drums arranged on a concrete apron and overhead gantry crane',
  crystalfarm: 'a magical arcane crystal cultivation conservatory with dark stone gothic ribs, tall glass-and-gold lattice dome and clusters of glowing violet mana crystals growing inside',
  sanctum: 'a grand luminous gothic stone cathedral sanctum with twin carved limestone spires, rose window, flying buttresses and warm golden light glowing from tall lancet windows',
  electroworks: 'a modern electrical machinery plant with reinforced concrete walls, large industrial steel-framed windows, rooftop transformer insulators and copper coil crates',
  electronicsworks: 'a sleek late-modern electronics assembly plant with clean paneled steel facade, rooftop HVAC units, glass entrance lobby and orderly loading bays',
  opticsworks: 'a futuristic precision photonics and optics laboratory with matte white curved composite shell, tinted skylight prism dome and clean high-tech airlock entrance',
  batteryworks: 'a futuristic gigafactory battery manufacturing plant with white modular composite bays, blue-black rooftop solar arrays, cylindrical cooling silos and clean geometry',
  coppermine: 'a Bronze Age copper mine entrance cut into a rocky hillside with heavy timber pit-props, wooden ore chute, woven ore baskets and greenish malachite copper ore heaps',
  tinmine: 'a Bronze Age tin mine adit in rugged gray rock with timber tunnel framing, wooden windlass hoist, ore sorting trough and heaps of dark tin ore stones',
  leadmine: 'an Iron Age hillside lead mine portal with sturdy mortared stone arch, timber shoring beams, iron-bound ore cart tracks and gray galena ore piles',
  coalpit: 'a Renaissance coal mine headframe with heavy oak timber A-frame winding tower having an open top axle fork (no pulley wheel mounted), dark brick hoist house and mounds of black bituminous coal',
  lithiummine: 'a futuristic clean lithium extraction facility with white modular brine-processing tanks, terraced pale evaporation basins and sleek titanium pipework',
  manaspring: 'a magical natural mana spring nexus with a carved basalt stone basin, swirling luminous cyan-violet crystal formations and ancient golden runic boundary stones',
  w_cathedral: 'a towering medieval Gothic cathedral wonder built of pale carved limestone with soaring twin bell towers, flying buttresses, pointed arches and intricate stained-glass rose window',
  cokery: 'a 19th-century industrial coking plant with a battery of dark red brick coke ovens, tall brick chimney, iron quenching tower and piles of silvery-gray coke',
  bessemer: 'a 19th-century Bessemer steel converter hall built of dark soot-stained brick and iron trusses with an iconic pear-shaped riveted iron tilting converter and heavy chimney',
  rollingmill: 'a long 19th-century industrial brick and iron steel rolling mill with monitor clerestory roof, tall brick smokestack and stacked rolled steel rails on the yard',
  powerplant: 'a modern thermal power station with massive concrete turbine hall, tall striped concrete smokestack, twin hyperbolic concrete cooling towers and electrical switchyard',
  siliconworks: 'a futuristic ultra-clean silicon wafer fab with gleaming matte white composite cleanroom box, stainless steel external micro-filtration ducts and glass bridge',
  chipfab: 'a futuristic semiconductor lithography megafab with sculpted white-and-dark-titanium cleanroom blocks, precision cooling towers and subtle cyan accent lines',

  // ── Eisen, Gold & Maschinen ───────────────────────────
  treasury: 'a Classical Antiquity fortified stone treasury vault with massive ashlar limestone blocks, bronze-studded heavy oak doors, stepped portico and terracotta tile roof',
  toolstore: 'a prehistoric timber-and-hide tool storage shelter with sturdy forked log posts, woven reed roof and neat racks of flint axes, wooden hafts and stone hammers',
  bloomery: 'an Iron Age clay-and-rubble-stone bloomery iron smelting furnace with a tapered conical clay chimney shaft, stone base plinth, wooden double leather bellows, dark charcoal pile, reddish iron ore heap and slag chunks under a rustic open timber lean-to roof',
  forge: 'an Iron Age village blacksmith forge with rubble-stone walls, clay plaster, wide arched stone hearth chimney, open front porch, iron anvil on a massive oak block, wooden cooling trough and hanging tongs',
  toolsmith: 'an Iron Age toolmaker smithy with mortared stone base, tiled roof, wooden workbench porch, stone grinding wheel on a wooden frame and racks of forged iron axes, sickles and chisels',
  steelworks: 'a medieval master steel forge with robust cut stone walls, twin brick chimneys, timber-framed upper loft, water-trough quench tank and iron-strapped crates of steel bars',
  mint: 'a Classical Antiquity civic mint house with refined limestone ashlar facade, iron-barred windows, terracotta roof, small smelting chimney and bronze coin chests at the portico',
  blastfurnace: 'a Renaissance tall stone-and-brick blast furnace tower with massive battered masonry stack, wooden charging ramp bridge, side timber bellows shed with a clean flat wall and iron axle socket (no waterwheel attached) and dark slag heap',
  hammerworks: 'a medieval trip-hammer iron forge built of dark stone and heavy oak beams with a tall stone chimney, open timber work bay, heavy iron anvil block and a clean side stone wall with an iron axle bearing port (no external waterwheel attached)',
  cartwright: 'an Iron Age wainwright and cart-maker workshop with timber-and-clay walls, tiled roof, open carpentry bay, leaning wooden spoked wheels and a half-built wooden handcart',
  roadworks: 'an Iron Age road-builders depot with a stone-and-timber tool shed, stacked flat paving flagstones, heaps of crushed gray slag gravel and wooden wheelbarrows',
  conveyor: 'a 19th-century industrial transfer house with red brick machinery tower, elevated steel-truss inclined conveyor belt gallery and cast-iron hopper chute',
  depotstore: 'a 19th-century industrial rail freight depot warehouse built of red brick with arched loading doors, overhanging corrugated iron canopy, wooden crates and steel barrels',
  recycling: 'a futuristic automated material recycling center with clean white-and-slate modular sorting bays, compact enclosed shredder silos and sorted metal ingot pallets',
  ironmine: 'an Iron Age iron mine seen as a deep vertical mine shaft in the ground, a large square black hole sunk straight down into rust-red rocky earth, lined with heavy oak cribbing timbers and disappearing into total darkness below, over the shaft opening a sturdy open timber A-frame windlass with a hand crank, rope and a wooden ore bucket hanging into the hole, rough stone walls around the shaft collar, an iron-bound wooden ore cart on short timber rails and big rust-red iron ore piles around it, a low rocky mound of red earth behind, everything open to the sky with no building, no hut, no gate, no doorway and no roof',
  goldpan: 'an Iron Age riverbank gold-panning camp with wooden sluice troughs on trestles, gravel washing boxes, reed shelter lean-to and stacked wooden gold pans',
  goldmine: 'an Iron Age fortified hillside gold mine entrance with dressed limestone arch, sturdy timber beams, heavy wooden ore winch and quartz-gold ore piles',
  w_dome: 'a magnificent Renaissance domed cathedral wonder inspired by Florence, featuring an octagonal terracotta ribbed dome, white-and-green marble cladding, lantern cupola and arched nave',
  w_palace: 'a grand Victorian crystal palace exhibition hall wonder built almost entirely of glass panes in a slender white-painted cast-iron lattice frame, a long nave with a tall barrel-vaulted glass roof crossed by a higher central glass transept, stepped glass tiers, rows of arched glass windows, decorative iron finials and flagpoles, sunlight glinting on thousands of glass panes',
  stud: 'a medieval horse stud farm with a stone-and-timber barn, steep shingled roof, wooden fenced training corral, hay loft overhang and stone watering trough',
  leywell: 'a magical Ley-Line wellhead monument with a circular carved marble-and-basalt fountain basin inlaid with gold runes and a sunken central arcane well socket (no levitating monoliths or floating energy beams)',
  steamengine: 'a 19th-century brick steam boiler house with a massive riveted horizontal black iron boiler, brass pressure gauges, tall red brick smokestack and coal bunker',
  factory: 'a 19th-century multi-story red brick machine factory with tall arched grid windows, sawtooth roof skylights, iron fire escape and brick chimney stack',
  locoworks: 'a 19th-century locomotive assembly roundhouse-style brick hall with massive arched timber-and-iron bay doors, overhead steel crane girder and short track stub',
  engineworks: 'a modern automotive and diesel engine factory with reinforced concrete structure, ribbed steel siding, glass clerestory windows and crated metal engine blocks',
  vehicleworks: 'a modern vehicle assembly plant with wide corrugated steel industrial hangar, bright glass office front, loading docks and rooftop ventilation ducts',
  robotworks: 'a futuristic robotics fabrication plant with angular matte white composite hull, dark titanium framing, glazed robotic assembly bay and subtle cyan accent strips',
  nanolab: 'a futuristic nanotechnology research dome with geodesic titanium-and-glass shell, clean white cylindrical lab pods and precision atmospheric filtration spires',

  // ── Waffen & Pulver ───────────────────────────────────
  armory_store: 'a prehistoric fortified weapon cache hut made of thick lashed logs, fieldstone base, animal-hide roof flap and racks of bone spears and flint clubs',
  magazinestore: 'a Renaissance thick-walled vaulted stone and brick gunpowder magazine bunker with heavy iron-studded door, tiny barred vents and earth-bermed masonry base',
  workbench: 'a prehistoric open-air flint-knapping and tool-making workspace with a flat stone anvil slab, wooden leaning canopy of hides and branches, flint flakes, bone tools and coiled fiber ropes',
  tipmaker: 'a Neolithic arrowhead and flint-point workshop with a wattle-and-daub hut, thatched roof overhang, stone knapping bench and woven trays of sharp flint points',
  bowyer: 'a Bronze Age bowyer workshop with plastered stone walls, shaded timber porch, wooden bow-tillering rack, curing yew staves and coiled sinew bowstrings',
  armorer: 'a Neolithic leather-armor workshop with a timber-and-clay hut, reed thatch roof, wooden armor-stand rack holding stitched rawhide shields and leather vests',
  weaponsmith: 'an Iron Age weaponsmith forge with heavy stone hearth, tiled timber roof, glowing forge recess, anvil stump and iron racks displaying forged iron swords and spearheads',
  platery: 'a medieval armorer and plate-smithy with stone lower floor, half-timbered upper story, brick chimney, specialized dishing anvil and steel breastplate stands',
  bowmaker: 'a medieval master longbow-maker workshop with dark timber framing, steep shingle roof, tall drying racks of yew bow staves and wooden shaving horse bench',
  saltpeterworks: 'a Renaissance saltpeter boiling works, an open-sided timber shed with a steep tiled roof and a tall louvered vent lantern sheltering two huge round copper boiling cauldrons set into a long brick furnace bench with stoke holes, beside it a row of large wooden leaching vats on raised trestles with wooden troughs and spouts dripping brine into a stone settling basin, shallow square crystallization pans crusted with white saltpeter crystals, heaps of dark nitre earth and stacked firewood, the cauldrons and vats clearly visible and dominating the scene',
  powdermill: 'a Renaissance stone-and-timber gunpowder mill with thick stone blast walls, lightweight wooden plank roof, wooden stamping pestles and sealed powder kegs',
  cannonfoundry: 'a Renaissance heavy brick-and-stone cannon foundry with a towering brick reverberatory furnace chimney, heavy timber lifting gantry and newly cast bronze cannon barrels',
  gunsmith: 'a Renaissance musket and gunsmith workshop with brick facade, sandstone window trim, small iron forge chimney and wooden racks of matchlock muskets',
  fletcher: 'a Bronze Age fletcher arrow-making workshop with mudbrick walls, reed overhang, wooden feather-trimming bench and bundles of fletched bronze-tipped arrows in barrels',
  sulfurpit: 'a Renaissance volcanic sulfur extraction pit with terraced yellowish-ochre rock ledges, wooden plank ramps, stone melting pots and stacked crates of bright yellow sulfur',
  oilrig: 'a modern onshore steel oil pump base on a weathered concrete pad featuring a dark steel A-frame Samson post with an empty top pivot bearing (no nodding horsehead walking beam attached), cylindrical steel storage tank and utility pipes',
  w_tower: 'a monumental modern architectural Tower of the Winds wonder combining sculpted reinforced concrete, sleek brushed steel spire, glass observation ring and a clean circular rotor hub mount at the upper crown (no spinning turbine blades attached)',
  w_hellgate: 'a colossal ominous mythical Hellgate wonder, a towering jagged gateway of black obsidian and charred volcanic basalt carved like twisted horns and bone, a deep shadowy pointed archway with a swirling dark portal glowing ember-red from within, ancient demonic runes cracked open with smoldering magma-orange light, heavy rusted iron chains hanging between thorned spikes, giant horned guardian gargoyles crouching on both sides, iron braziers burning with low dark crimson flames, scorched cracked ground skirt with faint glowing fissures',
  w_heavengate: 'the most majestic and opulent wonder of the realm, a colossal Heaven Gate cathedral-scale triumphal gateway of gleaming white marble and polished gold rising in three stacked tiers, a vast central pointed archway flanked by twin soaring bell towers with gilded onion domes and needle spires, a wide grand staircase sweeping up to the gate, rows of giant winged angel statues with outstretched wings guarding the steps, gold-leaf filigree and carved seraphim reliefs covering every surface, a huge golden sunburst halo crowning the summit, the archway filled with radiant warm golden divine light',
  armsfactory: 'a 19th-century brick rifle and arms manufactory with symmetrical arched factory windows, central clock gable, tall brick chimney and crated wooden munition boxes',
  ammofactory: 'a 19th-century industrial munitions plant with heavy red brick blast-bay walls, corrugated iron roofs, copper lightning rods and stacked steel cartridge crates',
  balloonhall: 'a 19th-century monumental arched iron-and-glass dirigible balloon hangar hall with massive ribbed steel vault, tall sliding hangar doors and brick side piers',
  armorworks: 'a futuristic composite exo-armor factory with angled dark titanium and matte white armored plating, clean industrial bay doors and precision gantry lights',
  droneworks: 'a futuristic autonomous drone manufacturing facility with sleek white modular hangar bays, rooftop hexagonal landing pad with cyan markings and clean composite walls',
  rocketworks: 'a futuristic aerospace rocket assembly building with tall vertical white-and-titanium high-bay tower, reinforced blast doors and sleek telemetry antenna mast',

  // ── Nahrung ───────────────────────────────────────────
  granary: 'a prehistoric sunken earthen storage pit lined with fieldstones and woven reeds, topped by a conical thatched timber lid and surrounded by dried berry baskets',
  coldstore: 'a modern insulated cold-storage warehouse with ribbed white-and-gray steel panels, heavy sealed refrigerator loading doors and rooftop industrial chiller fans',
  well: 'a Neolithic circular fieldstone village well with mossy stone curb, forked timber upright posts, wooden crossbeam winch, coiled fiber rope and clay water jug',
  oven: 'a Neolithic outdoor domed mud-and-stone bread oven on a sturdy fieldstone plinth with an arched baking mouth, small wooden thatch canopy and stacked firewood',
  pickling: 'a Bronze Age meat-salting and pickling house with thick plastered stone walls, cool shaded timber porch, wooden brine vats, salt baskets and hanging cured meats',
  saltworks: 'a Bronze Age salt-boiling house with a low stone hearth furnace, wide shallow terracotta brine evaporation pans, wooden smoke vent roof and woven baskets of white salt',
  mill: 'an Iron Age and Classical stone-and-timber grain millhouse with mortared rubble-stone lower walls, warm weathered terracotta tile roof, a clean flat side stone wall with a small protruding iron drive-axle hub and timber sluice chute (no waterwheel attached), heavy round stone millstones and burlap grain sacks by the wooden door',
  bakery: 'a Classical Antiquity stone village bakery with plastered walls, terracotta tile roof, protruding domed brick baking oven with stone chimney and wooden racks of round loaves',
  brewery: 'a Renaissance brick-and-timber brewhouse with stepped gable facade, tall copper-hooded malt kiln vent, stacked oak beer barrels and wooden grain carts',
  potashworks: 'an Iron Age potash boiling shed with rough fieldstone furnace, large iron leaching cauldrons, open timber gable roof and stacked hardwood ash barrels',
  apothecary: 'a medieval stone-and-half-timbered apothecary shop with steep slate roof, small leaded bay window, herb drying bundles hanging under the eaves and stone mortar sign',
  alchemylab: 'a magical alchemist tower laboratory built of carved stone and gilded brass with domed glass conservatory roof, bubbling arcane alembics and softly glowing crystal vials',
  shadowcauldron: 'a dark magical ritual brew-house made of weathered black basalt arches surrounding a massive etched iron cauldron glowing with eerie dark violet mist',
  smokehouse: 'an Iron Age tall timber-and-clay smokehouse cabin with stone fire-box base, slatted wooden gable roof vents for smoke, stacked alder firewood and wooden curing racks',
  hunter: 'a prehistoric hunter camp clearing with a sturdy timber meat-drying rack, stretched animal pelts on wooden frames, bone spears leaning on a hide lean-to and stone fire pit',
  gatherer: 'a prehistoric berry and fiber foraging clearing with lush wild berry shrubs, woven reed gathering baskets, drying bundles of plant fibers and a small stick-and-bark shelter',
  field: 'a Neolithic cultivated grain plot bordered by low stacked fieldstones and wattle fencing, neat rows of golden-brown emmer wheat stalks and a wooden digging stick',
  oatfield: 'a medieval fenced oat field plot with rustic split-rail oak fencing, dense golden oat stalks, tied grain sheaves and a small wooden field-gate',
  herbgarden: 'a magical terraced apothecary herb garden framed by low carved marble walls, glowing luminous botanical beds, stone paths and a central crystal-topped sundial',
  w_elevator: 'a breathtaking futuristic space-elevator anchor terminal wonder with a massive white-and-titanium hexagonal base citadel, four converging tension pylons and a sleek open central launch ring guide (no elevator pod or tether cable attached)',
  cannery: 'a 19th-century brick food cannery factory with tall arched windows, corrugated steel roof monitor, brick steam chimney and stacked tin-plate packing crates',
  chemfactory: 'a 19th-century industrial chemical works built of red brick with external cast-iron acid tanks, riveted pipes, timber-slatted cooling tower and tall brick smokestack',
  chemworks: 'a modern industrial chemical processing plant with reinforced concrete control building, cylindrical steel reactor vessels, silver pipeline bridge and safety walkways',
  pharmaworks: 'a modern pharmaceutical production facility with clean concrete-and-glass laboratory wings, rooftop stainless air-handling units and hygienic loading bays',
  tireworks: 'a modern industrial rubber and tire factory with wide brick-and-steel manufacturing hall, vulcanizing steam vents and neatly stacked black rubber tires on pallets',
  solarworks: 'a futuristic solar energy plant on a flat brushed-metal platform, a cluster of clean white composite inverter and battery housings connected by steel pipes and railings, surrounded and towered over by many huge angled dark photovoltaic solar panel arrays, each panel far taller than the housings, the big panels covering most of the platform and dominating the silhouette, brushed aluminum frames on sturdy steel legs',
  fusion: 'a futuristic compact tokamak fusion reactor facility with a sculpted white-and-titanium cylindrical containment dome, radial cryo-cooling fins and glowing cyan plasma core window',

  // ── Vieh & Felder ─────────────────────────────────────
  barn: 'a Bronze Age heavy timber and mudbrick storage barn with thick sloped reed roof, wide double wooden plank doors, hay stacks and woven grain baskets',
  tankstore: 'a modern fuel and oil tank farm with three riveted silver-gray cylindrical steel storage tanks surrounded by a low concrete containment bund and steel access stairs',
  tannery: 'a Neolithic leather tannery yard with sunken wooden-and-clay soaking vats, stretched animal hides lashed onto angled timber drying frames and a small thatched work hut',
  lightchamber: 'a radiant divine sanctuary chamber built of white marble and inlaid gold filigree with tall arched luminous crystal windows and a gilded sun-crest roof spire',
  academy: 'a grand magical arcane academy hall with tall gothic stone arches, slate spire roofs, gilded astronomical armillary sphere on the courtyard and glowing stained glass',
  elderscouncil: 'an ancient wisdom council rotunda made of pale carved stone pillars, concentric stepped marble seating, carved wooden canopy and golden braided rune inlays',
  ritualcircle: 'an ancient mystical stone ritual circle with seven carved basalt standing stones inlaid with glowing violet runes around a flat circular inscribed stone dais',
  cleanstore: 'a futuristic airtight cleanroom storage depot with gleaming matte white modular composite vaults, sealed titanium airlock doors and subtle cyan status strips',
  rocketfuel: 'a futuristic cryogenic rocket-propellant plant with gleaming spherical white-and-steel liquid oxygen tanks, insulated pipe manifolds and modular white control building',
  hellmaw: 'a sinister demonic obsidian-and-iron sacrificial pit monument with jagged black basalt spikes curving inward around a smoldering crimson-violet fissure',
  pen: 'a Neolithic circular livestock pen fenced with woven wattle branches and sturdy timber posts, containing a small thatched lean-to feeding shelter and wooden water trough',
  cattle: 'a Bronze Age fenced cattle pasture compound with rough stone-and-timber fence, wooden hay feeder rack, small thatched herdsman shelter and packed earth gate',
  chickens: 'a Bronze Age village poultry yard with a raised wattle-and-daub chicken coop, reed thatch roof, low woven twig enclosure and wooden grain trough',
  shipyard: 'a Renaissance wooden riverside shipyard with heavy oak slipway cradles, tall timber lifting sheer-legs, plank-steaming shed and a partially built wooden ship hull frame',
  oxpasture: 'a Bronze Age heavy-oxen paddock with stout oak timber fencing, stone watering basin, thatched ox-yoke shelter and bundles of golden fodder',
  waterwheel: 'an Iron Age mortared stone mill-race water channel and sturdy timber gear-house abutment with twin open wooden axle bearings and a wooden sluice gate, ready to hold a separate central waterwheel (empty open wheel channel with no wheel mounted)',

  // ── Fasern, Stoffe & Fluss ────────────────────────────
  reedstore: 'a prehistoric open-sided reed storage rack made of lashed timber poles, sloped reed-bundle roof and neatly stacked sheaves of dried riverbank reeds',
  decaypit: 'a dark mystical necrotic composting and decay basin built of mossy cracked basalt walls, dark iron grates and eerie faint pale-green-violet alchemical vapors',
  ropery: 'a Neolithic rope-making workshop with a long narrow timber-and-thatch open shed, wooden rope-twisting spindles, bundles of raw plant fibers and thick coiled ropes',
  weaver: 'a Bronze Age weaver cottage with ochre-plastered stone walls, reed thatch roof, open porch displaying an upright wooden warp-weighted loom and rolls of woven wool cloth',
  linenweaver: 'a Bronze Age linen weaving workshop with dressed stone walls, flat clay-and-timber roof, wooden flax-retting tubs and folded pale linen bolts on a wooden bench',
  fullingmill: 'a medieval stone-and-timber fulling mill house with steep shingle roof, clean flat side stone wall with a small iron axle socket (no waterwheel attached), outdoor wooden cloth-stretching tenter frames and stacked wool bales',
  dyeworks: 'a medieval dyer workshop with stone ground floor, half-timbered upper loft, steaming copper dye vats under a timber shed and wooden drying racks draped with deep blue, crimson and ochre cloth',
  parchmentworks: 'a medieval parchment maker workshop with stone walls, steep tiled roof, wooden lime-soaking tubs and upright timber frames stretching taut cream parchment skins',
  monastery: 'a medieval stone abbey monastery with compact scriptorium cloister courtyard, arched stone arcade, steep red-tile roof, small bell gable and herb courtyard',
  printer: 'a Renaissance master printing house with red brick walls, carved sandstone gable, tall leaded windows, wooden screw printing press visible in the doorway and stacked paper bales',
  pumpworks: 'a Renaissance mine drainage pumping station where the pumps are the main feature, a low open-fronted stone and timber pump house with a tall reinforced stone gable wall carrying an empty upper iron pivot saddle (no rocking balance beam or pump rods attached), in front of it a wide timber-framed mine shaft head with several big vertical bronze-banded wooden pump cylinders and iron piston housings standing upright out of the shaft, thick bored-log water pipes and iron-hooped wooden pipes running from the pumps into a long wooden outflow trough and a round stone water cistern, two cast-iron hand pump stands with long levers, coiled ropes, iron valves and spare pump pipes stacked beside the shaft',
  shepherd: 'a Bronze Age shepherd station with a low dry-stone fold wall, small timber-and-thatch shepherd hut, wooden shearing bench and stacked bundles of raw wool',
  flaxfield: 'a Bronze Age cultivated flax field plot bordered by low earth-and-stone banks, dense slender blue-flowered flax stalks and tied sheaves drying on wooden racks',
  sheepfarm: 'a medieval stone-and-timber sheep farmstead with steep shingled barn roof, sturdy wooden fenced fold yard, hay racks and wool-packing loft',
  reedcutter: 'a prehistoric riverbank reed-harvesting camp with dense tall marsh reeds, lashed wooden walkway planks, flint sickles and tied reed bundles stacked on dry ground',
  fisher: 'a Neolithic wooden riverside fishing dock with lashed timber pilings, woven reed fishing traps, draped fiber fishing nets on poles and a hollowed-out wooden dugout canoe',
  dyegarden: 'a medieval terraced dye-plant botanical garden bordered by woven wattle beds filled with colorful madder, woad and weld blossoms plus a small wooden potting shed',

  // ── Holz & Forst ──────────────────────────────────────
  woodstore: 'a prehistoric stacked log yard with forked timber support frames, pitched bark-and-hide rain shelter roof and neat piles of rough felled tree trunks and bark',
  charcoal: 'a Neolithic charcoal burner clearing with a dome-shaped earth-and-turf covered charcoal kiln mound, small smoking clay vents, stacked cut billet wood and woven charcoal baskets',
  sawmill: 'a Neolithic timber-splitting and early sawmill workshop with heavy log trestles, open timber frame with thatched gable roof, stacked split planks and wood shavings',
  platemill: 'a Bronze Age heavy timber-board workshop with dressed stone footings, stout timber beams, bronze-toothed frame saw rack and neatly stacked thick wooden structural plates',
  glueworks: 'a Bronze Age bone-and-hide glue boiling shed with a low stone-and-clay hearth, large clay rendering pots, open reed-thatched timber canopy and stacked bone baskets',
  carpentry: 'an Iron Age master carpentry workshop with stone base, clay-plastered walls, terracotta tile roof, open timber yard with heavy squared oak roof beams and sawhorses',
  pitchworks: 'a medieval pine-tar and pitch kiln yard with a brick-and-clay tar-distilling oven, sloped stone collection trough, pine-stump piles and sealed wooden pitch barrels',
  cooperage: 'a medieval cooper barrel-making workshop with stone-and-half-timbered walls, tiled roof, wooden steam-bending frame and neatly stacked oak staves and finished iron-hooped barrels',
  papermill: 'a Renaissance stone-and-brick paper mill house with steep tiled drying-loft roof with louvered wooden shutters, a clean flat side wall with an iron axle bearing socket (no waterwheel attached) and stacks of damp rag bales',
  inkworks: 'a Renaissance ink-maker workshop with brick-and-sandstone facade, arched entrance, small copper boiling hearth outside and crates of dark ceramic ink bottles',
  artifactsmith: 'a magical arcane artifact forge with carved basalt-and-marble pillars, ornate gothic stonework and a solid central luminous crystal anvil mounted on a stepped stone dais (no floating rings or levitating objects)',
  golemworks: 'a monumental magical golem-sculpting workshop with massive carved stone hall, heavy rune-etched wooden crane gantry and a towering half-finished stone-and-gold golem frame',
  lumberjack: 'a prehistoric lumberjack clearing with freshly felled rough timber logs, massive tree stumps, lashed log A-frame skid, flint axes embedded in a chopping block and hide lean-to',
  forester: 'a Neolithic forester lodge with a cozy wattle-and-daub timber hut, thick reed thatch roof, fenced wooden seedbed nursery trays of tiny green tree saplings and watering jars',
  b_windmill: 'a classic European round brick mill tower building, a tall round tapering tower of weathered dark red-brown brick narrowing toward the top, a wide circular wooden gallery stage with plank floor and wooden railing running all around the tower at one third of its height, carried on many diagonal timber struts, a dark wooden dome-shaped cap on top with long diagonal wooden tail braces reaching down to the gallery, only a short bare iron axle stub ending in a round red-painted hub at the front of the cap with nothing attached to it, the outline of tower and cap compact and clean with empty space all around the cap, small arched windows in the brick, a low brick storage annex with a red tile roof at the foot of the tower',

  // ── Türme (Verteidigung, alle Epochen) ────────────────
  tw_wood: 'a prehistoric defensive timber watchtower built from lashed rough logs, elevated wooden fighting platform with sharpened wooden palisade parapet and notched log ladder',
  tw_bow: 'a Bronze Age timber-and-stone archery watchtower with square rough-stone base, timber upper gallery with wooden arrow-slit shutters and sloped reed-and-tile roof',
  tw_ballista: 'an Iron Age Classical stone fortification watchtower built of mortared limestone blocks with a flat crenelated stone rooftop platform and a central circular timber turntable pedestal ready for a separate weapon mount (no ballista or siege weapon on top)',
  tw_fire: 'a massive squat medieval fire tower whose whole top is one giant wide wrought-iron fire cauldron held by heavy curved iron claws, the cauldron heaped to the rim with glowing red-hot coals and embers but with no flames and no smoke (the fire is added later as an animated effect), the iron glowing dull red at the rim, soot-blackened scorched stone walls with warm orange light shining out of narrow arrow slits, iron-grated machicolations for pouring burning pitch, no roof, no wooden house on top',
  tw_trebuchet: 'a medieval heavy fortified square stone bastion tower with battered ashlar walls, stone battlements and a wide flat paved rooftop platform with a central heavy timber pivot ring (no trebuchet or catapult on top)',
  tw_cannon: 'a Renaissance squat octagonal stone-and-brick artillery bastion tower with wide splayed embrasures and heavy cast-bronze cannon barrels protruding from the parapet',
  tw_mortar: 'a 19th-century heavy brick-and-iron coastal artillery redoubt pit with thick sloped brick parapet walls, ammunition niches and a flat central circular iron turret ring pedestal (no mortar or cannon mounted)',
  tw_tesla: 'a modern steel-and-concrete high-voltage defense tower topped by stacked ceramic insulators, heavy copper induction coils and a brushed metallic spherical discharge dome',
  tw_laser: 'a squat heavily fortified futuristic military laser defense emplacement, a low wide hexagonal armored bunker base twice as wide as it is tall with thick sloped gunmetal armor plates, heavy angled buttresses at each corner, recessed glowing red-orange power cells and thick armored energy cables feeding upward, ribbed black heat-sink fins and vents, warning stripes on the armor edges, a short massive armored neck ending in a flat circular top turret ring mount (no laser emitter head mounted, no dish, no saucer roof)',
};

/**
 * Eigene Materialien für einzelne Gebäude statt der Epochen-Materialien
 * (z. B. Höllentor: kein heller Marmor und Gold wie beim Himmelstor).
 */
export const MATERIAL_OVERRIDES: Record<string, string> = {
  ironmine:
    'Iron Age mining works using rough oak logs, split timber planks, dry-stacked fieldstone, rust-red iron ore and earth, hemp rope, dark forged iron fittings, no roof tiles, no thatch, no plaster walls',
  b_windmill:
    'Traditional European mill architecture using weathered dark red-brown hand-made brick, tarred dark oak timber, red clay roof tiles, painted iron fittings, no half-timbering, no stone tower',
  // Feuerturm: Kessel nur mit Glut, den großen Feuerball legt die Karte als animierten Effekt obendrauf.
  tw_fire:
    'Medieval fortress masonry using massive rough-cut dark gray granite blocks, heavy soot and scorch marks, blackened wrought iron bands and rivets, glowing ember-orange coal light, no open flames, no timber framing, no slate roof',
  tw_laser:
    'Near-future military hardware using dark gunmetal and graphite armor plating, scratched olive-gray composite panels, heavy riveted steel, hazard yellow-black warning stripes, glowing red-orange energy accents, no white panels, no antenna, no observation deck',
  w_pyramid:
    'Ancient Egyptian monumental architecture using smooth polished white Tura limestone casing, massive precisely fitted sandstone blocks, red Aswan granite, carved hieroglyph reliefs, burnished gold accents, no terracotta roof, no stepped terraces, no stairway up the side',
  w_palace:
    'Victorian ferro-vitreous architecture using clear glass panes, slender white-painted cast-iron columns and ribs, thin wrought-iron tracery, low pale stone plinth, no brick walls, no smokestacks',
  w_hellgate:
    'Dark gothic infernal architecture using pitch-black obsidian, charred soot-stained basalt, blackened wrought iron and rusted chains, deep crimson and ember-orange inner glow, no marble, no gold, no white stone, grim brooding atmosphere',
};

/** Baut aus dem zentralen Stil-Rahmen, der Epoche und der Objekt-Beschreibung den fertigen Prompt zusammen. */
export function buildPrompt(epoche: number, objectDesc: string, tierZusatz?: string, id?: string): string {
  const epochStyle = EPOCH_STYLES[epoche] ?? EPOCH_STYLES[1];
  const materials = (id && MATERIAL_OVERRIDES[id]) || epochStyle.materials;
  const parts = [
    `${STYLE_FRAME.prefix} ${objectDesc}`,
    tierZusatz ? tierZusatz : '',
    materials,
    STYLE_FRAME.suffix,
  ].filter(Boolean);
  return parts.join(', ');
}
