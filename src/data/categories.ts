import type { CategoryDef } from '../engine/types';

export const categories: CategoryDef[] = [
  // Rohstoffe (Reihenfolge = Platz im Kreis)
  { id: 'wood', realm: 'resources', name: 'Holz', desc: 'Vom Setzling bis zur Platte', icon: 'tree', ring: 1, layout: 'chain' },
  {
    id: 'food', realm: 'resources', name: 'Nahrung', desc: 'Sammeln, jagen, fischen, anbauen', icon: 'food', ring: 1, layout: 'chain',
    // Runde 3, Phase 2: von Anfang an offen – der Sammler ist der gratis Startberuf
    unlock: true,
  },
  {
    id: 'stone', realm: 'resources', name: 'Stein', desc: 'Lose Steine, Fels und Quader', icon: 'stone', ring: 1, layout: 'chain',
    unlock: { stat: 'made:logs', gte: 20 },
    hint: 'Holz brennt. Etwas Festeres wäre gut.',
    discoverText: 'Am Fluss liegen Lesesteine – für Feuerstellen, Hämmer und eine Palisade.',
  },
  {
    id: 'reed', realm: 'resources', name: 'Schilf', desc: 'Schilf am Ufer, Fasern, Seile', icon: 'wheat', ring: 1, layout: 'chain',
    // Runde 3, Phase 2: Schilf ist die zweite Faserquelle fürs Seil – es kommt mit dem Lagerfeuer
    unlock: { node: 'campfire' },
    hint: 'Steine und Hölzer halten besser, wenn man sie bindet.',
    discoverText: 'Am Ufer wächst Schilf: Zwei Bündel und eine Faser ergeben am Lagerfeuer ein Seil.',
  },
  { id: 'bronze', realm: 'resources', name: 'Bronze', desc: 'Kupfer und Zinn werden Bronze', icon: 'bronze', ring: 3, layout: 'chain' },
  {
    id: 'herding', realm: 'resources', name: 'Weide', desc: 'Schafe, Hühner, Schweine und Kühe', icon: 'sheep', ring: 3, layout: 'chain',
    discoverText: 'Mit festen Zäunen lassen sich Tiere halten: Die Weide öffnet sich.',
  },
  {
    // Runde 3, Phase 2: Das Lagerfeuer kommt mit dem ersten Feuerstein (Seile, Braten, Wissen)
    id: 'lore', realm: 'resources', name: 'Lagerfeuer', desc: 'Seile, Braten, Wissen – später Schrift und Bibliotheken', icon: 'campfire', ring: 1, layout: 'chain',
    unlock: { stat: 'made:flint', gte: 1 },
    hint: 'Mit einem Feuerstein ließe sich Feuer schlagen.',
    discoverText: 'Ein Feuerstein! Damit lassen sich Funken schlagen – ein Lagerfeuer.',
  },
  { id: 'iron', realm: 'resources', name: 'Eisen', desc: 'Erz und heiße Öfen', icon: 'iron', ring: 4, layout: 'chain' },
  { id: 'gold', realm: 'resources', name: 'Gold', desc: 'Waschen, graben, prägen', icon: 'gold', ring: 4, layout: 'chain' },
  // Held
  { id: 'hero_class', realm: 'hero', name: 'Klasse', desc: 'Nahkampf oder Fernkampf', icon: 'hero', ring: 1, layout: 'list' },
  {
    id: 'hero_attack', realm: 'hero', name: 'Angriff', desc: 'Schaden, Tempo, Reichweite', icon: 'sword', ring: 1, layout: 'list',
    unlock: { flag: 'choice:heroClass' }, hint: 'Erst die Klasse wählen.',
  },
  {
    id: 'hero_defense', realm: 'hero', name: 'Verteidigung', desc: 'Leben, Rüstung, Heilung', icon: 'shield', ring: 1, layout: 'list',
    unlock: { node: 'h_power' }, hint: 'Wer angreift, muss auch einstecken können.',
  },
  {
    id: 'hero_gear', realm: 'hero', name: 'Ausrüstung', desc: 'Waffe, Rüstung, Schmuck', icon: 'anvil', ring: 1, layout: 'list',
    unlock: { flag: 'choice:heroClass' }, hint: 'Ein Held braucht eine Waffe.',
  },
  {
    id: 'hero_skills', realm: 'hero', name: 'Fähigkeiten', desc: 'Aktiv, mit Abklingzeit', icon: 'bolt', ring: 1, layout: 'list',
    unlock: { all: [{ flag: 'choice:heroClass' }, { flag: 'waveSeen' }] }, hint: 'Im ersten Kampf zeigt sich, was der Held kann.',
  },
  {
    id: 'hero_lead', realm: 'hero', name: 'Führung', desc: 'Boni für das ganze Dorf', icon: 'crown', ring: 2, layout: 'list',
    unlock: { flag: 'choice:heroClass' }, hint: 'Ein Held führt das Dorf. (Jungsteinzeit)',
  },
  // Epoche 4–9
  { id: 'marble', realm: 'resources', name: 'Marmor', desc: 'Bruch, Schleiferei', icon: 'stone', ring: 4, layout: 'chain' },
  // Runde 3, Phase 10 (PK Epoche 5–6): Pferde, Tuch, Baustoffe und Zimmerei als eigene Ketten; Stahl mit Glocken und
  // Steinkohle, Bücher & Pulver mit Tinte und Schwefel
  { id: 'horses', realm: 'resources', name: 'Gestüt', desc: 'Hafer, Pferde, Schafe', icon: 'horse', ring: 5, layout: 'chain' },
  { id: 'textile', realm: 'resources', name: 'Tuch', desc: 'Walken, Färben', icon: 'cloth', ring: 5, layout: 'chain' },
  { id: 'buildmat', realm: 'resources', name: 'Baustoffe', desc: 'Sand, Kalk, Mörtel, später Glas', icon: 'wall', ring: 5, layout: 'chain' },
  { id: 'joinery', realm: 'resources', name: 'Zimmerei', desc: 'Leim, Balken, Pech', icon: 'plank', ring: 5, layout: 'chain' },
  { id: 'steel', realm: 'resources', name: 'Stahl', desc: 'Stahlschmiede, Glocken, Steinkohle', icon: 'iron', ring: 5, layout: 'chain' },
  { id: 'printing', realm: 'resources', name: 'Bücher & Pulver', desc: 'Papier, Tinte, Druck, Salpeter, Schwefel', icon: 'book', ring: 6, layout: 'chain' },
  { id: 'industry', realm: 'resources', name: 'Industrie', desc: 'Dampf, Fabrik, Förderband', icon: 'gear', ring: 7, layout: 'chain' },
  { id: 'oil', realm: 'resources', name: 'Öl & Strom', desc: 'Bohrturm, Raffinerie, Kraftwerk', icon: 'bolt', ring: 8, layout: 'chain' },
  { id: 'future', realm: 'resources', name: 'Zukunft', desc: 'Silizium, Chips, Fusion', icon: 'sun', ring: 9, layout: 'chain' },
  // Wissen (Forschung)
  {
    id: 'r_stone', realm: 'knowledge', name: 'Urwissen', desc: 'Knoten, Schliff, Fallen, Erz', icon: 'campfire', ring: 1, layout: 'list',
    discoverText: 'Am Lagerfeuer entsteht das erste Wissen. Im Urwissen wird daraus Forschung.',
  },
  // Runde 3, Phase 2.9: ein Punkt je Material schaltet das Lager im Dorf-Ast Lagerung frei
  { id: 'r_storage', realm: 'knowledge', name: 'Lagerung', desc: 'Ein Lager je Material', icon: 'warehouse', ring: 1, layout: 'list' },
  { id: 'r_craft', realm: 'knowledge', name: 'Handwerk', desc: 'Werkzeuge und Verfahren', icon: 'hammer', ring: 2, layout: 'list' },
  { id: 'r_society', realm: 'knowledge', name: 'Gesellschaft', desc: 'Schrift, Kalender, Glaube', icon: 'scroll', ring: 2, layout: 'list' },
  { id: 'r_war', realm: 'knowledge', name: 'Kriegskunst', desc: 'Türme, Mauern, Taktik', icon: 'sword', ring: 3, layout: 'list' },
  { id: 'r_science', realm: 'knowledge', name: 'Wissenschaft', desc: 'Mathematik bis Computer', icon: 'target', ring: 4, layout: 'list' },
  // Glaube & Kultur
  { id: 'f_faith', realm: 'faith', name: 'Glaube', desc: 'Schrein, Tempel, Priester', icon: 'temple', ring: 4, layout: 'list' },
  { id: 'f_culture', realm: 'faith', name: 'Kultur', desc: 'Theater, Kunst, Feste', icon: 'star', ring: 4, layout: 'list' },
  { id: 'f_wonders', realm: 'faith', name: 'Wunder', desc: 'Eines je Zeitalter', icon: 'wonder', ring: 4, layout: 'list' },
  // Vermächtnis (Prestige)
  { id: 'lg_growth', realm: 'legacy', name: 'Wachstum', desc: 'Schneller starten', icon: 'sapling', ring: 1, layout: 'list' },
  { id: 'lg_heritage', realm: 'legacy', name: 'Erbe', desc: 'Kampf, Wissen, Zeitalter', icon: 'crown', ring: 1, layout: 'list' },
  { id: 'lg_peoples', realm: 'legacy', name: 'Völker', desc: 'Ein Volk je Durchgang', icon: 'village', ring: 1, layout: 'list' },
  // Verteidigung
  // Runde 3, Phase 8: drei Ringe der Festung als Tabs (Mauer + Turmplätze je Reihe), Turmtypen, Befestigung
  { id: 'def_kern', realm: 'defense', name: 'Kern', desc: 'Innere Mauer, Türme 1–8', icon: 'wall', ring: 1, layout: 'list', fortRow: 'kern' },
  {
    id: 'def_stadt', realm: 'defense', name: 'Stadt', desc: 'Mittlere Mauer, 12 Türme', icon: 'wall', ring: 3, layout: 'list', fortRow: 'stadt',
    unlock: { node: 'tp_kern_7' }, hint: 'Wenn der Kern fast voller Türme steht, wächst die Festung nach außen.',
  },
  {
    id: 'def_ring', realm: 'defense', name: 'Ring', desc: 'Äußere Mauer, 16 Türme', icon: 'wall', ring: 6, layout: 'list', fortRow: 'ring',
    unlock: { node: 'tp_stadt_11' }, hint: 'Wenn die Stadt fast voller Türme steht, wächst die Festung bis an den Ring.',
  },
  { id: 'def_towers', realm: 'defense', name: 'Turmtypen', desc: 'Was auf den Turmplätzen stehen kann', icon: 'tower', ring: 1, layout: 'list' },
  { id: 'def_walls', realm: 'defense', name: 'Befestigung', desc: 'Ausbesserung, Zinnen, Wachglocke', icon: 'hammer', ring: 1, layout: 'list', unlock: { node: 'd_wall' }, hint: 'Erst eine Mauer errichten.' },
  {
    id: 'def_scout', realm: 'defense', name: 'Aufklärung', desc: 'Wissen über die Gegner', icon: 'target', ring: 1, layout: 'list',
    unlock: { flag: 'waveSeen' }, hint: 'Wer den Feind kennt, kann sich vorbereiten.',
    discoverText: 'Niemand weiß, wie stark die Plünderer sind. Ein Spähtrupp könnte es herausfinden.',
  },
  { id: 'def_traps', realm: 'defense', name: 'Fallen', desc: 'Verlangsamen und verletzen', icon: 'trap', ring: 1, layout: 'list', unlock: { node: 'd_wall' }, hint: 'Erst eine Mauer, dann Fallen davor.' },
  // Gebäude
  { id: 'b_village', realm: 'buildings', name: 'Dorfgebäude', desc: 'Rathaus, Lager, Windmühle', icon: 'village', ring: 1, layout: 'list' },
  // Runde 3: Kaserne und Schießhaus schon spät in der Urzeit (AS B.3: Krieger, Steinschleuderer)
  { id: 'b_military', realm: 'buildings', name: 'Militärgebäude', desc: 'Kaserne, Schießhaus, Stall, Schmiede', icon: 'military', ring: 1, layout: 'list', combat: true, unlock: { node: 'd_wall', level: 2 }, hint: 'Erst die Palisade auf Level 2.' },
  // Militär
  { id: 'm_guard', realm: 'military', name: 'Miliz', desc: 'Bewohner verteidigen ihr Dorf', icon: 'shield', ring: 1, layout: 'list', unlock: { node: 'b_barracks' } },
  { id: 'm_infantry', realm: 'military', name: 'Fußtruppen', desc: 'Aus der Kaserne', icon: 'sword', ring: 1, layout: 'list', unlock: { node: 'b_barracks' } },
  { id: 'm_ranged', realm: 'military', name: 'Fernkämpfer', desc: 'Aus dem Schießhaus', icon: 'bow', ring: 1, layout: 'list', unlock: { node: 'b_range' }, hint: 'Braucht ein Schießhaus.' },
  { id: 'm_cavalry', realm: 'military', name: 'Reiterei', desc: 'Aus dem Stall', icon: 'horse', ring: 3, layout: 'list', unlock: { node: 'b_stable' }, hint: 'Braucht einen Stall.' },
  { id: 'm_siege', realm: 'military', name: 'Kriegsgerät', desc: 'Aus der Werkstatt', icon: 'gear', ring: 6, layout: 'list', unlock: { all: [{ node: 'b_workshop' }, { age: 6 }] }, hint: 'Werkstatt und Renaissance.' },
  // Wirtschaft (Runde 3, Phase 2.9: Herstellung von Gegenständen wandert aus den Rohstoffen hierher – Kennungen bleiben)
  { id: 'logistics', realm: 'economy', name: 'Logistik', desc: 'Globale Boni für alle Ketten', icon: 'economy', ring: 1, layout: 'list' },
  {
    id: 'armory', realm: 'economy', name: 'Waffenkammer', desc: 'Pfeile, Bögen, Rüstungen, Schwerter', icon: 'bow', ring: 1, layout: 'chain',
    unlock: { node: 'tp_kern_1' },
    hint: 'Die Schützen auf dem Turm brauchen Pfeile.',
    discoverText: 'Der Holzturm steht – seine Schützen brauchen Pfeile. Die Waffenkammer öffnet sich.',
  },
  {
    // Phase 4c: einzelne Werkzeuge statt des Sammel-Guts „Werkzeuge“
    id: 'tools', realm: 'economy', name: 'Werkzeuge', desc: 'Werkplatz, Gießerei, Zeugschmiede', icon: 'hammer', ring: 1, layout: 'chain',
    // Runde 3, Phase 2: mit der Forschung „Werkzeugbau“ (Werkplatz)
    unlock: { flag: 'research:toolmaking' },
    hint: 'Mit Seilen lässt sich ein Stein an einen Stiel binden. Erforsche „Werkzeugbau“.',
    discoverText: 'Stein, Stiel und Seil: Der Werkplatz öffnet sich – Werkzeuge und Speer!',
  },
  {
    // Runde 3, Phase 4: Gefäße (Herstellung → Wirtschaft, Plan 2.8); später Glas
    id: 'vessels', realm: 'economy', name: 'Töpferei', desc: 'Tongefäße, später Glas', icon: 'food', ring: 2, layout: 'chain',
    unlock: { all: [{ flag: 'research:pottery' }, { stat: 'made:clay', gte: 10 }] },
    hint: 'Aus Lehm ließen sich Gefäße formen. Erforsche „Töpfern“ (Wissen › Handwerk).',
    discoverText: 'Lehm, Scheibe und Glut: Die Töpferei öffnet sich.',
  },
  {
    // Runde 3, Phase 5 (SPIELDESIGN 5, 6.6): Energie – Ochsen verteilen; später Wasserrad, Wind, Dampf, Strom
    id: 'energy', realm: 'economy', name: 'Energie', desc: 'Ochsen verteilen, später Wasser, Wind und Dampf', icon: 'bolt', ring: 3, layout: 'list', energy: 'ox',
    unlock: { flag: 'research:yoke' },
    tease: { age: 3 },
    hint: 'Ein Ochse zieht mehr als zehn Leute. Erforsche „Joch und Pflug“ (Wissen › Handwerk).',
    discoverText: 'Joch und Pflug: Ochsen können jetzt Felder pflügen und Göpel drehen. Die Energie öffnet sich.',
  },
  {
    // Runde 3, Phase 6 (SPIELDESIGN 6.8): Träger, Karren, Straßen – Gebäude ab der Eisenzeit liefern ohne Träger 70 %
    id: 'transport', realm: 'economy', name: 'Fuhrwesen', desc: 'Träger, Karren und Straßen', icon: 'resources', ring: 4, layout: 'list', transport: true,
    unlock: { flag: 'research:logistics1' },
    tease: { age: 4 },
    hint: 'Die Wege werden länger, die Lasten schwerer. Erforsche „Logistik“ (Wissen › Gesellschaft).',
    discoverText: 'Ohne Träger kommt die Ware der neuen Werkstätten nur zu 70 % im Lager an. Das Fuhrwesen öffnet sich.',
  },
  {
    // Runde 3, Phase 6 (PK 0.2a): Wasserräder auf den vier Fluss-Plätzen, je Rad zwei Antriebe
    id: 'waterpower', realm: 'economy', name: 'Wasserkraft', desc: 'Wasserräder am Fluss verteilen', icon: 'wave', ring: 4, layout: 'list', energy: 'water',
    unlock: { flag: 'research:waterwheel' },
    tease: { age: 4 },
    hint: 'Der Fluss hat Kraft. Erforsche „Wasserrad“ (Wissen › Handwerk).',
    discoverText: 'Ein Rad im Fluss dreht Mühlstein, Blasebalg oder Säge. Die Wasserkraft öffnet sich.',
  },
  {
    // Runde 3, Phase 10 (PK 0.2a, Epoche 5): Windkraft – schwankt mit dem Wind zwischen 50 und 150 %
    id: 'windpower', realm: 'economy', name: 'Windkraft', desc: 'Windmühlen verteilen – der Wind schwankt', icon: 'sun', ring: 5, layout: 'list', energy: 'wind',
    unlock: { flag: 'research:windmills' },
    tease: { age: 5 },
    hint: 'Auf dem Hügel weht immer Wind. Erforsche „Windmühlen“ (Wissen › Handwerk).',
    discoverText: 'Flügel im Wind: Die Windkraft öffnet sich. Mal treibt sie stark, mal schwach.',
  },
  {
    // Runde 3, Phase 10 (PK Epoche 5): Hammerwerk am Wasserrad – +100 % für ein Schmiede-Gebäude
    id: 'hammerpower', realm: 'economy', name: 'Hammerwerk', desc: 'Schwere Hämmer an Schmieden verteilen', icon: 'anvil', ring: 5, layout: 'list', energy: 'hammer',
    unlock: { flag: 'research:hammermill' },
    tease: { age: 5 },
    hint: 'Das Wasserrad könnte auch einen Hammer heben. Erforsche „Hammerwerk“ (Wissen › Handwerk).',
    discoverText: 'Das Wasserrad hebt einen schweren Hammer: Schmieden arbeiten doppelt so schnell.',
  },
  {
    // Runde 3, Phase 10 (PK Epoche 6): Pumpwerke halten die Gruben trocken – +50 % für Bergwerke
    id: 'pumppower', realm: 'economy', name: 'Pumpwerke', desc: 'Pumpen an Bergwerke verteilen', icon: 'wave', ring: 6, layout: 'list', energy: 'pump',
    unlock: { flag: 'research:pumps' },
    tease: { age: 6 },
    hint: 'Die tiefen Gruben laufen voll Wasser. Erforsche „Pumpwerke“ (Wissen › Handwerk).',
    discoverText: 'Gusseiserne Rohre und ein Rad: Die Gruben bleiben trocken. Die Pumpwerke öffnen sich.',
  },
  // Lagerung (Runde 3, Phase 2.9, UMBAU-PLAN 2.8): eigener Hauptast im Dorf; jedes Lager schaltet ein Punkt im
  // Forschungszweig Wissen › Lagerung frei
  { id: 'st_raw', realm: 'storage', name: 'Rohstofflager', desc: 'Holz, Stein, Schilf, Marmor, Lagerhaus', icon: 'warehouse', ring: 1, layout: 'list' },
  { id: 'st_food', realm: 'storage', name: 'Vorräte', desc: 'Vorratsgrube, Speicher, Scheune', icon: 'food', ring: 1, layout: 'list' },
  { id: 'st_goods', realm: 'storage', name: 'Werkstattlager', desc: 'Werkzeugkammer, Zeughaus, Metall, Gold, Stahl', icon: 'anvil', ring: 1, layout: 'list' },
  { id: 'st_late', realm: 'storage', name: 'Großlager', desc: 'Magazin, Fabriklager, Tanks, Reinraum', icon: 'gear', ring: 6, layout: 'list' },
];
