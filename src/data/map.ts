// 3D-Karte: fester Bebauungsplan für alle 10 Epochen (Runde 3, Phase 1.5).
// Drei räumliche Ringe: Kern (Hauptgebäude, Wohnen, Wissen, Glaube, Militär), Stadt (Verarbeitung, Lager), Ring (Abbauzonen, ab Epoche 7 Industrie).
// Acht Sektoren zu 45°, getrennt durch Straßenachsen; jede Kette hat ihren Sektor: Zone im Ring, Verarbeitung im selben Winkel in der Stadt.
// Winkel in Grad, 0 = Norden, im Uhrzeigersinn. Radius und Größe (Fußabdruck-Radius) in Metern. Die Wellen kommen von Süden (180°).
// Regel für alle späteren Phasen: Neue Gebäude kommen nur auf diese Plätze. Fehlt einer, wird ein Reserveplatz des Sektors genutzt
// und in docs/KARTE.md eingetragen. Plätze werden nie umbenannt (die IDs sind stabil).
// Phase 6.5.5 (Spieler, 17.12.): Größe nach echter Gebäudegröße (Brunnen klein, Dom groß), Lage einmalig neu berechnet mit
// scripts/karte-plaetze.ts (Ringe, Sektoren und Reihenfolge blieben); seitdem werden Plätze nur noch einzeln gesetzt.

export type MapRingId = 'kern' | 'stadt' | 'ring';
export type MapSectorId = 'kern' | 'stein' | 'erz' | 'eisen' | 'waffen' | 'nahrung' | 'vieh' | 'textil' | 'holz';

/** Modelle, die die Karte aus Grundformen baut (src/map3d/models.ts). Plätze ohne Modell zeigen bis zu ihrer Phase einen Platzhalter. */
export type MapModel =
  | 'hall' | 'house' | 'campfire' | 'barracks' | 'range' | 'stable' | 'smithy' | 'hospital'
  | 'sawmill' | 'store' | 'workshop' | 'mason' | 'granary' | 'weaver' | 'smelter' | 'windmill'
  | 'library' | 'temple' | 'mint'
  | 'bushes' | 'hunt' | 'field' | 'pasture' | 'quarry' | 'mine' | 'goldpan' | 'reeds'
  // Urzeit und Jungsteinzeit (Phase 1.5)
  | 'lumbercamp' | 'forester' | 'workbench' | 'stonepile' | 'armorer' | 'dock'
  | 'well' | 'claypit' | 'charcoal' | 'tannery' | 'pottery' | 'brickkiln' | 'oven' | 'pen' | 'ancestorfire'
  | 'waterwheel';

export interface MapSlotDef {
  /** Feste Platz-ID (bleibt für immer gleich; das Präfix k_/s_/r_ ist historisch und nennt nicht immer den Ring). */
  id: string;
  ring: MapRingId;
  sector: MapSectorId;
  angle: number;
  radius: number;
  /** Fußabdruck (Radius in Metern): Das Modell wird auf diese Größe eingepasst, Plätze überlappen sich nie. */
  size: number;
  /** Name des Gebäudes wie in docs/REZEPTE.md. */
  name: string;
  /** Vorhandener Knoten im Skillbaum, der den Platz bebaut. */
  node?: string;
  /** Geplante Knoten-ID, solange es den Knoten noch nicht gibt (die einführende Phase setzt dann `node`). */
  planned?: string;
  /** Freier Reserveplatz des Sektors. */
  reserve?: boolean;
  /** Epoche (1–10) des Knotens; 0 = Reserve. */
  age: number;
  model?: MapModel;
  /** Weitere Namen des Gebäudes in docs/REZEPTE.md. */
  aka?: string[];
}

export const mapRings: Array<{ id: MapRingId; name: string; inner: number; outer: number }> = [
  { id: 'kern', name: 'Kern', inner: 0, outer: 48 },
  { id: 'stadt', name: 'Stadt', inner: 48, outer: 135 },
  { id: 'ring', name: 'Ring', inner: 135, outer: 226 },
];

export const mapSectors: Array<{ id: MapSectorId; name: string; from: number; to: number; color: number }> = [
  { id: 'stein', name: 'Stein & Baustoffe', from: 0, to: 45, color: 0x9a968c },
  { id: 'erz', name: 'Erz & Schmelze', from: 45, to: 90, color: 0xb8733a },
  { id: 'eisen', name: 'Eisen, Gold & Maschinen', from: 90, to: 135, color: 0x6f7480 },
  { id: 'waffen', name: 'Waffen & Pulver', from: 135, to: 180, color: 0x8a3b32 },
  { id: 'nahrung', name: 'Nahrung', from: 180, to: 225, color: 0xc9a24a },
  { id: 'vieh', name: 'Vieh & Felder', from: 225, to: 270, color: 0x9a7a4a },
  { id: 'textil', name: 'Fasern, Stoffe & Fluss', from: 270, to: 315, color: 0x6a8fb0 },
  { id: 'holz', name: 'Holz & Forst', from: 315, to: 360, color: 0x5e7a3a },
];

