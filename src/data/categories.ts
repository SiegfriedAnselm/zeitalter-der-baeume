import type { CategoryDef } from '../engine/types';

export const categories: CategoryDef[] = [
  // Rohstoffe (Reihenfolge = Platz im Kreis)
  { id: 'wood', realm: 'resources', name: 'Holz', desc: 'Vom Setzling bis zur Platte', icon: 'tree', ring: 1, layout: 'chain' },
  {
    id: 'food', realm: 'resources', name: 'Nahrung', desc: 'Sammeln, jagen, fischen, anbauen', icon: 'food', ring: 1, layout: 'chain',
    // Phase 4: schon mit dem Sägewerk – Bewohner kosten Nahrung, das Dorf soll früh wachsen können
    unlock: { any: [{ node: 'woodstore' }, { node: 'sawmill' }, { stat: 'made:planks', gte: 10 }] },
    hint: 'Wer schwer arbeitet, bekommt Hunger.',
    discoverText: 'Die Arbeiter murren: Wer den ganzen Tag sägt, braucht etwas zu essen. Nahrung wird wichtig.',
  },
  {
    id: 'stone', realm: 'resources', name: 'Stein', desc: 'Lose Steine, Fels und Quader', icon: 'stone', ring: 1, layout: 'chain',
    unlock: { stat: 'made:food', gte: 25 },
    hint: 'Holz brennt. Etwas Festeres wäre gut.',
    discoverText: 'Satte Arbeiter haben Ideen: Mit Steinen ließe sich fester bauen.',
  },
  {
    id: 'reed', realm: 'resources', name: 'Schilf', desc: 'Schilf am Ufer, Seile aus der Seilerei', icon: 'wheat', ring: 1, layout: 'chain',
    // Runde 3: Das Sägewerk ist in die Jungsteinzeit gezogen – Schilf kommt mit dem Steinsammler
    unlock: { node: 'stonecollector' },
    hint: 'Steine und Hölzer halten besser, wenn man sie bindet.',
    discoverText: 'Am Ufer wächst Schilf. Daraus lassen sich Seile drehen – für Werkzeuge und Palisaden.',
  },
  {
    id: 'armory', realm: 'resources', name: 'Waffenkammer', desc: 'Pfeile, Bögen, Rüstungen, Schwerter', icon: 'bow', ring: 1, layout: 'chain',
    unlock: { node: 'tw_wood' },
    hint: 'Die Schützen auf dem Turm brauchen Pfeile.',
    discoverText: 'Der Holzturm steht – seine Schützen brauchen Pfeile. Die Waffenkammer öffnet sich.',
  },
  {
    // Phase 4c: einzelne Werkzeuge statt des Sammel-Guts „Werkzeuge“
    id: 'tools', realm: 'resources', name: 'Werkzeuge', desc: 'Hammer, Axt, Meißel, Säge', icon: 'hammer', ring: 1, layout: 'chain',
    unlock: { node: 'ropery' },
    hint: 'Mit Seilen lässt sich ein Stein an einen Stiel binden.',
    discoverText: 'Stein, Stiel und Seil: Der erste Steinhammer! An der Werkbank entstehen Werkzeuge.',
  },
  { id: 'bronze', realm: 'resources', name: 'Bronze', desc: 'Kupfer und Zinn werden Bronze', icon: 'bronze', ring: 3, layout: 'chain' },
  {
    id: 'herding', realm: 'resources', name: 'Weide', desc: 'Schafe, Hühner, Schweine und Kühe', icon: 'sheep', ring: 3, layout: 'chain',
    discoverText: 'Mit festen Zäunen lassen sich Tiere halten: Die Weide öffnet sich.',
  },
  {
    // Das Lagerfeuer gehört in die Urzeit (Runde 3): es kommt mit der Werkbank – Wissen für das Urwissen
    id: 'lore', realm: 'resources', name: 'Gelehrsamkeit', desc: 'Lagerfeuer, Schrift, Bibliotheken', icon: 'book', ring: 1, layout: 'chain',
    unlock: { node: 'workbench' },
    hint: 'Wer Werkzeuge bauen kann, erzählt sich abends am Feuer davon.',
    discoverText: 'Am Feuer erzählen sich die Werkzeugmacher, was sie gelernt haben. Wissen entsteht!',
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
  { id: 'steel', realm: 'resources', name: 'Stahl', desc: 'Hütte, Zeche', icon: 'iron', ring: 5, layout: 'chain' },
  { id: 'printing', realm: 'resources', name: 'Bücher & Pulver', desc: 'Papier, Druck, Salpeter', icon: 'book', ring: 6, layout: 'chain' },
  { id: 'industry', realm: 'resources', name: 'Industrie', desc: 'Dampf, Fabrik, Förderband', icon: 'gear', ring: 7, layout: 'chain' },
  { id: 'oil', realm: 'resources', name: 'Öl & Strom', desc: 'Bohrturm, Raffinerie, Kraftwerk', icon: 'bolt', ring: 8, layout: 'chain' },
  { id: 'future', realm: 'resources', name: 'Zukunft', desc: 'Silizium, Chips, Fusion', icon: 'sun', ring: 9, layout: 'chain' },
  // Wissen (Forschung)
  {
    id: 'r_stone', realm: 'knowledge', name: 'Urwissen', desc: 'Knoten, Schliff, Fallen, Erz', icon: 'campfire', ring: 1, layout: 'list',
    discoverText: 'Am Lagerfeuer entsteht das erste Wissen. Im Urwissen wird daraus Forschung.',
  },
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
  { id: 'def_walls', realm: 'defense', name: 'Mauern', desc: 'Mauer, Reparatur, Wache', icon: 'wall', ring: 1, layout: 'list' },
  { id: 'def_towers', realm: 'defense', name: 'Türme', desc: 'Ein neuer Turmtyp je Zeitalter', icon: 'tower', ring: 1, layout: 'list' },
  {
    id: 'def_scout', realm: 'defense', name: 'Aufklärung', desc: 'Wissen über die Gegner', icon: 'target', ring: 1, layout: 'list',
    unlock: { flag: 'waveSeen' }, hint: 'Wer den Feind kennt, kann sich vorbereiten.',
    discoverText: 'Niemand weiß, wie stark die Plünderer sind. Ein Spähtrupp könnte es herausfinden.',
  },
  { id: 'def_traps', realm: 'defense', name: 'Fallen', desc: 'Verlangsamen und verletzen', icon: 'trap', ring: 1, layout: 'list', unlock: { node: 'd_wall' }, hint: 'Erst eine Mauer, dann Fallen davor.' },
  // Gebäude
  { id: 'b_village', realm: 'buildings', name: 'Dorfgebäude', desc: 'Langhaus, Lager, Windmühle', icon: 'village', ring: 1, layout: 'list' },
  // Runde 3: Kaserne und Schießhaus schon spät in der Urzeit (AS B.3: Krieger, Steinschleuderer)
  { id: 'b_military', realm: 'buildings', name: 'Militärgebäude', desc: 'Kaserne, Schießhaus, Stall, Schmiede', icon: 'military', ring: 1, layout: 'list', unlock: { node: 'd_wall', level: 2 }, hint: 'Erst die Palisade auf Level 2.' },
  // Militär
  { id: 'm_guard', realm: 'military', name: 'Miliz', desc: 'Bewohner verteidigen ihr Dorf', icon: 'shield', ring: 1, layout: 'list', unlock: { node: 'b_barracks' } },
  { id: 'm_infantry', realm: 'military', name: 'Fußtruppen', desc: 'Aus der Kaserne', icon: 'sword', ring: 1, layout: 'list', unlock: { node: 'b_barracks' } },
  { id: 'm_ranged', realm: 'military', name: 'Fernkämpfer', desc: 'Aus dem Schießhaus', icon: 'bow', ring: 1, layout: 'list', unlock: { node: 'b_range' }, hint: 'Braucht ein Schießhaus.' },
  { id: 'm_cavalry', realm: 'military', name: 'Reiterei', desc: 'Aus dem Stall', icon: 'horse', ring: 3, layout: 'list', unlock: { node: 'b_stable' }, hint: 'Braucht einen Stall.' },
  { id: 'm_siege', realm: 'military', name: 'Kriegsgerät', desc: 'Aus der Werkstatt', icon: 'gear', ring: 6, layout: 'list', unlock: { all: [{ node: 'b_workshop' }, { age: 6 }] }, hint: 'Werkstatt und Renaissance.' },
  // Wirtschaft
  { id: 'logistics', realm: 'economy', name: 'Logistik', desc: 'Globale Boni für alle Ketten', icon: 'economy', ring: 1, layout: 'list' },
];
