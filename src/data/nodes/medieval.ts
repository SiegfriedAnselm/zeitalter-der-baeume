import type { NodeDef } from '../../engine/types';

/**
 * Runde 3, Phase 10 (UMBAU-PLAN „Mittelalter und Renaissance“, PK Epoche 5–6, docs/REZEPTE.md): die vollen Ketten der
 * Epochen 5 und 6. Kennungen = Plätze im Bebauungsplan (`src/data/map.ts`).
 *
 * - Gestüt: Haferfeld → Gestüt (Pferde, Mist), Schäferei (Wolle aus Spreu)
 * - Tuch: Färbergarten, Walkmühle (Stoff → Tuch), Färberei
 * - Baustoffe: Sandgrube, Kalkofen, Mörtelmischer; Renaissance: Glashütte (Teamjob), Linsenschleiferei
 * - Zimmerei: Leimsiederei, Zimmerei (Teamjob Zweimann-Säge), Pechsiederei
 * - Stahl: Stahlschmiede, Glockengießerei (Teamjob Großguss); Renaissance: Kohlemine (Steinkohle)
 * - Bücher & Pulver (Renaissance): Papiermühle, Tintenküche, Druckerei (Teamjob), Salpetersiederei, Schwefelgrube, Pulvermühle
 * - Waffenkammer: Plattnerei, Bogner; Renaissance: Büchsenmacherei, Kanonengießerei (Teamjob)
 * - Energie: Windmühle (Wind, schwankend), Hammerwerk (Hammer), Pumpwerk (Pumpe)
 *
 * Mist blockiert das Gestüt, wenn ihn niemand abnimmt (Haferfeld, Färbergarten, Salpetersiederei – oder Ablassen).
 */