export const mapSlots: MapSlotDef[] = [
  // ── Kern · Kern
  { id: 'k_hall', ring: 'kern', sector: 'kern', angle: 0, radius: 0, size: 9, name: 'Hauptgebäude', age: 1, model: 'hall' },
  { id: 's_scribe', ring: 'kern', sector: 'kern', angle: 358.9, radius: 19, size: 4, name: 'Schreiber', node: 'scribe', age: 3, model: 'library' },
  { id: 'k_library', ring: 'kern', sector: 'kern', angle: 41.8, radius: 19, size: 6.5, name: 'Bibliothek', node: 'library', age: 3, model: 'library' },
  { id: 's_shrine', ring: 'kern', sector: 'kern', angle: 80.1, radius: 19, size: 2.5, name: 'Schrein', node: 'shrine', age: 4, model: 'temple' },
  { id: 'k_temple', ring: 'kern', sector: 'kern', angle: 120, radius: 19, size: 7, name: 'Tempel', node: 'temple', age: 4, model: 'temple' },
  { id: 'k_fire', ring: 'kern', sector: 'kern', angle: 210.9, radius: 19, size: 2.5, name: 'Lagerfeuer', node: 'campfire', age: 1, model: 'campfire' },
  { id: 'k_house1', ring: 'kern', sector: 'kern', angle: 241.2, radius: 19, size: 4, name: 'Wohnhaus', node: 'house', age: 1, model: 'house' },
  { id: 'k_townhall', ring: 'kern', sector: 'kern', angle: 285.7, radius: 19, size: 7, name: 'Rathaus', node: 'b_townhall', age: 1, model: 'house' },
  { id: 'k_ancestor', ring: 'kern', sector: 'kern', angle: 327.1, radius: 19, size: 3, name: 'Ahnenfeuer', node: 'ancestorfire', age: 2, model: 'ancestorfire' },
  { id: 'k_workshop', ring: 'kern', sector: 'kern', angle: 18.4, radius: 35, size: 5, name: 'Werkstatt', node: 'b_workshop', age: 4, model: 'workshop' },
  { id: 'k_university', ring: 'kern', sector: 'kern', angle: 43.4, radius: 35, size: 7, name: 'Lyzeum', node: 'university', age: 4, model: 'library' },
  { id: 'k_priests', ring: 'kern', sector: 'kern', angle: 68.5, radius: 35, size: 5, name: 'Priesterhaus', node: 'priests', age: 4, model: 'temple', aka: ['Priester'] },
  { id: 'k_pilgrims', ring: 'kern', sector: 'kern', angle: 87.7, radius: 35, size: 3.5, name: 'Pilgerweg', node: 'pilgrims', age: 4 },
  { id: 'k_siege', ring: 'kern', sector: 'kern', angle: 108.7, radius: 35, size: 6, name: 'Belagerungswerkstatt', planned: 'siegeworks', age: 5 },
  { id: 'k_observatory', ring: 'kern', sector: 'kern', angle: 132.9, radius: 35, size: 5.5, name: 'Sternwarte', planned: 'observatory', age: 6 },
  { id: 'k_res1', ring: 'kern', sector: 'kern', angle: 155.4, radius: 35, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 'k_barracks', ring: 'kern', sector: 'kern', angle: 211.3, radius: 35, size: 7, name: 'Kaserne', node: 'b_barracks', age: 1, model: 'barracks' },
  { id: 'k_range', ring: 'kern', sector: 'kern', angle: 237.2, radius: 35, size: 5.5, name: 'Schießhaus', node: 'b_range', age: 1, model: 'range' },
  { id: 'k_camp', ring: 'kern', sector: 'kern', angle: 261.4, radius: 35, size: 6, name: 'Lager der Krieger', node: 'b_camp', age: 1, model: 'workshop' },
  { id: 'k_hospital', ring: 'kern', sector: 'kern', angle: 284.8, radius: 35, size: 5, name: 'Heilerhütte', node: 'b_hospital', age: 2, model: 'hospital' },
  { id: 's_warehouse', ring: 'kern', sector: 'kern', angle: 308.2, radius: 35, size: 6, name: 'Lagerhaus', node: 'b_warehouse', age: 2, model: 'store' },
  { id: 'k_stable', ring: 'kern', sector: 'kern', angle: 333.3, radius: 35, size: 6, name: 'Stall', node: 'b_stable', age: 3, model: 'stable' },
  { id: 'k_smithy', ring: 'kern', sector: 'kern', angle: 356.6, radius: 35, size: 5, name: 'Kriegsschmiede', node: 'b_smithy', age: 4, model: 'smithy' },
  // ── Stadt · Stein & Baustoffe (0–45°)
  { id: 's_stonestore', ring: 'stadt', sector: 'stein', angle: 15.4, radius: 57.8, size: 5, name: 'Steinlager', node: 'stonestore', age: 1, model: 'store' },
  { id: 's_marblestore', ring: 'stadt', sector: 'stein', angle: 29.6, radius: 57.8, size: 5, name: 'Marmorlager', node: 'marblestore', age: 4, model: 'store' },
  { id: 's_stein_res1', ring: 'stadt', sector: 'stein', angle: 12.2, radius: 69.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_mason', ring: 'stadt', sector: 'stein', angle: 23.1, radius: 69.8, size: 4.5, name: 'Steinmetz', node: 'mason', age: 2, model: 'mason' },
  { id: 's_brickkiln', ring: 'stadt', sector: 'stein', angle: 33.6, radius: 69.8, size: 4.5, name: 'Brennofen', node: 'brickkiln', age: 2, model: 'brickkiln' },
  { id: 's_pottery', ring: 'stadt', sector: 'stein', angle: 9.3, radius: 81.3, size: 4, name: 'Töpferei', node: 'potworks', age: 2, model: 'pottery' },
  { id: 's_polisher', ring: 'stadt', sector: 'stein', angle: 17.9, radius: 81.3, size: 4, name: 'Steinschleiferei', node: 'polisher', age: 4 },
  { id: 's_limekiln', ring: 'stadt', sector: 'stein', angle: 26.8, radius: 81.3, size: 4.5, name: 'Kalkofen', node: 'limekiln', age: 5 },
  { id: 's_mortar', ring: 'stadt', sector: 'stein', angle: 35.7, radius: 81.3, size: 4, name: 'Mörtelmischer', node: 'mortarmixer', age: 5 },
  { id: 's_glass', ring: 'stadt', sector: 'stein', angle: 9.6, radius: 95.3, size: 5.5, name: 'Glashütte', node: 'glassworks', age: 6 },
  { id: 's_lens', ring: 'stadt', sector: 'stein', angle: 17.7, radius: 95.3, size: 4, name: 'Schleiferei', node: 'lensgrinder', age: 6 },
  { id: 's_theater', ring: 'stadt', sector: 'stein', angle: 27, radius: 95.3, size: 7.5, name: 'Theater', node: 'theater', age: 4 },
  { id: 's_artists', ring: 'stadt', sector: 'stein', angle: 36.6, radius: 95.3, size: 4.5, name: 'Bildhauer', node: 'artists', age: 4 },
  { id: 's_schools', ring: 'stadt', sector: 'stein', angle: 11.8, radius: 110.8, size: 5.5, name: 'Volksbildung', node: 'schools', age: 4 },
  { id: 's_festivals', ring: 'stadt', sector: 'stein', angle: 23.3, radius: 110.8, size: 6, name: 'Festplatz', node: 'festivals', age: 4 },
  { id: 's_runes', ring: 'stadt', sector: 'stein', angle: 34.2, radius: 110.8, size: 4.5, name: 'Runenwerkstatt', planned: 'runeworks', age: 10 },
  // ── Stadt · Erz & Schmelze (45–90°)
  { id: 's_metalstore', ring: 'stadt', sector: 'erz', angle: 59.9, radius: 58.3, size: 5, name: 'Metalllager', node: 'metalstore', age: 3, model: 'store' },
  { id: 's_steelstore', ring: 'stadt', sector: 'erz', angle: 74.1, radius: 58.3, size: 5.5, name: 'Stahllager', node: 'steelstore', age: 5, model: 'store' },
  // Runde 3, Phase 6: Reserveplatz für die Bleihütte genutzt (ID bleibt stabil)
  { id: 's_erz_res1', ring: 'stadt', sector: 'erz', angle: 56.4, radius: 71.3, size: 5, name: 'Bleihütte', node: 'leadsmelter', age: 4, model: 'smelter' },
  { id: 's_smelter', ring: 'stadt', sector: 'erz', angle: 66.9, radius: 71.3, size: 5, name: 'Schmelze', node: 'smelter', age: 3, model: 'smelter' },
  { id: 's_foundry', ring: 'stadt', sector: 'erz', angle: 77.8, radius: 71.3, size: 5.5, name: 'Gießerei', node: 'foundry', age: 3, model: 'smelter' },
  { id: 's_bellfoundry', ring: 'stadt', sector: 'erz', angle: 56.7, radius: 84.8, size: 5.5, name: 'Glockengießerei', node: 'bellfoundry', age: 5 },
  { id: 's_banesmith', ring: 'stadt', sector: 'erz', angle: 67, radius: 84.8, size: 4.5, name: 'Bannschmiede', planned: 'banesmith', age: 10 },
  { id: 's_wire', ring: 'stadt', sector: 'erz', angle: 77.6, radius: 84.8, size: 6, name: 'Drahtzieherei', planned: 'wiredrawing', age: 8 },
  { id: 's_cable', ring: 'stadt', sector: 'erz', angle: 55.4, radius: 102.8, size: 6.5, name: 'Kabelwerk', planned: 'cableworks', age: 8 },
  { id: 's_crystal', ring: 'stadt', sector: 'erz', angle: 64.6, radius: 102.8, size: 5.5, name: 'Kristallzüchterei', planned: 'crystalfarm', age: 10 },
  { id: 's_sanctum', ring: 'stadt', sector: 'erz', angle: 75.7, radius: 102.8, size: 10, name: 'Kathedrale', planned: 'sanctum', age: 10 },
  { id: 's_electro', ring: 'stadt', sector: 'erz', angle: 53.5, radius: 121.8, size: 7, name: 'Elektrowerk', planned: 'electroworks', age: 8 },
  { id: 's_electronics', ring: 'stadt', sector: 'erz', angle: 61.4, radius: 121.8, size: 7, name: 'Elektronikwerk', planned: 'electronicsworks', age: 8 },
  { id: 's_optics', ring: 'stadt', sector: 'erz', angle: 68.9, radius: 121.8, size: 6, name: 'Optikwerk', planned: 'opticsworks', age: 9 },
  { id: 's_battery', ring: 'stadt', sector: 'erz', angle: 76.4, radius: 121.8, size: 7, name: 'Akkufabrik', planned: 'batteryworks', age: 9 },
  { id: 's_erz_res3', ring: 'stadt', sector: 'erz', angle: 83.4, radius: 121.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Eisen, Gold & Maschinen (90–135°)
  { id: 's_treasury', ring: 'stadt', sector: 'eisen', angle: 105.9, radius: 57.8, size: 5, name: 'Schatzkammer', node: 'treasury', age: 4, model: 'store' },
  { id: 's_toolstore', ring: 'stadt', sector: 'eisen', angle: 120.1, radius: 57.8, size: 4.5, name: 'Werkzeuglager', node: 'toolstore', age: 1, model: 'store' },
  { id: 's_eisen_res1', ring: 'stadt', sector: 'eisen', angle: 102.4, radius: 69.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_bloomery', ring: 'stadt', sector: 'eisen', angle: 113.1, radius: 69.8, size: 4, name: 'Rennofen', node: 'bloomery', age: 4, model: 'smelter' },
  { id: 's_forge', ring: 'stadt', sector: 'eisen', angle: 123.4, radius: 69.8, size: 4.5, name: 'Schmiede', node: 'forge', age: 4, model: 'smithy' },
  { id: 's_toolsmith', ring: 'stadt', sector: 'eisen', angle: 101, radius: 82.3, size: 4.5, name: 'Zeugschmiede', node: 'toolsmith', age: 4 },
  { id: 's_steelworks', ring: 'stadt', sector: 'eisen', angle: 112, radius: 82.3, size: 5.5, name: 'Stahlschmiede', node: 'steelworks', age: 5 },
  { id: 's_mint', ring: 'stadt', sector: 'eisen', angle: 123.3, radius: 82.3, size: 5, name: 'Münzprägung', node: 'mint', age: 4, model: 'mint' },
  { id: 's_blastfurnace', ring: 'stadt', sector: 'eisen', angle: 101.8, radius: 97.3, size: 7.5, name: 'Hochofen', node: 'blastfurnace', age: 6 },
  { id: 's_hammer', ring: 'stadt', sector: 'eisen', angle: 111.8, radius: 97.3, size: 5.5, name: 'Hammerwerk', node: 'hammerworks', age: 5, aka: ['Schmiede am Wasserrad'] },
  { id: 's_cartwright', ring: 'stadt', sector: 'eisen', angle: 120, radius: 97.3, size: 4.5, name: 'Wagnerei', node: 'cartwright', age: 4, model: 'workshop' },
  { id: 's_roads', ring: 'stadt', sector: 'eisen', angle: 127.3, radius: 97.3, size: 4, name: 'Wegebau', node: 'roadworks', age: 4, model: 'stonepile' },
  { id: 's_conveyor', ring: 'stadt', sector: 'eisen', angle: 98.5, radius: 113.3, size: 4.5, name: 'Förderband', node: 'conveyor', age: 7 },
  { id: 's_depotstore', ring: 'stadt', sector: 'eisen', angle: 107.1, radius: 113.3, size: 6, name: 'Depot', node: 'depotstore', age: 7, model: 'store' },
  { id: 's_scrap', ring: 'stadt', sector: 'eisen', angle: 116.8, radius: 113.3, size: 6.5, name: 'Recyclinganlage', planned: 'recycling', age: 9 },
  { id: 's_eisen_res2', ring: 'stadt', sector: 'eisen', angle: 126, radius: 113.3, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Waffen & Pulver (135–180°)
  { id: 's_armorystore', ring: 'stadt', sector: 'waffen', angle: 150.2, radius: 57.8, size: 5, name: 'Waffenkammer', node: 'armory_store', age: 1, model: 'store' },
  { id: 's_magazine', ring: 'stadt', sector: 'waffen', angle: 164.2, radius: 57.8, size: 5, name: 'Pulvermagazin', node: 'magazinestore', age: 6, model: 'store' },
  { id: 's_waffen_res1', ring: 'stadt', sector: 'waffen', angle: 146.1, radius: 69.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_workbench', ring: 'stadt', sector: 'waffen', angle: 154.6, radius: 69.8, size: 3, name: 'Werkplatz', node: 'workbench', age: 1, model: 'workbench' },
  { id: 's_tipmaker', ring: 'stadt', sector: 'waffen', angle: 161.9, radius: 69.8, size: 3.5, name: 'Spitzenmacher', node: 'tipmaker', age: 2, model: 'workshop' },
  { id: 's_bowyer', ring: 'stadt', sector: 'waffen', angle: 170.1, radius: 69.8, size: 4, name: 'Bogenbauer', node: 'bowyer', age: 3, model: 'workshop' },
  { id: 's_armorer', ring: 'stadt', sector: 'waffen', angle: 144.1, radius: 81.3, size: 4, name: 'Rüstmacher', node: 'armorer', age: 2, model: 'armorer' },
  { id: 's_weaponsmith', ring: 'stadt', sector: 'waffen', angle: 152.8, radius: 81.3, size: 4.5, name: 'Waffenschmiede', node: 'weaponsmith', age: 4 },
  { id: 's_plater', ring: 'stadt', sector: 'waffen', angle: 161.8, radius: 81.3, size: 4.5, name: 'Plattnerei', node: 'platery', age: 5 },
  { id: 's_longbow', ring: 'stadt', sector: 'waffen', angle: 170.5, radius: 81.3, size: 4, name: 'Bogner', node: 'bowmaker', age: 5 },
  { id: 's_saltpeter', ring: 'stadt', sector: 'waffen', angle: 143, radius: 94.3, size: 5, name: 'Salpetersiederei', node: 'saltpeterworks', age: 6 },
  { id: 's_powdermill', ring: 'stadt', sector: 'waffen', angle: 150.7, radius: 94.3, size: 5.5, name: 'Pulvermühle', node: 'powdermill', age: 6 },
  { id: 's_cannonfoundry', ring: 'stadt', sector: 'waffen', angle: 159.3, radius: 94.3, size: 6.5, name: 'Kanonengießerei', node: 'cannonfoundry', age: 6 },
  { id: 's_gunsmith', ring: 'stadt', sector: 'waffen', angle: 167.3, radius: 94.3, size: 4.5, name: 'Büchsenmacherei', node: 'gunsmith', age: 6 },
  { id: 's_fletcher', ring: 'stadt', sector: 'waffen', angle: 173.4, radius: 94.3, size: 3.5, name: 'Pfeilmacher', node: 'fletcher', age: 3, model: 'workshop' },
  // ── Stadt · Nahrung (180–225°)
  { id: 's_granary', ring: 'stadt', sector: 'nahrung', angle: 194.3, radius: 58.8, size: 4.5, name: 'Vorratsgrube', node: 'granary', age: 1, model: 'granary', aka: ['Nahrungslager', 'Speicher'] },
  { id: 's_coldstore', ring: 'stadt', sector: 'nahrung', angle: 208.4, radius: 58.8, size: 6, name: 'Kühlhaus', planned: 'coldstore', age: 8 },
  { id: 's_nahrung_res1', ring: 'stadt', sector: 'nahrung', angle: 192, radius: 71.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_well', ring: 'stadt', sector: 'nahrung', angle: 200.2, radius: 71.8, size: 2, name: 'Brunnen', node: 'well', age: 2, model: 'well' },
  { id: 's_oven', ring: 'stadt', sector: 'nahrung', angle: 206.9, radius: 71.8, size: 3, name: 'Steinofen', node: 'oven', age: 2, model: 'oven' },
  { id: 's_pickling', ring: 'stadt', sector: 'nahrung', angle: 215.1, radius: 71.8, size: 4, name: 'Pökelei', node: 'pickling', age: 3, model: 'granary' },
  { id: 's_saltworks', ring: 'stadt', sector: 'nahrung', angle: 191.8, radius: 84.8, size: 5, name: 'Salzsiederei', node: 'saltworks', age: 3, model: 'brickkiln' },
  { id: 's_mill', ring: 'stadt', sector: 'nahrung', angle: 203.2, radius: 84.8, size: 6, name: 'Mühle', node: 'mill', age: 4, model: 'windmill' },
  { id: 's_bakery', ring: 'stadt', sector: 'nahrung', angle: 214.2, radius: 84.8, size: 4.5, name: 'Bäckerei', node: 'bakery', age: 4, model: 'oven' },
  { id: 's_brewery', ring: 'stadt', sector: 'nahrung', angle: 189.6, radius: 98.8, size: 6, name: 'Brauerei', planned: 'brewery', age: 6 },
  { id: 's_potash', ring: 'stadt', sector: 'nahrung', angle: 197.4, radius: 98.8, size: 4.5, name: 'Siederei', node: 'potashworks', age: 4, model: 'charcoal' },
  { id: 's_apothecary', ring: 'stadt', sector: 'nahrung', angle: 204, radius: 98.8, size: 4, name: 'Apotheke', planned: 'apothecary', age: 5 },
  { id: 's_alchemy', ring: 'stadt', sector: 'nahrung', angle: 210.6, radius: 98.8, size: 4.5, name: 'Alchemistenlabor', planned: 'alchemylab', age: 10 },
  { id: 's_shadow', ring: 'stadt', sector: 'nahrung', angle: 217.5, radius: 98.8, size: 4.5, name: 'Schattenkessel', planned: 'shadowcauldron', age: 10 },
  { id: 's_smokehouse', ring: 'stadt', sector: 'nahrung', angle: 202.7, radius: 110.8, size: 4, name: 'Räucherei', node: 'smokehouse', age: 4, model: 'oven' },
  // ── Stadt · Vieh & Felder (225–270°)
  { id: 's_barn', ring: 'stadt', sector: 'vieh', angle: 240.4, radius: 58.8, size: 6, name: 'Scheune', node: 'barn', age: 3, model: 'store' },
  { id: 's_tankstore', ring: 'stadt', sector: 'vieh', angle: 254.6, radius: 58.8, size: 6, name: 'Tanklager', node: 'tankstore', age: 8, model: 'store' },
  { id: 's_vieh_res1', ring: 'stadt', sector: 'vieh', angle: 236.9, radius: 71.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_tannery', ring: 'stadt', sector: 'vieh', angle: 247.5, radius: 71.8, size: 4.5, name: 'Gerberei', node: 'tannery', age: 2, model: 'tannery' },
  { id: 's_lightchamber', ring: 'stadt', sector: 'vieh', angle: 258.1, radius: 71.8, size: 5, name: 'Lichtkammer', planned: 'lightchamber', age: 10 },
  { id: 's_academy', ring: 'stadt', sector: 'vieh', angle: 237.8, radius: 85.8, size: 7, name: 'Akademie', planned: 'academy', age: 10 },
  { id: 's_vieh_res2', ring: 'stadt', sector: 'vieh', angle: 248.5, radius: 85.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_elders', ring: 'stadt', sector: 'vieh', angle: 258.5, radius: 85.8, size: 6, name: 'Ältestenrat', planned: 'elderscouncil', age: 10 },
  { id: 's_ritual', ring: 'stadt', sector: 'vieh', angle: 233.6, radius: 101.8, size: 5, name: 'Ritualkreis', planned: 'ritualcircle', age: 10 },
  { id: 's_cleanstore', ring: 'stadt', sector: 'vieh', angle: 241.8, radius: 101.8, size: 5.5, name: 'Reinlager', node: 'cleanstore', age: 9, model: 'store' },
  { id: 's_vieh_res3', ring: 'stadt', sector: 'vieh', angle: 250.1, radius: 101.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_rocketfuel', ring: 'stadt', sector: 'vieh', angle: 259.2, radius: 101.8, size: 7, name: 'Treibstoffwerk', planned: 'rocketfuel', age: 9 },
  { id: 's_hellmaw', ring: 'stadt', sector: 'vieh', angle: 242.1, radius: 117.8, size: 7, name: 'Höllenschlund', planned: 'hellmaw', age: 10 },
  { id: 'l_ley3', ring: 'stadt', sector: 'vieh', angle: 256.8, radius: 117.8, size: 3, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  // ── Stadt · Fasern, Stoffe & Fluss (270–315°)
  { id: 's_reedstore', ring: 'stadt', sector: 'textil', angle: 284.9, radius: 57.8, size: 4.5, name: 'Schilflager', node: 'reedstore', age: 1, model: 'store' },
  { id: 's_textil_res1', ring: 'stadt', sector: 'textil', angle: 299.1, radius: 57.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_decay', ring: 'stadt', sector: 'textil', angle: 280.7, radius: 69.8, size: 4, name: 'Verfallsgrube', planned: 'decaypit', age: 10 },
  { id: 's_ropery', ring: 'stadt', sector: 'textil', angle: 291.3, radius: 69.8, size: 5, name: 'Seilerei', node: 'ropery', age: 2, model: 'weaver' },
  { id: 's_weaver', ring: 'stadt', sector: 'textil', angle: 302.7, radius: 69.8, size: 5, name: 'Weberei', node: 'weaver', age: 3, model: 'weaver' },
  { id: 's_linen', ring: 'stadt', sector: 'textil', angle: 278.5, radius: 81.8, size: 4, name: 'Webstube', node: 'linenweaver', age: 3, model: 'weaver' },
  { id: 's_textil_res2', ring: 'stadt', sector: 'textil', angle: 286.9, radius: 81.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_fulling', ring: 'stadt', sector: 'textil', angle: 296, radius: 81.8, size: 5, name: 'Walkmühle', node: 'fullingmill', age: 5 },
  { id: 's_dyeworks', ring: 'stadt', sector: 'textil', angle: 305.1, radius: 81.8, size: 5, name: 'Färberei', node: 'dyeworks', age: 5 },
  { id: 's_parchment', ring: 'stadt', sector: 'textil', angle: 277.8, radius: 96.8, size: 4, name: 'Pergamenterei', planned: 'parchmentworks', age: 5 },
  { id: 's_textil_res3', ring: 'stadt', sector: 'textil', angle: 285.6, radius: 96.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_monastery', ring: 'stadt', sector: 'textil', angle: 295.8, radius: 96.8, size: 8, name: 'Kloster mit Skriptorium', planned: 'monastery', age: 5, aka: ['Skriptorium'] },
  { id: 's_printer', ring: 'stadt', sector: 'textil', angle: 306, radius: 96.8, size: 5, name: 'Druckerei', node: 'printer', age: 6 },
  { id: 's_pumpworks', ring: 'stadt', sector: 'textil', angle: 285.2, radius: 111.8, size: 5, name: 'Pumpwerk', node: 'pumpworks', age: 6 },
  { id: 's_textil_res4', ring: 'stadt', sector: 'textil', angle: 299.8, radius: 111.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Holz & Forst (315–360°)
  { id: 's_woodstore', ring: 'stadt', sector: 'holz', angle: 330.4, radius: 57.8, size: 5, name: 'Holzlager', node: 'woodstore', age: 1, model: 'store' },
  { id: 's_holz_res1', ring: 'stadt', sector: 'holz', angle: 344.6, radius: 57.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_charcoal', ring: 'stadt', sector: 'holz', angle: 325.2, radius: 70.8, size: 4.5, name: 'Köhlerei', node: 'charcoal', age: 2, model: 'charcoal', aka: ['Köhlerei ab L3'] },
  { id: 's_sawmill', ring: 'stadt', sector: 'holz', angle: 335.7, radius: 70.8, size: 6, name: 'Sägewerk', node: 'sawmill', age: 2, model: 'sawmill', aka: ['Spaltplatz'] },
  { id: 's_platemill', ring: 'stadt', sector: 'holz', angle: 347.4, radius: 70.8, size: 6, name: 'Plattenwerk', node: 'platemill', age: 3, model: 'sawmill' },
  { id: 's_glue', ring: 'stadt', sector: 'holz', angle: 324, radius: 84.3, size: 4, name: 'Leimsiederei', node: 'glueworks', age: 5 },
  { id: 's_carpentry', ring: 'stadt', sector: 'holz', angle: 333.4, radius: 84.3, size: 5.5, name: 'Zimmerei', node: 'joiner', age: 5, aka: ['Zimmerei am Fluss-Knoten'] },
  { id: 's_pitch', ring: 'stadt', sector: 'holz', angle: 342.7, radius: 84.3, size: 4, name: 'Pechsiederei', node: 'pitchworks', age: 5 },
  { id: 's_cooper', ring: 'stadt', sector: 'holz', angle: 351, radius: 84.3, size: 4, name: 'Böttcherei', planned: 'cooperage', age: 5 },
  { id: 's_papermill', ring: 'stadt', sector: 'holz', angle: 323.4, radius: 98.8, size: 5.5, name: 'Papiermühle', node: 'papermill', age: 6 },
  { id: 's_ink', ring: 'stadt', sector: 'holz', angle: 329.9, radius: 98.8, size: 3.5, name: 'Tintenküche', node: 'inkworks', age: 6 },
  { id: 's_artifact', ring: 'stadt', sector: 'holz', angle: 335.9, radius: 98.8, size: 4.5, name: 'Artefaktschmiede', planned: 'artifactsmith', age: 10 },
  { id: 's_golem', ring: 'stadt', sector: 'holz', angle: 343.9, radius: 98.8, size: 7, name: 'Golemwerk', planned: 'golemworks', age: 10 },
  { id: 's_holz_res2', ring: 'stadt', sector: 'holz', angle: 352.2, radius: 98.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Stein & Baustoffe (0–45°)
  { id: 'r_stones', ring: 'ring', sector: 'stein', angle: 6.1, radius: 149.8, size: 6, name: 'Steinsammler', node: 'stonecollector', age: 1, model: 'stonepile' },
  { id: 'r_quarry', ring: 'ring', sector: 'stein', angle: 13.4, radius: 149.8, size: 10, name: 'Steinbruch', node: 'quarry', age: 2, model: 'quarry' },
  { id: 'r_clay', ring: 'ring', sector: 'stein', angle: 21.4, radius: 149.8, size: 8, name: 'Lehmgrube', node: 'claypit', age: 2, model: 'claypit' },
  { id: 'r_marble', ring: 'ring', sector: 'stein', angle: 29.3, radius: 149.8, size: 10, name: 'Marmorbruch', node: 'marblequarry', age: 4 },
  { id: 'r_sand', ring: 'ring', sector: 'stein', angle: 37.3, radius: 149.8, size: 8, name: 'Sandgrube', node: 'sandpit', age: 5 },
  { id: 'r_gravel', ring: 'ring', sector: 'stein', angle: 5.8, radius: 175.8, size: 7, name: 'Steinbrecher', planned: 'gravelcrusher', age: 7 },
  { id: 'r_pyramid', ring: 'ring', sector: 'stein', angle: 13.6, radius: 175.8, size: 14, name: 'Pyramide', node: 'w_pyramid', age: 4 },
  { id: 'r_cement', ring: 'ring', sector: 'stein', angle: 22, radius: 175.8, size: 9, name: 'Zementwerk', planned: 'cementworks', age: 7 },
  { id: 'r_concrete', ring: 'ring', sector: 'stein', angle: 27.9, radius: 175.8, size: 6, name: 'Mischanlage', planned: 'mixingplant', age: 7 },
  { id: 'r_datacenter', ring: 'ring', sector: 'stein', angle: 33.3, radius: 175.8, size: 8, name: 'Rechenzentrum', planned: 'datacenter', age: 9 },
  { id: 'r_ailab', ring: 'ring', sector: 'stein', angle: 39.2, radius: 175.8, size: 7, name: 'KI-Labor', planned: 'ailab', age: 9 },
  { id: 'r_ethics', ring: 'ring', sector: 'stein', angle: 13.8, radius: 201.8, size: 5.5, name: 'Ethikrat', planned: 'ethicscouncil', age: 9 },
  { id: 'r_refinery', ring: 'ring', sector: 'stein', angle: 28.6, radius: 201.8, size: 10, name: 'Raffinerie', node: 'refinery', age: 8 },
  // ── Ring · Erz & Schmelze (45–90°)
  { id: 'r_copper', ring: 'ring', sector: 'erz', angle: 54, radius: 149.8, size: 9, name: 'Kupfermine', node: 'coppermine', age: 3, model: 'mine' },
  { id: 'r_tin', ring: 'ring', sector: 'erz', angle: 62.6, radius: 149.8, size: 9, name: 'Zinnmine', node: 'tinmine', age: 3, model: 'mine' },
  { id: 'r_lead', ring: 'ring', sector: 'erz', angle: 71.2, radius: 149.8, size: 9, name: 'Bleimine', node: 'leadmine', age: 4, model: 'mine' },
  { id: 'r_coal', ring: 'ring', sector: 'erz', angle: 80.2, radius: 149.8, size: 10, name: 'Kohlemine', node: 'coalpit', age: 6, model: 'mine' },
  { id: 'r_lithium', ring: 'ring', sector: 'erz', angle: 52.6, radius: 175.8, size: 9, name: 'Lithiummine', planned: 'lithiummine', age: 9 },
  { id: 'r_mana', ring: 'ring', sector: 'erz', angle: 58.9, radius: 175.8, size: 6, name: 'Manaquelle', planned: 'manaspring', age: 10 },
  { id: 'r_cathedral', ring: 'ring', sector: 'erz', angle: 66.8, radius: 175.8, size: 14, name: 'Kathedrale (Wunder)', node: 'w_cathedral', age: 5 },
  { id: 'r_coke', ring: 'ring', sector: 'erz', angle: 75.4, radius: 175.8, size: 8, name: 'Kokerei', planned: 'cokery', age: 7 },
  { id: 'r_bessemer', ring: 'ring', sector: 'erz', angle: 82.4, radius: 175.8, size: 9, name: 'Bessemer-Werk', planned: 'bessemer', age: 7 },
  { id: 'r_rolling', ring: 'ring', sector: 'erz', angle: 53.3, radius: 201.8, size: 10, name: 'Walzwerk', planned: 'rollingmill', age: 7 },
  { id: 'r_powerplant', ring: 'ring', sector: 'erz', angle: 61.2, radius: 201.8, size: 10, name: 'Kraftwerk', node: 'powerplant', age: 8, aka: ['Kohlekraftwerk', 'Ölkraftwerk'] },
  { id: 'r_siliconworks', ring: 'ring', sector: 'erz', angle: 68.6, radius: 201.8, size: 8, name: 'Reinraum', node: 'siliconworks', age: 9 },
  { id: 'r_chipfab', ring: 'ring', sector: 'erz', angle: 75.7, radius: 201.8, size: 9, name: 'Chipfabrik', node: 'chipfab', age: 9 },
  { id: 'r_erz_res1', ring: 'ring', sector: 'erz', angle: 82.9, radius: 201.8, size: 8, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Eisen, Gold & Maschinen (90–135°)
  { id: 'r_iron', ring: 'ring', sector: 'eisen', angle: 98.6, radius: 153.8, size: 9, name: 'Eisenmine', node: 'ironmine', age: 4, model: 'mine' },
  { id: 'r_goldpan', ring: 'ring', sector: 'eisen', angle: 105.6, radius: 153.8, size: 6, name: 'Goldwäsche', node: 'goldpan', age: 4, model: 'goldpan' },
  { id: 'r_goldmine', ring: 'ring', sector: 'eisen', angle: 112.7, radius: 153.8, size: 9, name: 'Goldmine', node: 'goldmine', age: 4, model: 'mine' },
  { id: 'r_dome', ring: 'ring', sector: 'eisen', angle: 122.7, radius: 153.8, size: 14, name: 'Dom (Wunder)', node: 'w_dome', age: 6 },
  { id: 'r_palace', ring: 'ring', sector: 'eisen', angle: 99.7, radius: 183.8, size: 14, name: 'Palast (Wunder)', node: 'w_palace', age: 7 },
  { id: 'r_stud', ring: 'ring', sector: 'eisen', angle: 107.5, radius: 183.8, size: 9, name: 'Gestüt', node: 'stud', age: 5 },
  { id: 'l_ley1', ring: 'ring', sector: 'eisen', angle: 112.2, radius: 183.8, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 'r_steam', ring: 'ring', sector: 'eisen', angle: 115.9, radius: 183.8, size: 6, name: 'Kessel', node: 'steamengine', age: 7 },
  { id: 'r_factory', ring: 'ring', sector: 'eisen', angle: 121.2, radius: 183.8, size: 9, name: 'Maschinenbau', node: 'factory', age: 7 },
  { id: 'r_locoworks', ring: 'ring', sector: 'eisen', angle: 127.8, radius: 183.8, size: 10, name: 'Lokwerk', planned: 'locoworks', age: 7 },
  { id: 'r_engines', ring: 'ring', sector: 'eisen', angle: 99.7, radius: 208.8, size: 9, name: 'Motorenwerk', planned: 'engineworks', age: 8 },
  { id: 'r_vehicles', ring: 'ring', sector: 'eisen', angle: 109, radius: 208.8, size: 9, name: 'Fahrzeugwerk', planned: 'vehicleworks', age: 8 },
  { id: 'r_robots', ring: 'ring', sector: 'eisen', angle: 118.4, radius: 208.8, size: 9, name: 'Roboterwerk', planned: 'robotworks', age: 9 },
  { id: 'r_nanolab', ring: 'ring', sector: 'eisen', angle: 127, radius: 208.8, size: 6, name: 'Nanolabor', planned: 'nanolab', age: 9 },
  // ── Ring · Waffen & Pulver (135–180°)
  { id: 'r_sulfur', ring: 'ring', sector: 'waffen', angle: 143.8, radius: 153.8, size: 8, name: 'Schwefelgrube', node: 'sulfurpit', age: 6 },
  { id: 'r_oilrig', ring: 'ring', sector: 'waffen', angle: 151.3, radius: 153.8, size: 6, name: 'Ölpumpe', node: 'oilrig', age: 8 },
  { id: 'l_ley2', ring: 'ring', sector: 'waffen', angle: 157.4, radius: 153.8, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 'r_tower', ring: 'ring', sector: 'waffen', angle: 166.5, radius: 153.8, size: 14, name: 'Turm der Winde (Wunder)', node: 'w_tower', age: 8 },
  { id: 'r_hellgate', ring: 'ring', sector: 'waffen', angle: 146, radius: 183.8, size: 14, name: 'Höllentor (Wunder)', planned: 'w_hellgate', age: 10 },
  { id: 'r_heavengate', ring: 'ring', sector: 'waffen', angle: 156.7, radius: 183.8, size: 14, name: 'Himmelspforte (Wunder)', planned: 'w_heavengate', age: 10 },
  { id: 'r_arms', ring: 'ring', sector: 'waffen', angle: 165.6, radius: 183.8, size: 8, name: 'Waffenfabrik', planned: 'armsfactory', age: 7 },
  { id: 'r_ammo', ring: 'ring', sector: 'waffen', angle: 172.5, radius: 183.8, size: 8, name: 'Munitionsfabrik', planned: 'ammofactory', age: 7 },
  { id: 'r_balloon', ring: 'ring', sector: 'waffen', angle: 143.4, radius: 209.8, size: 10, name: 'Ballonhalle', planned: 'balloonhall', age: 7 },
  { id: 'r_armorworks', ring: 'ring', sector: 'waffen', angle: 151.2, radius: 209.8, size: 9, name: 'Rüstungswerk', planned: 'armorworks', age: 9 },
  { id: 'r_drones', ring: 'ring', sector: 'waffen', angle: 158.2, radius: 209.8, size: 7, name: 'Drohnenwerk', planned: 'droneworks', age: 9 },
  { id: 'r_rockets', ring: 'ring', sector: 'waffen', angle: 165.2, radius: 209.8, size: 9, name: 'Raketenwerk', planned: 'rocketworks', age: 9 },
  { id: 'r_waffen_res3', ring: 'ring', sector: 'waffen', angle: 172.5, radius: 209.8, size: 8, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Nahrung (180–225°)
  { id: 'r_hunt', ring: 'ring', sector: 'nahrung', angle: 189.7, radius: 149.8, size: 10, name: 'Jagdgrund', node: 'hunter', age: 1, model: 'hunt' },
  { id: 'r_bushes', ring: 'ring', sector: 'nahrung', angle: 198.1, radius: 149.8, size: 8, name: 'Sammelplatz', node: 'gatherer', age: 1, model: 'bushes' },
  { id: 'r_field', ring: 'ring', sector: 'nahrung', angle: 206.4, radius: 149.8, size: 10, name: 'Feld', node: 'field', age: 2, model: 'field' },
  { id: 'r_oats', ring: 'ring', sector: 'nahrung', angle: 215.5, radius: 149.8, size: 10, name: 'Haferfeld', node: 'oatfield', age: 5 },
  { id: 'r_herbs', ring: 'ring', sector: 'nahrung', angle: 186.5, radius: 175.8, size: 7, name: 'Kräutergarten', planned: 'herbgarden', age: 10 },
  { id: 'r_elevator', ring: 'ring', sector: 'nahrung', angle: 194.7, radius: 175.8, size: 14, name: 'Weltraumlift (Wunder)', node: 'w_elevator', age: 9 },
  { id: 'r_cannery', ring: 'ring', sector: 'nahrung', angle: 203.3, radius: 175.8, size: 8, name: 'Konservenfabrik', planned: 'cannery', age: 7 },
  { id: 'r_chemfactory', ring: 'ring', sector: 'nahrung', angle: 210.2, radius: 175.8, size: 9, name: 'Chemiefabrik', planned: 'chemfactory', age: 7 },
  { id: 'r_chemworks', ring: 'ring', sector: 'nahrung', angle: 217.4, radius: 175.8, size: 9, name: 'Chemiewerk', planned: 'chemworks', age: 8 },
  { id: 'r_pharma', ring: 'ring', sector: 'nahrung', angle: 189, radius: 201.8, size: 8, name: 'Pharmawerk', planned: 'pharmaworks', age: 8 },
  { id: 'r_tires', ring: 'ring', sector: 'nahrung', angle: 197.5, radius: 201.8, size: 8, name: 'Reifenwerk', planned: 'tireworks', age: 8 },
  { id: 'r_solar', ring: 'ring', sector: 'nahrung', angle: 206, radius: 201.8, size: 8, name: 'Solarwerk', planned: 'solarworks', age: 9 },
  { id: 'r_fusion', ring: 'ring', sector: 'nahrung', angle: 215.1, radius: 201.8, size: 10, name: 'Fusionsreaktor', node: 'fusion', age: 9 },
  // ── Ring · Vieh & Felder (225–270°)
  { id: 'r_pen', ring: 'ring', sector: 'vieh', angle: 233.3, radius: 149.8, size: 7, name: 'Pferch', node: 'pen', age: 2, model: 'pen' },
  { id: 'r_cattle', ring: 'ring', sector: 'vieh', angle: 242.2, radius: 149.8, size: 10, name: 'Viehweide', node: 'cattle', age: 3, model: 'pasture' },
  { id: 'r_chickens', ring: 'ring', sector: 'vieh', angle: 250.8, radius: 149.8, size: 6, name: 'Hühnerhof', node: 'chickens', age: 3 },
  { id: 'r_shipyard', ring: 'ring', sector: 'vieh', angle: 254, radius: 168.5, size: 9, name: 'Werft', planned: 'shipyard', age: 6 },
  { id: 'r_oxen', ring: 'ring', sector: 'vieh', angle: 259.4, radius: 149.8, size: 10, name: 'Ochsenzucht', node: 'oxpasture', age: 3, model: 'pasture', aka: ['Weide'] },
  { id: 'f_wheel1', ring: 'ring', sector: 'vieh', angle: 258, radius: 180.4, size: 3, name: 'Wasserrad', node: 'waterwheel1', age: 4, model: 'waterwheel' },
  // ── Ring · Fasern, Stoffe & Fluss (270–315°)
  { id: 'r_pasture', ring: 'ring', sector: 'textil', angle: 280.1, radius: 149.8, size: 10, name: 'Schafhirte', node: 'shepherd', age: 3, model: 'pasture' },
  { id: 'r_flax', ring: 'ring', sector: 'textil', angle: 289.8, radius: 149.8, size: 10, name: 'Flachsfeld', node: 'flaxfield', age: 3, model: 'field' },
  { id: 'r_sheep', ring: 'ring', sector: 'textil', angle: 299.1, radius: 149.8, size: 9, name: 'Schäferei', node: 'sheepfarm', age: 5 },
  { id: 'r_reeds', ring: 'ring', sector: 'textil', angle: 284, radius: 170.7, size: 6, name: 'Schilfsammler', node: 'reedcutter', age: 1, model: 'reeds' },
  { id: 'r_fish', ring: 'ring', sector: 'textil', angle: 296, radius: 178.5, size: 4.5, name: 'Fischer', node: 'fisher', age: 2, model: 'dock' },
  { id: 'r_dyegarden', ring: 'ring', sector: 'textil', angle: 307.2, radius: 149.8, size: 7, name: 'Färbergarten', node: 'dyegarden', age: 5 },
  { id: 'f_wheel2', ring: 'ring', sector: 'vieh', angle: 265, radius: 179.1, size: 3, name: 'Wasserrad', node: 'waterwheel2', age: 4, model: 'waterwheel' },
  { id: 'f_wheel3', ring: 'ring', sector: 'textil', angle: 278, radius: 179.3, size: 3, name: 'Wasserrad', node: 'waterwheel3', age: 4, model: 'waterwheel' },
  { id: 'f_wheel4', ring: 'ring', sector: 'textil', angle: 290, radius: 183.6, size: 3, name: 'Wasserrad', node: 'waterwheel4', age: 4, model: 'waterwheel' },
  // ── Ring · Holz & Forst (315–360°)
  { id: 'r_lumber', ring: 'ring', sector: 'holz', angle: 326.2, radius: 149.8, size: 10, name: 'Holzfällerplatz', node: 'lumberjack', age: 1, model: 'lumbercamp' },
  { id: 'r_forest', ring: 'ring', sector: 'holz', angle: 336.7, radius: 149.8, size: 9, name: 'Förster', node: 'forester', age: 2, model: 'forester' },
  { id: 'l_ley4', ring: 'ring', sector: 'holz', angle: 344.8, radius: 149.8, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 's_windmill', ring: 'ring', sector: 'holz', angle: 351.8, radius: 149.8, size: 6, name: 'Windmühle', node: 'b_windmill', age: 5, model: 'windmill' },
];

// ── Mauern ─────────────────────────────────────────
/** `materials`: Baustoff je Stufe, wenn die Mauer nicht mit der Palisade beginnt (fehlt = `wallMaterials`). */
export interface MapWallDef { id: string; ring: MapRingId; radius: number; node?: string; planned?: string; age: number; materials?: WallMaterial[] }

/** Mauer 1 (innen) um den Kern, Mauer 2 um die Stadt, Mauer 3 um den Ring. Tor immer im Süden. */
export const mapWalls: MapWallDef[] = [
  { id: 'w_inner', ring: 'kern', radius: 47, node: 'd_wall', age: 1 },
  // Runde 3, Phase 8: mittlere Mauer ab der Bronzezeit (als Palisade, wenn alle 8 inneren Türme stehen), äußere ab Epoche 6
  { id: 'w_middle', ring: 'stadt', radius: 134, node: 'd_wall2', age: 3, materials: ['palisade', 'stone', 'castle', 'fortress', 'bastion', 'bunker', 'forcefield'] },
  { id: 'w_outer', ring: 'ring', radius: 225, node: 'd_wall3', age: 6, materials: ['fortress', 'star', 'bunker', 'forcefield'] },
];

export type WallMaterial = 'palisade' | 'earth' | 'stone' | 'castle' | 'fortress' | 'bastion' | 'star' | 'bunker' | 'forcefield' | 'ward';

/** Baustoff einer Mauer je Stufe (Stufe n = Epoche n, wie die Stufennamen der Mauer). */
export const wallMaterials: WallMaterial[] = ['palisade', 'earth', 'stone', 'castle', 'fortress', 'bastion', 'star', 'bunker', 'forcefield', 'ward'];

export function wallMaterial(tier: number, list: WallMaterial[] = wallMaterials): WallMaterial {
  return list[Math.max(0, Math.min(list.length - 1, tier - 1))];
}

/** Ausbauten der Mauer, die man am Modell sieht (Knoten → Detail). */
export const wallDetails: Record<string, 'crenels' | 'bell' | 'repair'> = { d_crenel: 'crenels', d_bell: 'bell', d_repair: 'repair' };

// ── Türme ──────────────────────────────────────────
export interface MapTowerRowDef { ring: MapRingId; radius: number; count: number; wall: string }

/** Turmplätze: innen 8, Mitte 12, außen 16 (SPIELDESIGN Abschnitt 9), je auf ihrer Mauer. */
export const mapTowerRows: MapTowerRowDef[] = [
  { ring: 'kern', radius: 47, count: 8, wall: 'w_inner' },
  { ring: 'stadt', radius: 134, count: 12, wall: 'w_middle' },
  { ring: 'ring', radius: 225, count: 16, wall: 'w_outer' },
];

/**
 * Runde 3, Phase 8: Jeder Turm ist ein eigener Knoten – Platz `t_<ring>_<n>` wird vom Knoten `tp_<ring>_<n>` bebaut
 * (Typ und Spezialisierung im Spielstand). Bis Phase 8 belegten die Turmtypen die Plätze der Reihe nach; diese alte
 * Reihenfolge braucht nur noch die Spielstand-Migration v29 → v30.
 */
export const mapTowerNodes = ['tw_wood', 'tw_bow', 'tw_ballista', 'tw_fire', 'tw_trebuchet', 'tw_cannon', 'tw_mortar', 'tw_tesla', 'tw_laser'];

/** Knoten, der den Turmplatz `t_<ring>_<n>` bebaut. */
export const towerSlotNode = (ring: MapRingId, n: number): string => `tp_${ring}_${n}`;

/**
 * Bau-Reihenfolge der Türme einer Reihe: zuerst die Wellen-Seite (Süden), dann gegenüber, dann die Seiten,
 * dann die Diagonalen. Liefert die Winkel in dieser Reihenfolge; Platz-ID = `t_<ring>_<n>` (n ab 1).
 */
export function towerAngles(count: number): number[] {
  const step = 360 / count;
  const all = Array.from({ length: count }, (_, i) => (180 + i * step) % 360);
  const dist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const order: number[] = [];
  const left = [...all];
  const take = (target: number) => {
    let best = 0;
    for (let i = 1; i < left.length; i++) if (dist(left[i], target) < dist(left[best], target)) best = i;
    order.push(left.splice(best, 1)[0]);
  };
  for (const t of [180, 0, 90, 270, 135, 225, 45, 315]) if (left.length) take(t);
  while (left.length) {
    // Rest: immer der Platz, der am weitesten von allen schon gebauten entfernt ist
    let best = 0, bestD = -1;
    left.forEach((a, i) => {
      const d = Math.min(...order.map((o) => dist(o, a)));
      if (d > bestD) { bestD = d; best = i; }
    });
    order.push(left.splice(best, 1)[0]);
  }
  return order;
}

/** Fußabdruck eines Turms (für die Überlappungsprüfung). */
export const TOWER_SIZE = 1.8;

// ── KI-Modelle (Phase 6.6) ───────────────────────
/**
 * Modell-ID eines Platzes für die KI-Modelle (Dateiname `public/models/ki/<id>.glb`, Eintrag in gebaeude.json):
 * der Knoten des Platzes, Wasserräder und Ley-Brunnen teilen sich ein Modell, das Hauptgebäude heißt `hall`.
 */
export function kiModelId(slot: MapSlotDef): string {
  if (slot.id === 'k_hall') return 'hall';
  if (slot.node && /^waterwheel\d+$/.test(slot.node)) return 'waterwheel';
  if (slot.planned === 'leywell') return 'leywell';
  return slot.node ?? slot.planned ?? slot.id;
}

// ── Füllstand der Lager (Spielerwunsch 15.12.2026) ───
/** Sichtbare Füllstände eines Lagergebäudes in Prozent: leer, 25, 50, 75, voll. */
export const FILL_STAGES = [0, 25, 50, 75, 100] as const;
export type FillStage = (typeof FILL_STAGES)[number];

/** Anteil (0–1) → nächste Füllstufe; leer erst unter 12,5 %. */
export function fillStage(share: number): FillStage {
  const q = Math.round(Math.max(0, Math.min(1, share)) * 4);
  return FILL_STAGES[q];
}

// ── Feste Landschaft ───────────────────────────────
export const mapLandscape = {
  /** Fluss im Westen, als Linie aus [Winkel, Radius]; Ufer für Schilf, Fischer und Werft, Fluss-Knoten für Wasserräder. */
  river: { points: [[200, 349.6], [222, 243.7], [238, 193.8], [255, 181.8], [270, 179.8], [285, 181.8], [300, 191.8], [314, 231.7], [330, 349.6]] as Array<[number, number]>, halfWidth: 4 },
  /**
   * Wald im Sektor Holz: so dicht, wie das Lager „Bäume“ gefüllt ist (schrumpft sichtbar ohne Förster).
   * Runde 3, Phase 2: Er ist der Knoten „Wald“ (`node`) – Landschaft statt Bauplatz.
   */
  forest: { from: 316, to: 359, inner: 135, outer: 219, resource: 'trees', maxTrees: 480, minShare: 0.08, node: 'forest' },
  /** Berge und Hänge hinter den Minen im Osten. */
  mountains: { from: 40, to: 150, inner: 228, height: 26 },
  /** Straßenachsen auf den Sektorgrenzen; die Torstraße im Süden ist breiter. Ab Epoche 4 gepflastert (Logistik), ab 7 mit Bahn. */
  roads: { axes: [0, 45, 90, 135, 180, 225, 270, 315], gate: 180, halfWidth: 1.1, gateHalfWidth: 1.7, pavedFrom: 4, railFrom: 7, railAxes: [0, 90] },
  /** Ley-Knoten: erst ab Epoche 10 zu sehen; auf ihnen stehen die Ley-Brunnen (Plätze l_ley1–4). */
  ley: { from: 10, slots: ['l_ley1', 'l_ley2', 'l_ley3', 'l_ley4'] },
};

/** Polarkoordinaten der Karte (0° = Norden, im Uhrzeigersinn) in x/z der Szene. */
export function polar(angleDeg: number, radius: number): { x: number; z: number } {
  const a = (angleDeg * Math.PI) / 180;
  return { x: Math.sin(a) * radius, z: -Math.cos(a) * radius };
}

/** Abstand eines Punkts (x/z) zur Flussmitte. */
export function riverDistance(x: number, z: number): number {
  const pts = mapLandscape.river.points.map(([a, r]) => polar(a, r));
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const p = pts[i], q = pts[i + 1];
    const dx = q.x - p.x, dz = q.z - p.z;
    const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - (p.x + t * dx), z - (p.z + t * dz)));
  }
  return best;
}

/** Die Torstraße beginnt am Platz vor dem Hauptgebäude, die übrigen Straßen an der inneren Mauer. */
const GATE_ROAD_FROM = 10;

/** Abstand eines Punkts zur nächsten Straßenachse (radial, ab dem Platz vor dem Hauptgebäude). */
export function roadDistance(x: number, z: number): { dist: number; half: number } {
  const L = mapLandscape.roads;
  let best = { dist: Infinity, half: L.halfWidth };
  const r = Math.hypot(x, z);
  for (const a of L.axes) {
    const from = a === L.gate ? GATE_ROAD_FROM : mapRings[0].outer;
    if (r < from) continue;
    const d = polar(a, 1);
    const along = x * d.x + z * d.z;
    if (along < 0) continue;
    const dist = Math.abs(x * d.z - z * d.x);
    const half = a === L.gate ? L.gateHalfWidth : L.halfWidth;
    if (dist - half < best.dist - best.half) best = { dist, half };
  }
  return best;
}