export const medievalNodes: NodeDef[] = [
  // ---------------------------------------------------------------- Gestüt (Epoche 5)
  {
    id: 'oatfield', category: 'horses', name: 'Haferfeld', icon: 'wheat', hireLabel: 'Anlegen', ring: 5,
    desc: 'Sät einen Hafer mit einem Krug Wasser und erntet drei; mit Mist gedüngt vier. Zehn Körner bleiben als Saatgut liegen. Hafer fressen Pferde, Ritter und Kundschafter – und zur Not auch die Bewohner.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Hafer wächst auch auf kargem Boden: Futter für Pferde.',
    grant: { oats: 10 },
    energy: { ox: 0.5 },
    effects: [
      { type: 'convert', input: { oats: 1, water: 1 }, output: { oats: 3 }, perMin: 4 },
      { type: 'convert', input: { oats: 1, water: 1, manure: 1 }, output: { oats: 4 }, perMin: 4 },
    ],
    cost: { tiers: [{ planks: 40, iron: 15, plow: 4 }, { steel: 30, beams: 20 }] },
  },
  {
    id: 'stud', category: 'horses', name: 'Gestüt', icon: 'horse', hireLabel: 'Bauen', ring: 5, after: 'oatfield',
    desc: 'Zieht aus vier Hafer, zwei Spreu und Wasser ein Pferd. Dabei fällt Mist an – Dünger fürs Haferfeld und den Färbergarten, später Salpeter fürs Pulver. Nimmt den Mist niemand ab, steht das Gestüt.',
    unlock: { stat: 'made:oats', gte: 30 },
    hint: 'Hafer ist da – fehlen nur Pferde. (Haferfeld)',
    discoverText: 'Die ersten Fohlen im Gestüt: Pferde für Ritter, Kundschafter und Wagen.',
    effects: [{ type: 'convert', input: { oats: 4, chaff: 2, water: 2 }, output: { horse: 1 }, byproducts: { manure: 2 }, perMin: 1 }],
    cost: { tiers: [{ planks: 40, iron: 20, leather: 10 }, { steel: 40, beams: 30 }] },
  },
  {
    id: 'sheepfarm', category: 'herding', name: 'Schäferei', icon: 'sheep', hireLabel: 'Bauen', ring: 5, after: 'oatfield',
    desc: 'Große Herden auf der Heide: aus zwei Spreu und Wasser zwei Wolle. Die zweite Quelle für Wolle – Stoff und Tuch brauchen viel davon.',
    unlock: { all: [{ age: 5 }, { stat: 'made:chaff', gte: 40 }] },
    hint: 'Spreu aus der Mühle könnte Schafe füttern. (Mittelalter, Mühle)',
    discoverText: 'Ein Schäfer zieht mit seiner Herde ein: mehr Wolle.',
    effects: [{ type: 'convert', input: { chaff: 2, water: 1 }, output: { wool: 2 }, perMin: 2 }],
    cost: { tiers: [{ planks: 40, cloth: 20 }, { steel: 30, fulledcloth: 20 }] },
  },
  // ---------------------------------------------------------------- Tuch (Epoche 5)
  {
    id: 'dyegarden', category: 'textile', name: 'Färbergarten', icon: 'berry', hireLabel: 'Anlegen', ring: 5,
    desc: 'Waid und Krapp: aus einem Krug Wasser zwei Farbpflanzen, mit Mist gedüngt drei. Färberei und Tintenküche brauchen sie.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Blauer Waid und roter Krapp wachsen im Färbergarten.',
    effects: [
      { type: 'convert', input: { water: 1 }, output: { dyeplants: 2 }, perMin: 3 },
      { type: 'convert', input: { water: 1, manure: 1 }, output: { dyeplants: 3 }, perMin: 3 },
    ],
    cost: { tiers: [{ planks: 30, bread: 20 }, { steel: 20, lime: 20 }] },
  },
  {
    id: 'fullingmill', category: 'textile', name: 'Walkmühle', icon: 'cloth', hireLabel: 'Bauen', ring: 5,
    desc: 'Stampft zwei Stoff mit Wasser zu einem dichten Tuch. Mit Wasserrad oder Hammerwerk doppelt so schnell, mit Wind schneller. Tuch brauchen Färberei, Kettenhemd und die Segel der Windmühle.',
    unlock: { all: [{ age: 5 }, { stat: 'made:cloth', gte: 40 }] },
    hint: 'Gewalkter Stoff hält Wind und Regen ab. (Mittelalter, Stoff)',
    discoverText: 'Schwere Hölzer stampfen den Stoff: Tuch!',
    energy: { water: 1, hammer: 1, wind: 0.5 },
    effects: [{ type: 'convert', input: { cloth: 2, water: 1 }, output: { fulledcloth: 1 }, perMin: 2 }],
    cost: { tiers: [{ planks: 40, iron: 15, nails: 40 }, { steel: 30, beams: 20 }] },
  },
  {
    id: 'dyeworks', category: 'textile', name: 'Färberei', icon: 'cloth', hireLabel: 'Bauen', ring: 5, after: 'fullingmill',
    desc: 'Färbt ein Tuch mit Pottasche als Beize und Farbpflanzen: Gefärbtes Tuch für Wappenröcke, Kathedrale und Kirche.',
    unlock: { all: [{ stat: 'made:fulledcloth', gte: 10 }, { stat: 'made:dyeplants', gte: 10 }] },
    hint: 'Tuch und Farbpflanzen – fehlt nur der Bottich. (Walkmühle, Färbergarten)',
    discoverText: 'Blau und Rot leuchten im Bottich: Die Färberei öffnet.',
    effects: [{ type: 'convert', input: { fulledcloth: 1, potash: 1, dyeplants: 1 }, output: { dyedcloth: 1 }, perMin: 1.5 }],
    cost: { tiers: [{ planks: 40, potash: 20, pots: 10 }, { steel: 30, glass: 10 }] },
  },
  // ---------------------------------------------------------------- Baustoffe (Epoche 5–6)
  {
    // Runde 3, Phase 10: Sand kommt schon im Mittelalter (Mörtel, Formsand, Glas) – bisher Zukunft
    id: 'sandpit', category: 'buildmat', name: 'Sandgrube', icon: 'stone', hireLabel: 'Graben', ring: 5,
    desc: 'Gräbt drei Sand je Gang: für Mörtel, Formsand der Glockengießerei, später Glas und Silizium.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Am Fluss liegt feiner Sand.',
    effects: [{ type: 'produce', res: 'sand', perMin: 10 }],
    cost: { tiers: [{ planks: 30, ropes: 20 }, { steeltool: 6, beams: 20 }] },
  },
  {
    id: 'limekiln', category: 'buildmat', name: 'Kalkofen', icon: 'fire', hireLabel: 'Bauen', ring: 5,
    desc: 'Brennt drei Steine mit einer Holzkohle zu zwei Kalk; Asche bleibt zurück. Kalk braucht der Mörtel.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Gebrannter Kalk zischt im Wasser: Der Kalkofen raucht.',
    effects: [{ type: 'convert', input: { stone: 3, coal: 1 }, output: { lime: 2 }, byproducts: { ash: 1 }, perMin: 2 }],
    cost: { tiers: [{ bricks: 40, blocks: 30 }, { steel: 30, mortar: 30 }] },
  },
  {
    id: 'mortarmixer', category: 'buildmat', name: 'Mörtelmischer', icon: 'wall', hireLabel: 'Bauen', ring: 5, after: 'limekiln',
    desc: 'Rührt einen Kalk, zwei Sand und Wasser zu drei Mörtel – für Burgmauer, Kathedrale und Windmühle.',
    unlock: { all: [{ stat: 'made:lime', gte: 10 }, { stat: 'made:sand', gte: 20 }] },
    hint: 'Kalk und Sand mit Wasser … (Kalkofen, Sandgrube)',
    discoverText: 'Mörtel hält die Steine zusammen: Jetzt sind Burgmauern möglich.',
    effects: [{ type: 'convert', input: { lime: 1, sand: 2, water: 1 }, output: { mortar: 3 }, perMin: 1.5 }],
    cost: { tiers: [{ planks: 30, lime: 20, pots: 10 }, { steel: 20, beams: 20 }] },
  },
  {
    // Teamjob: Glasbläser + Gehilfe
    id: 'glassworks', category: 'buildmat', name: 'Glashütte', icon: 'star', hireLabel: 'Bauen', ring: 6, after: 'mortarmixer',
    team: true,
    desc: 'Teamjob: Glasbläser und Gehilfe schmelzen zwei Sand, eine Pottasche und eine Steinkohle zu zwei Glas. Einer allein kann nicht blasen.',
    unlock: { all: [{ age: 6 }, { stat: 'made:hardcoal', gte: 20 }] },
    hint: 'Sand schmilzt erst in sehr heißem Feuer. (Renaissance, Steinkohle)',
    discoverText: 'Aus Sand wird Glas: Die Glashütte glüht.',
    effects: [{ type: 'convert', input: { sand: 2, potash: 1, hardcoal: 1 }, output: { glass: 2 }, perMin: 1.5 }],
    cost: { tiers: [{ bricks: 60, steel: 30, hardcoal: 30 }, { books: 10, castiron: 30 }] },
  },
  {
    id: 'lensgrinder', category: 'buildmat', name: 'Linsenschleiferei', icon: 'target', hireLabel: 'Bauen', ring: 6, after: 'glassworks',
    desc: 'Schleift aus einem Glas eine Linse – für das Fernrohr der Aufklärung, den Wachturm und Lesebrillen.',
    unlock: { all: [{ flag: 'research:optics' }, { stat: 'made:glass', gte: 10 }] },
    hint: 'Geschliffenes Glas lässt Fernes nah erscheinen. Erforsche „Optik“ (Wissen › Wissenschaft).',
    discoverText: 'Die erste Linse: Ferne Dinge rücken nah.',
    effects: [{ type: 'convert', input: { glass: 1 }, output: { lens: 1 }, perMin: 1 }],
    cost: { tiers: [{ glass: 20, steeltool: 6, beams: 10 }, { books: 20, castiron: 20 }] },
  },
  // ---------------------------------------------------------------- Zimmerei (Epoche 5)
  {
    id: 'glueworks', category: 'joinery', name: 'Leimsiederei', icon: 'bone', hireLabel: 'Bauen', ring: 5,
    desc: 'Kocht zwei Knochen und ein Fell mit Wasser zu zwei Leim – für Langbögen, Papier und Tinte.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Aus Knochen und Haut kocht man Leim.',
    effects: [{ type: 'convert', input: { bones: 2, fur: 1, water: 1 }, output: { glue: 2 }, perMin: 2 }],
    cost: { tiers: [{ planks: 30, pots: 10, iron: 10 }, { steel: 20, beams: 10 }] },
  },
  {
    // Teamjob „Zweimann-Säge“: zwei Plätze je Stufe (Meilenstein 5 → 6: vier Teamjobs voll besetzt)
    id: 'joiner', category: 'joinery', name: 'Zimmerei', icon: 'saw', hireLabel: 'Bauen', ring: 5,
    team: true, teamPairs: 2,
    desc: 'Teamjob Zweimann-Säge: Zimmermann und Gehilfe sägen aus zwei Holz und fünf Nägeln einen Balken. Zwei Sägen je Stufe. Mit Wind oder Wasserrad schneller. Balken brauchen Windmühle, Hammerwerk, Trebuchet und Burgmauer.',
    unlock: { all: [{ age: 5 }, { stat: 'made:nails', gte: 50 }] },
    hint: 'Für Dachstühle und Mühlen braucht es starke Balken. (Mittelalter, Nägel)',
    discoverText: 'Zwei Mann, eine Säge: Die Zimmerei schneidet Balken.',
    energy: { wind: 0.5, water: 0.5 },
    effects: [{ type: 'convert', input: { logs: 2, nails: 5 }, output: { beams: 1 }, perMin: 3 }],
    cost: { tiers: [{ planks: 40, iron: 15, saw: 4 }, { steel: 30, steeltool: 6 }] },
  },
  {
    id: 'pitchworks', category: 'joinery', name: 'Pechsiederei', icon: 'coal', hireLabel: 'Bauen', ring: 5,
    desc: 'Schwelt zwei Holz mit einer Holzkohle zu zwei Pech: Munition der Pechnase und Dichtung für Schiffe und Fässer.',
    unlock: { all: [{ age: 5 }, { stat: 'made:coal', gte: 100 }] },
    hint: 'Schwelendes Kiefernholz gibt zähes Pech. (Mittelalter, Holzkohle)',
    discoverText: 'Schwarz und klebrig: Pech für die Pechnase.',
    effects: [{ type: 'convert', input: { logs: 2, coal: 1 }, output: { pitch: 2 }, perMin: 1.5 }],
    cost: { tiers: [{ bricks: 30, pots: 10, iron: 10 }, { steel: 20, beams: 10 }] },
  },
  // ---------------------------------------------------------------- Stahl (Epoche 5–6)
  {
    // Runde 3, Phase 10: Stahlschmiede (PK) statt Stahlhütte; Kennung bleibt
    id: 'steelworks', category: 'steel', name: 'Stahlschmiede', icon: 'fire', hireLabel: 'Bauen', ring: 5,
    desc: 'Veredelt zwei Eisenbarren mit zwei Holzkohle zu einem Stahl; Schlacke bleibt zurück. Mit Hammerwerk doppelt so schnell.',
    unlock: { age: 5 },
    hint: 'Ab dem Mittelalter.',
    discoverText: 'Härter als Eisen: der erste Stahl!',
    energy: { hammer: 1 },
    effects: [{ type: 'convert', input: { iron: 2, coal: 2 }, output: { steel: 1 }, byproducts: { slag: 1 }, perMin: 4 }],
    cost: { tiers: [{ iron: 40, blocks: 40, bellows: 6 }, { steel: 60, hardcoal: 30 }] },
  },
  {
    // Teamjob „Großguss“: zwei Plätze je Stufe
    id: 'bellfoundry', category: 'steel', name: 'Glockengießerei', icon: 'bronze', hireLabel: 'Bauen', ring: 5, after: 'steelworks',
    team: true, teamPairs: 2,
    desc: 'Teamjob Großguss: Gießer und Gehilfe gießen aus vier Bronze in Formsand eine Glocke. Zwei Gussgruben je Stufe. Glocken hängen in Kathedrale, Tempel und Wachturm.',
    unlock: { all: [{ age: 5 }, { stat: 'made:sand', gte: 30 }] },
    hint: 'Für eine Glocke braucht es eine große Form aus Sand. (Mittelalter, Sandgrube)',
    discoverText: 'Die erste Glocke läutet über dem Dorf.',
    effects: [{ type: 'convert', input: { bronze: 4, sand: 2 }, output: { bell: 1 }, perMin: 0.5 }],
    cost: { tiers: [{ bricks: 40, bronze: 40, sand: 30 }, { steel: 40, castiron: 20 }] },
  },
  {
    // Runde 3, Phase 10 (PK Epoche 6): Kohlemine fördert Steinkohle (bisher „Kohlenzeche“ mit Holzkohle)
    id: 'coalpit', category: 'steel', name: 'Kohlemine', icon: 'coal', hireLabel: 'Abteufen', ring: 6,
    desc: 'Tiefe Schächte fördern Steinkohle – heißer als Holzkohle, für Glashütte und Hochofen. Mit Pumpwerk +50 %.',
    unlock: { age: 6 },
    hint: 'Ab der Renaissance.',
    discoverText: 'Schwarzes Gold im Berg: Steinkohle!',
    energy: { pump: 0.5 },
    effects: [{ type: 'produce', res: 'hardcoal', perMin: 12 }],
    cost: { tiers: [{ steel: 40, beams: 30, steeltool: 6 }, { books: 20, castiron: 30 }] },
  },
  // ---------------------------------------------------------------- Bücher & Pulver (Epoche 6)
  {
    id: 'papermill', category: 'printing', name: 'Papiermühle', icon: 'scroll', hireLabel: 'Bauen', ring: 6,
    desc: 'Stampft zwei Holz mit Wasser und Leim zu drei Papier. Mit Wasserrad doppelt so schnell, mit Wind schneller.',
    unlock: { age: 6 },
    hint: 'Ab der Renaissance.',
    discoverText: 'Holzbrei auf dem Sieb: Papier!',
    energy: { water: 1, wind: 0.5 },
    effects: [{ type: 'convert', input: { logs: 2, water: 2, glue: 1 }, output: { paper: 3 }, perMin: 3 }],
    cost: { tiers: [{ steel: 30, beams: 30, glue: 20 }, { books: 20, castiron: 20 }] },
  },
  {
    id: 'inkworks', category: 'printing', name: 'Tintenküche', icon: 'scroll', hireLabel: 'Bauen', ring: 6,
    desc: 'Kocht Asche, Leim und Farbpflanzen zu drei Tinte für die Druckerei.',
    unlock: { all: [{ age: 6 }, { stat: 'made:paper', gte: 10 }] },
    hint: 'Papier ohne Tinte bleibt leer. (Renaissance, Papiermühle)',
    discoverText: 'Schwarze Tinte für die Druckerpresse.',
    effects: [{ type: 'convert', input: { ash: 1, glue: 1, dyeplants: 1 }, output: { ink: 3 }, perMin: 1 }],
    cost: { tiers: [{ steel: 20, pots: 20, glue: 10 }, { books: 10, glass: 20 }] },
  },
  {
    // Teamjob „Druckerpresse“: Drucker und Setzer
    id: 'printer', category: 'printing', name: 'Druckerei', icon: 'book', hireLabel: 'Bauen', ring: 6, after: 'papermill',
    team: true,
    desc: 'Teamjob Druckerpresse: Drucker und Setzer binden aus fünf Papier, einem Leder und Tinte ein Buch. Ab der Renaissance kostet jede Forschung Bücher.',
    unlock: { all: [{ stat: 'made:paper', gte: 20 }, { stat: 'made:ink', gte: 6 }] },
    hint: 'Papier und Tinte – fehlt nur die Presse. (Papiermühle, Tintenküche)',
    discoverText: 'Bewegliche Lettern: Die Druckerpresse läuft!',
    energy: { water: 0.5 },
    effects: [
      { type: 'convert', input: { paper: 5, leather: 1, ink: 1 }, output: { books: 1 }, perMin: 1.5 },
      { type: 'stat', key: 'prod%:knowledge', amount: 0.05, growth: 1 },
    ],
    cost: { tiers: [{ steel: 40, beams: 30, paper: 30 }, { books: 30, castiron: 30 }] },
  },
  {
    id: 'saltpeterworks', category: 'printing', name: 'Salpetersiederei', icon: 'ore', hireLabel: 'Bauen', ring: 6,
    desc: 'Siedet aus zwei Mist und einer Pottasche einen Salpeter. So wird der Mist aus dem Gestüt zu Pulver.',
    unlock: { all: [{ age: 6 }, { stat: 'made:manure', gte: 20 }] },
    hint: 'Im Mist der Ställe wächst weißer Salpeter. (Renaissance, Gestüt)',
    discoverText: 'Weiße Kristalle aus dem Stallmist: Salpeter.',
    effects: [{ type: 'convert', input: { manure: 2, potash: 1 }, output: { saltpeter: 1 }, perMin: 2 }],
    cost: { tiers: [{ steel: 20, pots: 20, potash: 20 }, { books: 10, castiron: 20 }] },
  },
  {
    id: 'sulfurpit', category: 'printing', name: 'Schwefelgrube', icon: 'ore', hireLabel: 'Graben', ring: 6,
    desc: 'Bricht gelben Schwefel – für Schießpulver. Mit Pumpwerk +50 %.',
    unlock: { age: 6 },
    hint: 'Ab der Renaissance.',
    discoverText: 'Es riecht nach faulen Eiern: Schwefel!',
    energy: { pump: 0.5 },
    effects: [{ type: 'produce', res: 'sulfur', perMin: 3 }],
    cost: { tiers: [{ steel: 20, beams: 20, steeltool: 4 }, { books: 10, castiron: 20 }] },
  },
  {
    id: 'powdermill', category: 'printing', name: 'Pulvermühle', icon: 'fire', hireLabel: 'Bauen', ring: 6, after: 'saltpeterworks',
    desc: 'Mischt drei Salpeter, einen Schwefel und eine Holzkohle zu zwei Schießpulver – für Musketiere, Kanonen und Kanonenturm. Mit Wasserrad oder Pumpwerk +50 %.',
    unlock: { all: [{ stat: 'made:saltpeter', gte: 10 }, { stat: 'made:sulfur', gte: 5 }] },
    hint: 'Salpeter, Schwefel und Kohle … vorsichtig mischen. (Salpetersiederei, Schwefelgrube)',
    discoverText: 'Ein Funke, ein Knall: Schießpulver!',
    energy: { water: 0.5, pump: 0.5 },
    effects: [{ type: 'convert', input: { saltpeter: 3, sulfur: 1, coal: 1 }, output: { gunpowder: 2 }, perMin: 0.5 }],
    cost: { tiers: [{ steel: 30, blocks: 40, saltpeter: 10 }, { books: 20, castiron: 30 }] },
  },
  // ---------------------------------------------------------------- Waffenkammer (Epoche 5–6)
  {
    id: 'platery', category: 'armory', name: 'Plattnerei', icon: 'shield', hireLabel: 'Bauen', ring: 5,
    desc: 'Flicht aus zwei Stahl, einem Leder und einem Tuch als Polster ein Kettenhemd – für Pikeniere, Ritter und den Ersatz nach den Wellen. Mit Hammerwerk doppelt so schnell.',
    unlock: { all: [{ age: 5 }, { stat: 'made:steel', gte: 10 }] },
    hint: 'Stahlringe, eng geflochten … (Mittelalter, Stahl)',
    discoverText: 'Ring um Ring: Die Plattnerei flicht Kettenhemden.',
    energy: { hammer: 1 },
    effects: [{ type: 'convert', input: { steel: 2, leather: 1, fulledcloth: 1 }, output: { chainmail: 1 }, perMin: 1 }],
    cost: { tiers: [{ iron: 40, steel: 20, tongs: 4 }, { steel: 60, castiron: 20 }] },
  },
  {
    id: 'bowmaker', category: 'armory', name: 'Bogner', icon: 'bow', hireLabel: 'Einstellen', ring: 5,
    desc: 'Baut Langbögen aus zwei Holz, Leinen als Sehne und Leim, und Armbrüste aus Stahl, zwei Brettern und einem Seil.',
    unlock: { all: [{ age: 5 }, { stat: 'made:glue', gte: 5 }] },
    hint: 'Für einen Langbogen braucht es Leim. (Mittelalter, Leimsiederei)',
    discoverText: 'Eibe, Leim und Leinen: Der Bogner baut Langbögen.',
    effects: [
      { type: 'convert', input: { logs: 2, linen: 1, glue: 1 }, output: { longbow: 1 }, perMin: 1 },
      { type: 'convert', input: { steel: 1, planks: 2, ropes: 1 }, output: { crossbow: 1 }, perMin: 1 },
    ],
    cost: { tiers: [{ planks: 40, linen: 20, glue: 10 }, { steel: 40, beams: 20 }] },
  },
  {
    id: 'gunsmith', category: 'armory', name: 'Büchsenmacherei', icon: 'target', hireLabel: 'Bauen', ring: 6,
    desc: 'Baut Musketen aus Stahl, einem Balken als Schaft und Nägeln, gießt zwanzig Musketenkugeln aus einem Blei, schmiedet Hellebarden und treibt Kürasse.',
    unlock: { all: [{ age: 6 }, { stat: 'made:gunpowder', gte: 5 }] },
    hint: 'Pulver ist da – fehlen nur die Läufe. (Renaissance, Pulvermühle)',
    discoverText: 'Lauf, Schloss und Schaft: die erste Muskete.',
    energy: { hammer: 1 },
    effects: [
      { type: 'convert', input: { steel: 1, beams: 1, nails: 2 }, output: { musket: 1 }, perMin: 1 },
      { type: 'convert', input: { lead: 1 }, output: { musketballs: 20 }, perMin: 1 },
      { type: 'convert', input: { steel: 1, logs: 1 }, output: { halberd: 1 }, perMin: 1 },
      { type: 'convert', input: { steel: 2, leather: 1 }, output: { cuirass: 1 }, perMin: 1 },
    ],
    cost: { tiers: [{ steel: 40, beams: 20, tongs: 6 }, { books: 20, castiron: 30 }] },
  },
  {
    // Teamjob: Kanonengießer + Gehilfe
    id: 'cannonfoundry', category: 'armory', name: 'Kanonengießerei', icon: 'bolt', hireLabel: 'Bauen', ring: 6, after: 'gunsmith',
    team: true,
    desc: 'Teamjob: Kanonengießer und Gehilfe gießen aus sechs Gusseisen und zwei Balken eine Kanone, aus zwei Gusseisen acht Kanonenkugeln.',
    unlock: { all: [{ age: 6 }, { stat: 'made:castiron', gte: 10 }] },
    hint: 'Gusseisen lässt sich zu großen Rohren gießen. (Renaissance, Hochofen)',
    discoverText: 'Die erste Kanone ist gegossen.',
    effects: [
      { type: 'convert', input: { castiron: 6, beams: 2 }, output: { cannons: 1 }, perMin: 0.5 },
      { type: 'convert', input: { castiron: 2 }, output: { cannonballs: 8 }, perMin: 0.5 },
    ],
    cost: { tiers: [{ steel: 40, bricks: 60, castiron: 20 }, { books: 30, castiron: 60 }] },
  },
  // ---------------------------------------------------------------- Energie: Wind, Hammer, Pumpe
  {
    // Runde 3, Phase 10: Die Windmühle (bisher Dorfgebäude „+10 % Nahrung“) ist jetzt Energiequelle (PK 0.2a)
    id: 'b_windmill', category: 'windpower', name: 'Windmühle', icon: 'sun', hireLabel: 'Bauen', ring: 5,
    desc: 'Ihre Flügel treiben Mühle, Sägewerk, Walkmühle, Zimmerei oder Papiermühle an: zwei Windantriebe, ab Level 3 drei, auf Level 5 vier. Der Wind schwankt zwischen 50 und 150 %. Jedes Level: +5 % Windkraft.',
    unlock: { flag: 'research:windmills' },
    tease: { age: 5 },
    hint: 'Auf dem Hügel weht immer Wind. Erforsche „Windmühlen“ (Wissen › Handwerk).',
    discoverText: 'Die Flügel drehen sich: Windkraft!',
    maxTier: 1,
    effects: [
      { type: 'stat', key: 'energy:wind', amount: 2, growth: 0.25 },
      { type: 'stat', key: 'energy%:wind', amount: 0.05, growth: 1 },
    ],
    cost: { tiers: [{ beams: 20, fulledcloth: 10, blocks: 30 }] },
  },
  {
    id: 'hammerworks', category: 'hammerpower', name: 'Hammerwerk', icon: 'anvil', hireLabel: 'Bauen', ring: 5,
    desc: 'Ein Wasserrad hebt schwere Hämmer: zwei Hämmer, ab Level 3 drei, auf Level 5 vier. Jeder Hammer macht eine Schmiede doppelt so schnell (Stahlschmiede, Grobschmiede, Waffenschmied, Zeugschmiede, Plattnerei, Walkmühle).',
    unlock: { all: [{ flag: 'research:hammermill' }, { node: 'waterwheel1' }] },
    tease: { age: 5 },
    hint: 'Das Wasserrad könnte auch einen Hammer heben. Erforsche „Hammerwerk“ (Wissen › Handwerk), Wasserrad.',
    discoverText: 'Bumm, bumm, bumm: Das Hammerwerk schlägt.',
    maxTier: 1,
    effects: [
      { type: 'stat', key: 'energy:hammer', amount: 2, growth: 0.25 },
      { type: 'stat', key: 'energy%:hammer', amount: 0.05, growth: 1 },
    ],
    cost: { tiers: [{ beams: 20, steel: 20, iron: 30 }] },
  },
  {
    id: 'pumpworks', category: 'pumppower', name: 'Pumpwerk', icon: 'wave', hireLabel: 'Bauen', ring: 6,
    desc: 'Gusseiserne Rohre und ein Rad pumpen die Gruben leer: zwei Pumpen, ab Level 3 drei, auf Level 5 vier. Jede Pumpe macht ein Bergwerk um die Hälfte schneller (Kohle-, Eisen-, Blei- und Goldmine, Schwefelgrube, Pulvermühle).',
    unlock: { flag: 'research:pumps' },
    tease: { age: 6 },
    hint: 'Die tiefen Gruben laufen voll Wasser. Erforsche „Pumpwerke“ (Wissen › Handwerk).',
    discoverText: 'Das Pumpwerk saugt die Gruben trocken.',
    maxTier: 1,
    effects: [
      { type: 'stat', key: 'energy:pump', amount: 2, growth: 0.25 },
      { type: 'stat', key: 'energy%:pump', amount: 0.05, growth: 1 },
    ],
    cost: { tiers: [{ beams: 30, castiron: 30, leadpipe: 20 }] },
  },
];
