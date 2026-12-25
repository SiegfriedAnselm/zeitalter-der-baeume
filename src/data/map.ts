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
  /**
   * Radius, bis zu dem höhere Ausbaustufen in Breite und Tiefe wachsen (ohne Angabe bleibt es bei `size`). Nachbarn halten schon
   * diesen Abstand ein; Winkel und Radius der ersten Stufe ändern sich nie, Spielstände bleiben also gültig. Größe je Stufe: `slotSize`.
   */
  grow?: number;
  /** Um so viele Meter rückt die Mitte bis zur vollen Größe von der Stadtmitte weg, wenn innen ein Nachbar im Weg steht. Abstand je Stufe: `slotRadius`. */
  shift?: number;
  /** Freier Platz (Meter) rund um den Fußabdruck, in dem kein anderes Gebäude steht (Gotteshäuser, Phase 6.5.5). */
  free?: number;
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
  { id: 'kern', name: 'Kern', inner: 0, outer: 68 },
  { id: 'stadt', name: 'Stadt', inner: 68, outer: 160 },
  { id: 'ring', name: 'Ring', inner: 160, outer: 265 },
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
  { id: 'k_hall', ring: 'kern', sector: 'kern', angle: 0, radius: 0, size: 12, name: 'Hauptgebäude', age: 1, model: 'hall' },
  { id: 's_scribe', ring: 'kern', sector: 'kern', angle: 296.3, radius: 26, size: 4, name: 'Schreiber', node: 'scribe', age: 3, model: 'library' },
  { id: 'k_library', ring: 'kern', sector: 'kern', angle: 45, radius: 22.2, size: 6.5, name: 'Bibliothek', node: 'library', age: 3, model: 'library' },
  { id: 's_shrine', ring: 'kern', sector: 'kern', angle: 23.5, radius: 39, size: 2.5, free: 2.5, name: 'Schrein', node: 'shrine', age: 4, model: 'temple' },
  { id: 'k_temple', ring: 'kern', sector: 'kern', angle: 134.5, radius: 36.3, size: 7, free: 5, name: 'Tempel', node: 'temple', age: 4, model: 'temple' },
  { id: 'k_fire', ring: 'kern', sector: 'kern', angle: 226.2, radius: 15.1, size: 2.5, name: 'Lagerfeuer', node: 'campfire', age: 1, model: 'campfire' },
  { id: 'k_house1', ring: 'kern', sector: 'kern', angle: 225.7, radius: 24.9, size: 4, name: 'Wohnhaus', node: 'house', age: 1, model: 'house' },
  { id: 'k_townhall', ring: 'kern', sector: 'kern', angle: 211.2, radius: 39.1, size: 7, name: 'Rathaus', node: 'b_townhall', age: 1, model: 'house' },
  { id: 'k_ancestor', ring: 'kern', sector: 'kern', angle: 315, radius: 15, size: 3, grow: 4.2, shift: 1.2, name: 'Ahnenfeuer', node: 'ancestorfire', age: 2, model: 'ancestorfire' },
  { id: 'k_workshop', ring: 'kern', sector: 'kern', angle: 337.8, radius: 40, size: 5, name: 'Werkstatt', node: 'b_workshop', age: 4, model: 'workshop' },
  { id: 'k_university', ring: 'kern', sector: 'kern', angle: 315, radius: 55, size: 7, name: 'Lyzeum', node: 'university', age: 4, model: 'library' },
  { id: 'k_priests', ring: 'kern', sector: 'kern', angle: 48.3, radius: 39, size: 5, free: 2, name: 'Priesterhaus', node: 'priests', age: 4, model: 'temple', aka: ['Priester'] },
  { id: 'k_pilgrims', ring: 'kern', sector: 'kern', angle: 71, radius: 39, size: 3.5, name: 'Pilgerweg', node: 'pilgrims', age: 4 },
  { id: 'k_siege', ring: 'kern', sector: 'kern', angle: 45, radius: 55.3, size: 6, name: 'Belagerungswerkstatt', planned: 'siegeworks', age: 5 },
  { id: 'k_observatory', ring: 'kern', sector: 'kern', angle: 120.7, radius: 56.3, size: 5.5, name: 'Sternwarte', planned: 'observatory', age: 6 },
  { id: 'k_res1', ring: 'kern', sector: 'kern', angle: 149.7, radius: 56.3, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 'k_barracks', ring: 'kern', sector: 'kern', angle: 239.8, radius: 39.1, size: 7, name: 'Kaserne', node: 'b_barracks', age: 1, model: 'barracks' },
  { id: 'k_range', ring: 'kern', sector: 'kern', angle: 203.7, radius: 55.4, size: 5.5, name: 'Schießhaus', node: 'b_range', age: 1, model: 'range' },
  { id: 'k_camp', ring: 'kern', sector: 'kern', angle: 226.1, radius: 55.4, size: 6, name: 'Lager der Krieger', node: 'b_camp', age: 1, model: 'workshop' },
  { id: 'k_hospital', ring: 'kern', sector: 'kern', angle: 248, radius: 55.4, size: 5, grow: 7.5, name: 'Heilerhütte', node: 'b_hospital', age: 2, model: 'hospital' },
  { id: 's_warehouse', ring: 'kern', sector: 'kern', angle: 324.6, radius: 26, size: 6, grow: 7.2, shift: 1.2, name: 'Lagerhaus', node: 'b_warehouse', age: 2, model: 'store' },
  { id: 'k_stable', ring: 'kern', sector: 'kern', angle: 295.1, radius: 40, size: 6, name: 'Stall', node: 'b_stable', age: 3, model: 'stable' },
  { id: 'k_smithy', ring: 'kern', sector: 'kern', angle: 317.2, radius: 40, size: 5, name: 'Kriegsschmiede', node: 'b_smithy', age: 4, model: 'smithy' },
  // ── Stadt · Stein & Baustoffe (0–45°)
  { id: 's_stonestore', ring: 'stadt', sector: 'stein', angle: 9.7, radius: 81.4, size: 5, name: 'Steinlager', node: 'stonestore', age: 1, model: 'store' },
  { id: 's_marblestore', ring: 'stadt', sector: 'stein', angle: 18.6, radius: 81.4, size: 5, name: 'Marmorlager', node: 'marblestore', age: 4, model: 'store' },
  { id: 's_stein_res1', ring: 'stadt', sector: 'stein', angle: 27.5, radius: 81.4, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_mason', ring: 'stadt', sector: 'stein', angle: 36, radius: 81.4, size: 4.5, grow: 7.4, shift: 2.5, name: 'Steinmetz', node: 'mason', age: 2, model: 'mason' },
  { id: 's_brickkiln', ring: 'stadt', sector: 'stein', angle: 8.3, radius: 100.2, size: 4.5, grow: 6.7, name: 'Brennofen', node: 'brickkiln', age: 2, model: 'brickkiln' },
  { id: 's_pottery', ring: 'stadt', sector: 'stein', angle: 15.6, radius: 100.2, size: 4, grow: 6, name: 'Töpferei', node: 'potworks', age: 2, model: 'pottery' },
  { id: 's_polisher', ring: 'stadt', sector: 'stein', angle: 22.6, radius: 100.2, size: 4, name: 'Steinschleiferei', node: 'polisher', age: 4 },
  { id: 's_limekiln', ring: 'stadt', sector: 'stein', angle: 30, radius: 100.2, size: 4.5, name: 'Kalkofen', node: 'limekiln', age: 5 },
  { id: 's_mortar', ring: 'stadt', sector: 'stein', angle: 37.3, radius: 100.2, size: 4, name: 'Mörtelmischer', node: 'mortarmixer', age: 5 },
  { id: 's_glass', ring: 'stadt', sector: 'stein', angle: 7.9, radius: 121.4, size: 5.5, name: 'Glashütte', node: 'glassworks', age: 6 },
  { id: 's_lens', ring: 'stadt', sector: 'stein', angle: 14.6, radius: 121.4, size: 4, name: 'Schleiferei', node: 'lensgrinder', age: 6 },
  { id: 's_theater', ring: 'stadt', sector: 'stein', angle: 22.3, radius: 121.4, size: 7.5, name: 'Theater', node: 'theater', age: 4 },
  { id: 's_artists', ring: 'stadt', sector: 'stein', angle: 30.1, radius: 121.4, size: 4.5, name: 'Bildhauer', node: 'artists', age: 4 },
  { id: 's_schools', ring: 'stadt', sector: 'stein', angle: 37.1, radius: 121.4, size: 5.5, name: 'Volksbildung', node: 'schools', age: 4 },
  { id: 's_festivals', ring: 'stadt', sector: 'stein', angle: 15.7, radius: 144.2, size: 6, name: 'Festplatz', node: 'festivals', age: 4 },
  { id: 's_runes', ring: 'stadt', sector: 'stein', angle: 30.5, radius: 144.2, size: 4.5, name: 'Runenwerkstatt', planned: 'runeworks', age: 10 },
  // ── Stadt · Erz & Schmelze (45–90°)
  { id: 's_metalstore', ring: 'stadt', sector: 'erz', angle: 56.5, radius: 78.3, size: 5, name: 'Metalllager', node: 'metalstore', age: 3, model: 'store' },
  { id: 's_steelstore', ring: 'stadt', sector: 'erz', angle: 67.5, radius: 78.3, size: 5.5, name: 'Stahllager', node: 'steelstore', age: 5, model: 'store' },
  // Runde 3, Phase 6: Reserveplatz für die Bleihütte genutzt (ID bleibt stabil)
  { id: 's_erz_res1', ring: 'stadt', sector: 'erz', angle: 78.5, radius: 78.3, size: 5, name: 'Bleihütte', node: 'leadsmelter', age: 4, model: 'smelter' },
  { id: 's_smelter', ring: 'stadt', sector: 'erz', angle: 54.4, radius: 91.3, size: 5, name: 'Schmelze', node: 'smelter', age: 3, model: 'smelter' },
  { id: 's_foundry', ring: 'stadt', sector: 'erz', angle: 63.3, radius: 91.3, size: 5.5, name: 'Gießerei', node: 'foundry', age: 3, model: 'smelter' },
  { id: 's_bellfoundry', ring: 'stadt', sector: 'erz', angle: 72.6, radius: 91.3, size: 5.5, name: 'Glockengießerei', node: 'bellfoundry', age: 5 },
  { id: 's_banesmith', ring: 'stadt', sector: 'erz', angle: 81.3, radius: 91.3, size: 4.5, name: 'Bannschmiede', planned: 'banesmith', age: 10 },
  { id: 's_wire', ring: 'stadt', sector: 'erz', angle: 56.6, radius: 105.3, size: 6, name: 'Drahtzieherei', planned: 'wiredrawing', age: 8 },
  { id: 's_cable', ring: 'stadt', sector: 'erz', angle: 67.9, radius: 105.3, size: 6.5, name: 'Kabelwerk', planned: 'cableworks', age: 8 },
  { id: 's_crystal', ring: 'stadt', sector: 'erz', angle: 78.9, radius: 105.3, size: 5.5, name: 'Kristallzüchterei', planned: 'crystalfarm', age: 10 },
  { id: 's_sanctum', ring: 'stadt', sector: 'erz', angle: 57.8, radius: 125.8, size: 8, free: 4, name: 'Kathedrale', planned: 'sanctum', age: 10 },
  { id: 's_electro', ring: 'stadt', sector: 'erz', angle: 67.8, radius: 125.8, size: 7, name: 'Elektrowerk', planned: 'electroworks', age: 8 },
  { id: 's_electronics', ring: 'stadt', sector: 'erz', angle: 75.5, radius: 125.8, size: 7, name: 'Elektronikwerk', planned: 'electronicsworks', age: 8 },
  { id: 's_optics', ring: 'stadt', sector: 'erz', angle: 82.7, radius: 125.8, size: 6, name: 'Optikwerk', planned: 'opticsworks', age: 9 },
  { id: 's_battery', ring: 'stadt', sector: 'erz', angle: 60.9, radius: 146.8, size: 7, name: 'Akkufabrik', planned: 'batteryworks', age: 9 },
  { id: 's_erz_res3', ring: 'stadt', sector: 'erz', angle: 75.6, radius: 146.8, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Eisen, Gold & Maschinen (90–135°)
  { id: 's_treasury', ring: 'stadt', sector: 'eisen', angle: 100, radius: 81.1, size: 5, name: 'Schatzkammer', node: 'treasury', age: 4, model: 'store' },
  { id: 's_toolstore', ring: 'stadt', sector: 'eisen', angle: 108.9, radius: 81.1, size: 4.5, name: 'Werkzeuglager', node: 'toolstore', age: 1, model: 'store' },
  { id: 's_eisen_res1', ring: 'stadt', sector: 'eisen', angle: 117.8, radius: 81.1, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_bloomery', ring: 'stadt', sector: 'eisen', angle: 126.4, radius: 81.1, size: 4, name: 'Rennofen', node: 'bloomery', age: 4, model: 'smelter' },
  { id: 's_forge', ring: 'stadt', sector: 'eisen', angle: 99, radius: 100.1, size: 4.5, name: 'Schmiede', node: 'forge', age: 4, model: 'smithy' },
  { id: 's_toolsmith', ring: 'stadt', sector: 'eisen', angle: 107.3, radius: 100.1, size: 4.5, name: 'Zeugschmiede', node: 'toolsmith', age: 4 },
  { id: 's_steelworks', ring: 'stadt', sector: 'eisen', angle: 116.2, radius: 100.1, size: 5.5, name: 'Stahlschmiede', node: 'steelworks', age: 5 },
  { id: 's_mint', ring: 'stadt', sector: 'eisen', angle: 125.4, radius: 100.1, size: 5, name: 'Münzprägung', node: 'mint', age: 4, model: 'mint' },
  { id: 's_blastfurnace', ring: 'stadt', sector: 'eisen', angle: 99.9, radius: 121.6, size: 7.5, name: 'Hochofen', node: 'blastfurnace', age: 6 },
  { id: 's_hammer', ring: 'stadt', sector: 'eisen', angle: 108.3, radius: 121.6, size: 5.5, name: 'Hammerwerk', node: 'hammerworks', age: 5, aka: ['Schmiede am Wasserrad'] },
  { id: 's_cartwright', ring: 'stadt', sector: 'eisen', angle: 115.3, radius: 121.6, size: 4.5, name: 'Wagnerei', node: 'cartwright', age: 4, model: 'workshop' },
  { id: 's_roads', ring: 'stadt', sector: 'eisen', angle: 121.6, radius: 121.6, size: 4, name: 'Wegebau', node: 'roadworks', age: 4, model: 'stonepile' },
  { id: 's_conveyor', ring: 'stadt', sector: 'eisen', angle: 127.9, radius: 121.6, size: 4.5, name: 'Förderband', node: 'conveyor', age: 7 },
  { id: 's_depotstore', ring: 'stadt', sector: 'eisen', angle: 101.7, radius: 144.1, size: 6, name: 'Depot', node: 'depotstore', age: 7, model: 'store' },
  { id: 's_scrap', ring: 'stadt', sector: 'eisen', angle: 113.1, radius: 144.1, size: 6.5, name: 'Recyclinganlage', planned: 'recycling', age: 9 },
  { id: 's_eisen_res2', ring: 'stadt', sector: 'eisen', angle: 124.1, radius: 144.1, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Waffen & Pulver (135–180°)
  { id: 's_armorystore', ring: 'stadt', sector: 'waffen', angle: 145.2, radius: 82.3, size: 5, name: 'Waffenkammer', node: 'armory_store', age: 1, model: 'store' },
  { id: 's_magazine', ring: 'stadt', sector: 'waffen', angle: 154.7, radius: 82.3, size: 5, name: 'Pulvermagazin', node: 'magazinestore', age: 6, model: 'store' },
  { id: 's_waffen_res1', ring: 'stadt', sector: 'waffen', angle: 164.1, radius: 82.3, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_workbench', ring: 'stadt', sector: 'waffen', angle: 172.2, radius: 82.3, size: 3, name: 'Werkplatz', node: 'workbench', age: 1, model: 'workbench' },
  { id: 's_tipmaker', ring: 'stadt', sector: 'waffen', angle: 142.2, radius: 102.8, size: 3.5, grow: 6, name: 'Spitzenmacher', node: 'tipmaker', age: 2, model: 'workshop' },
  { id: 's_bowyer', ring: 'stadt', sector: 'waffen', angle: 149.1, radius: 102.8, size: 4, name: 'Bogenbauer', node: 'bowyer', age: 3, model: 'workshop' },
  { id: 's_armorer', ring: 'stadt', sector: 'waffen', angle: 156.2, radius: 102.8, size: 4, grow: 6.6, name: 'Rüstmacher', node: 'armorer', age: 2, model: 'armorer' },
  { id: 's_weaponsmith', ring: 'stadt', sector: 'waffen', angle: 163.6, radius: 102.8, size: 4.5, name: 'Waffenschmiede', node: 'weaponsmith', age: 4 },
  { id: 's_plater', ring: 'stadt', sector: 'waffen', angle: 171.3, radius: 102.8, size: 4.5, name: 'Plattnerei', node: 'platery', age: 5 },
  { id: 's_longbow', ring: 'stadt', sector: 'waffen', angle: 141.9, radius: 124.8, size: 4, name: 'Bogner', node: 'bowmaker', age: 5 },
  { id: 's_saltpeter', ring: 'stadt', sector: 'waffen', angle: 148.8, radius: 124.8, size: 5, name: 'Salpetersiederei', node: 'saltpeterworks', age: 6 },
  { id: 's_powdermill', ring: 'stadt', sector: 'waffen', angle: 156.3, radius: 124.8, size: 5.5, name: 'Pulvermühle', node: 'powdermill', age: 6 },
  { id: 's_cannonfoundry', ring: 'stadt', sector: 'waffen', angle: 164.6, radius: 124.8, size: 6.5, name: 'Kanonengießerei', node: 'cannonfoundry', age: 6 },
  { id: 's_gunsmith', ring: 'stadt', sector: 'waffen', angle: 172.4, radius: 124.8, size: 4.5, name: 'Büchsenmacherei', node: 'gunsmith', age: 6 },
  { id: 's_fletcher', ring: 'stadt', sector: 'waffen', angle: 157.4, radius: 145.8, size: 3.5, name: 'Pfeilmacher', node: 'fletcher', age: 3, model: 'workshop' },
  // ── Stadt · Nahrung (180–225°)
  { id: 's_granary', ring: 'stadt', sector: 'nahrung', angle: 190.2, radius: 85.6, size: 4.5, name: 'Vorratsgrube', node: 'granary', age: 1, model: 'granary', aka: ['Nahrungslager', 'Speicher'] },
  { id: 's_coldstore', ring: 'stadt', sector: 'nahrung', angle: 200.3, radius: 85.6, size: 6, name: 'Kühlhaus', planned: 'coldstore', age: 8 },
  { id: 's_nahrung_res1', ring: 'stadt', sector: 'nahrung', angle: 210.8, radius: 85.6, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_well', ring: 'stadt', sector: 'nahrung', angle: 218.5, radius: 85.6, size: 2.8, grow: 5.2, name: 'Brunnen', node: 'well', age: 2, model: 'well' },
  { id: 's_oven', ring: 'stadt', sector: 'nahrung', angle: 186.7, radius: 113.3, size: 3, grow: 6, name: 'Steinofen', node: 'oven', age: 2, model: 'oven' },
  { id: 's_pickling', ring: 'stadt', sector: 'nahrung', angle: 193.1, radius: 113.3, size: 4, name: 'Pökelei', node: 'pickling', age: 3, model: 'granary' },
  { id: 's_saltworks', ring: 'stadt', sector: 'nahrung', angle: 200.5, radius: 113.3, size: 5, name: 'Salzsiederei', node: 'saltworks', age: 3, model: 'brickkiln' },
  { id: 's_mill', ring: 'stadt', sector: 'nahrung', angle: 208.9, radius: 113.3, size: 6, name: 'Mühle', node: 'mill', age: 4, model: 'windmill' },
  { id: 's_bakery', ring: 'stadt', sector: 'nahrung', angle: 217.1, radius: 113.3, size: 4.5, name: 'Bäckerei', node: 'bakery', age: 4, model: 'oven' },
  { id: 's_brewery', ring: 'stadt', sector: 'nahrung', angle: 188.1, radius: 141, size: 6, name: 'Brauerei', planned: 'brewery', age: 6 },
  { id: 's_potash', ring: 'stadt', sector: 'nahrung', angle: 194.8, radius: 141, size: 4.5, name: 'Siederei', node: 'potashworks', age: 4, model: 'charcoal' },
  { id: 's_apothecary', ring: 'stadt', sector: 'nahrung', angle: 200.8, radius: 141, size: 4, name: 'Apotheke', planned: 'apothecary', age: 5 },
  { id: 's_alchemy', ring: 'stadt', sector: 'nahrung', angle: 206.7, radius: 141, size: 4.5, name: 'Alchemistenlabor', planned: 'alchemylab', age: 10 },
  { id: 's_shadow', ring: 'stadt', sector: 'nahrung', angle: 212.9, radius: 141, size: 4.5, name: 'Schattenkessel', planned: 'shadowcauldron', age: 10 },
  { id: 's_smokehouse', ring: 'stadt', sector: 'nahrung', angle: 218.8, radius: 141, size: 4, name: 'Räucherei', node: 'smokehouse', age: 4, model: 'oven' },
  // ── Stadt · Vieh & Felder (225–270°)
  { id: 's_barn', ring: 'stadt', sector: 'vieh', angle: 237.2, radius: 81.4, size: 6, name: 'Scheune', node: 'barn', age: 3, model: 'store' },
  { id: 's_tankstore', ring: 'stadt', sector: 'vieh', angle: 248.6, radius: 81.4, size: 6, name: 'Tanklager', node: 'tankstore', age: 8, model: 'store' },
  { id: 's_vieh_res1', ring: 'stadt', sector: 'vieh', angle: 259.2, radius: 81.4, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_tannery', ring: 'stadt', sector: 'vieh', angle: 233.5, radius: 101.7, size: 4.5, grow: 7, name: 'Gerberei', node: 'tannery', age: 2, model: 'tannery' },
  { id: 's_lightchamber', ring: 'stadt', sector: 'vieh', angle: 241.7, radius: 101.7, size: 5, name: 'Lichtkammer', planned: 'lightchamber', age: 10 },
  { id: 's_academy', ring: 'stadt', sector: 'vieh', angle: 251.3, radius: 101.7, size: 7, name: 'Akademie', planned: 'academy', age: 10 },
  { id: 's_vieh_res2', ring: 'stadt', sector: 'vieh', angle: 260.9, radius: 101.7, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_elders', ring: 'stadt', sector: 'vieh', angle: 233, radius: 122.9, size: 6, name: 'Ältestenrat', planned: 'elderscouncil', age: 10 },
  { id: 's_ritual', ring: 'stadt', sector: 'vieh', angle: 240, radius: 122.9, size: 5, name: 'Ritualkreis', planned: 'ritualcircle', age: 10 },
  { id: 's_cleanstore', ring: 'stadt', sector: 'vieh', angle: 246.8, radius: 122.9, size: 5.5, name: 'Reinlager', node: 'cleanstore', age: 9, model: 'store' },
  { id: 's_vieh_res3', ring: 'stadt', sector: 'vieh', angle: 253.6, radius: 122.9, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_rocketfuel', ring: 'stadt', sector: 'vieh', angle: 261.1, radius: 122.9, size: 7, name: 'Treibstoffwerk', planned: 'rocketfuel', age: 9 },
  { id: 's_hellmaw', ring: 'stadt', sector: 'vieh', angle: 241.7, radius: 144.2, size: 7, name: 'Höllenschlund', planned: 'hellmaw', age: 10 },
  { id: 'l_ley3', ring: 'stadt', sector: 'vieh', angle: 256.4, radius: 144.2, size: 3, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  // ── Stadt · Fasern, Stoffe & Fluss (270–315°)
  { id: 's_reedstore', ring: 'stadt', sector: 'textil', angle: 279.3, radius: 80.2, size: 4.5, name: 'Schilflager', node: 'reedstore', age: 1, model: 'store' },
  { id: 's_textil_res1', ring: 'stadt', sector: 'textil', angle: 288.1, radius: 80.2, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_decay', ring: 'stadt', sector: 'textil', angle: 296.6, radius: 80.2, size: 4, name: 'Verfallsgrube', planned: 'decaypit', age: 10 },
  { id: 's_ropery', ring: 'stadt', sector: 'textil', angle: 305, radius: 80.2, size: 5, grow: 7.3, name: 'Seilerei', node: 'ropery', age: 2, model: 'weaver' },
  { id: 's_weaver', ring: 'stadt', sector: 'textil', angle: 279.6, radius: 96.9, size: 5, name: 'Weberei', node: 'weaver', age: 3, model: 'weaver' },
  { id: 's_linen', ring: 'stadt', sector: 'textil', angle: 288, radius: 96.9, size: 4, name: 'Webstube', node: 'linenweaver', age: 3, model: 'weaver' },
  { id: 's_textil_res2', ring: 'stadt', sector: 'textil', angle: 296.4, radius: 96.9, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_fulling', ring: 'stadt', sector: 'textil', angle: 305.4, radius: 96.9, size: 5, name: 'Walkmühle', node: 'fullingmill', age: 5 },
  { id: 's_dyeworks', ring: 'stadt', sector: 'textil', angle: 277.2, radius: 121.7, size: 5, name: 'Färberei', node: 'dyeworks', age: 5 },
  { id: 's_parchment', ring: 'stadt', sector: 'textil', angle: 283.5, radius: 121.7, size: 4, name: 'Pergamenterei', planned: 'parchmentworks', age: 5 },
  { id: 's_textil_res3', ring: 'stadt', sector: 'textil', angle: 289.7, radius: 121.7, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_monastery', ring: 'stadt', sector: 'textil', angle: 300.2, radius: 121.7, size: 8, free: 5, name: 'Kloster mit Skriptorium', planned: 'monastery', age: 5, aka: ['Skriptorium'] },
  { id: 's_printer', ring: 'stadt', sector: 'textil', angle: 281.5, radius: 146.4, size: 5, name: 'Druckerei', node: 'printer', age: 6 },
  { id: 's_pumpworks', ring: 'stadt', sector: 'textil', angle: 292.5, radius: 146.4, size: 5, name: 'Pumpwerk', node: 'pumpworks', age: 6 },
  { id: 's_textil_res4', ring: 'stadt', sector: 'textil', angle: 303.5, radius: 146.4, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Stadt · Holz & Forst (315–360°)
  { id: 's_woodstore', ring: 'stadt', sector: 'holz', angle: 326.9, radius: 81.3, size: 5, name: 'Holzlager', node: 'woodstore', age: 1, model: 'store' },
  { id: 's_holz_res1', ring: 'stadt', sector: 'holz', angle: 338, radius: 81.3, size: 5, reserve: true, name: 'Reserve', age: 0 },
  { id: 's_charcoal', ring: 'stadt', sector: 'holz', angle: 348.8, radius: 81.3, size: 4.5, grow: 8, name: 'Köhlerei', node: 'charcoal', age: 2, model: 'charcoal', aka: ['Köhlerei ab L3'] },
  { id: 's_sawmill', ring: 'stadt', sector: 'holz', angle: 325, radius: 101.3, size: 6, grow: 9.4, name: 'Sägewerk', node: 'sawmill', age: 2, model: 'sawmill', aka: ['Spaltplatz'] },
  { id: 's_platemill', ring: 'stadt', sector: 'holz', angle: 334.4, radius: 101.3, size: 6, name: 'Plattenwerk', node: 'platemill', age: 3, model: 'sawmill' },
  { id: 's_glue', ring: 'stadt', sector: 'holz', angle: 342.6, radius: 101.3, size: 4, name: 'Leimsiederei', node: 'glueworks', age: 5 },
  { id: 's_carpentry', ring: 'stadt', sector: 'holz', angle: 350.6, radius: 101.3, size: 5.5, name: 'Zimmerei', node: 'joiner', age: 5, aka: ['Zimmerei am Fluss-Knoten'] },
  { id: 's_pitch', ring: 'stadt', sector: 'holz', angle: 322.6, radius: 121.8, size: 4, name: 'Pechsiederei', node: 'pitchworks', age: 5 },
  { id: 's_cooper', ring: 'stadt', sector: 'holz', angle: 329.6, radius: 121.8, size: 4, name: 'Böttcherei', planned: 'cooperage', age: 5 },
  { id: 's_papermill', ring: 'stadt', sector: 'holz', angle: 337.4, radius: 121.8, size: 5.5, name: 'Papiermühle', node: 'papermill', age: 6 },
  { id: 's_ink', ring: 'stadt', sector: 'holz', angle: 344.9, radius: 121.8, size: 3.5, name: 'Tintenküche', node: 'inkworks', age: 6 },
  { id: 's_artifact', ring: 'stadt', sector: 'holz', angle: 352, radius: 121.8, size: 4.5, name: 'Artefaktschmiede', planned: 'artifactsmith', age: 10 },
  { id: 's_golem', ring: 'stadt', sector: 'holz', angle: 330.9, radius: 143.3, size: 7, name: 'Golemwerk', planned: 'golemworks', age: 10 },
  { id: 's_holz_res2', ring: 'stadt', sector: 'holz', angle: 345.7, radius: 143.3, size: 5, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Stein & Baustoffe (0–45°)
  { id: 'r_stones', ring: 'ring', sector: 'stein', angle: 5.4, radius: 178.5, size: 6, grow: 8.4, name: 'Steinsammler', node: 'stonecollector', age: 1, model: 'stonepile' },
  { id: 'r_quarry', ring: 'ring', sector: 'stein', angle: 11.8, radius: 178.5, size: 11.5, name: 'Steinbruch', node: 'quarry', age: 2, model: 'quarry' },
  { id: 'r_clay', ring: 'ring', sector: 'stein', angle: 18.8, radius: 178.5, size: 9.5, grow: 11.6, shift: 7.5, name: 'Lehmgrube', node: 'claypit', age: 2, model: 'claypit' },
  { id: 'r_marble', ring: 'ring', sector: 'stein', angle: 25.8, radius: 178.5, size: 10, name: 'Marmorbruch', node: 'marblequarry', age: 4 },
  { id: 'r_sand', ring: 'ring', sector: 'stein', angle: 32.9, radius: 178.5, size: 8, name: 'Sandgrube', node: 'sandpit', age: 5 },
  { id: 'r_gravel', ring: 'ring', sector: 'stein', angle: 38.9, radius: 178.5, size: 7, name: 'Steinbrecher', planned: 'gravelcrusher', age: 7 },
  { id: 'r_pyramid', ring: 'ring', sector: 'stein', angle: 9.6, radius: 211.8, size: 19.5, name: 'Pyramide', node: 'w_pyramid', age: 4 },
  { id: 'r_cement', ring: 'ring', sector: 'stein', angle: 17.6, radius: 211.8, size: 9, name: 'Zementwerk', planned: 'cementworks', age: 7 },
  { id: 'r_concrete', ring: 'ring', sector: 'stein', angle: 23.4, radius: 211.8, size: 6, name: 'Mischanlage', planned: 'mixingplant', age: 7 },
  { id: 'r_datacenter', ring: 'ring', sector: 'stein', angle: 29, radius: 211.8, size: 8, name: 'Rechenzentrum', planned: 'datacenter', age: 9 },
  { id: 'r_ailab', ring: 'ring', sector: 'stein', angle: 34.8, radius: 211.8, size: 7, name: 'KI-Labor', planned: 'ailab', age: 9 },
  { id: 'r_ethics', ring: 'ring', sector: 'stein', angle: 40, radius: 211.8, size: 5.5, name: 'Ethikrat', planned: 'ethicscouncil', age: 9 },
  { id: 'r_refinery', ring: 'ring', sector: 'stein', angle: 22.5, radius: 245.1, size: 10, name: 'Raffinerie', node: 'refinery', age: 8 },
  // ── Ring · Erz & Schmelze (45–90°)
  { id: 'r_copper', ring: 'ring', sector: 'erz', angle: 52, radius: 175.8, size: 9, name: 'Kupfermine', node: 'coppermine', age: 3, model: 'mine' },
  { id: 'r_tin', ring: 'ring', sector: 'erz', angle: 58.7, radius: 175.8, size: 9, name: 'Zinnmine', node: 'tinmine', age: 3, model: 'mine' },
  { id: 'r_lead', ring: 'ring', sector: 'erz', angle: 65.3, radius: 175.8, size: 9, name: 'Bleimine', node: 'leadmine', age: 4, model: 'mine' },
  { id: 'r_coal', ring: 'ring', sector: 'erz', angle: 72.3, radius: 175.8, size: 10, name: 'Kohlemine', node: 'coalpit', age: 6, model: 'mine' },
  { id: 'r_lithium', ring: 'ring', sector: 'erz', angle: 79.3, radius: 175.8, size: 9, name: 'Lithiummine', planned: 'lithiummine', age: 9 },
  { id: 'r_mana', ring: 'ring', sector: 'erz', angle: 84.9, radius: 175.8, size: 6, name: 'Manaquelle', planned: 'manaspring', age: 10 },
  { id: 'r_cathedral', ring: 'ring', sector: 'erz', angle: 59.1, radius: 211.8, size: 15, free: 8, name: 'Kathedrale (Wunder)', node: 'w_cathedral', age: 5 },
  { id: 'r_coke', ring: 'ring', sector: 'erz', angle: 69, radius: 211.8, size: 8, name: 'Kokerei', planned: 'cokery', age: 7 },
  { id: 'r_bessemer', ring: 'ring', sector: 'erz', angle: 75.5, radius: 211.8, size: 9, name: 'Bessemer-Werk', planned: 'bessemer', age: 7 },
  { id: 'r_rolling', ring: 'ring', sector: 'erz', angle: 82.5, radius: 211.8, size: 10, name: 'Walzwerk', planned: 'rollingmill', age: 7 },
  { id: 'r_powerplant', ring: 'ring', sector: 'erz', angle: 54.7, radius: 247.8, size: 15.5, name: 'Kraftwerk', node: 'powerplant', age: 8, aka: ['Kohlekraftwerk', 'Ölkraftwerk'] },
  { id: 'r_siliconworks', ring: 'ring', sector: 'erz', angle: 63.7, radius: 247.8, size: 8, name: 'Reinraum', node: 'siliconworks', age: 9 },
  { id: 'r_chipfab', ring: 'ring', sector: 'erz', angle: 72.5, radius: 247.8, size: 9, name: 'Chipfabrik', node: 'chipfab', age: 9 },
  { id: 'r_erz_res1', ring: 'ring', sector: 'erz', angle: 81.2, radius: 247.8, size: 8, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Eisen, Gold & Maschinen (90–135°)
  { id: 'r_iron', ring: 'ring', sector: 'eisen', angle: 97.2, radius: 186.8, size: 9, name: 'Eisenmine', node: 'ironmine', age: 4, model: 'mine' },
  { id: 'r_goldpan', ring: 'ring', sector: 'eisen', angle: 103.1, radius: 186.8, size: 6, name: 'Goldwäsche', node: 'goldpan', age: 4, model: 'goldpan' },
  { id: 'r_goldmine', ring: 'ring', sector: 'eisen', angle: 109, radius: 186.8, size: 9, name: 'Goldmine', node: 'goldmine', age: 4, model: 'mine' },
  { id: 'r_dome', ring: 'ring', sector: 'eisen', angle: 119.8, radius: 186.8, size: 14, free: 8, name: 'Dom (Wunder)', node: 'w_dome', age: 6 },
  { id: 'r_palace', ring: 'ring', sector: 'eisen', angle: 98.4, radius: 224.8, size: 14, name: 'Palast (Wunder)', node: 'w_palace', age: 7 },
  { id: 'r_stud', ring: 'ring', sector: 'eisen', angle: 105.2, radius: 224.8, size: 9, name: 'Gestüt', node: 'stud', age: 5 },
  { id: 'l_ley1', ring: 'ring', sector: 'eisen', angle: 109.4, radius: 224.8, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 'r_steam', ring: 'ring', sector: 'eisen', angle: 112.9, radius: 224.8, size: 6, name: 'Kessel', node: 'steamengine', age: 7 },
  { id: 'r_factory', ring: 'ring', sector: 'eisen', angle: 117.6, radius: 224.8, size: 9, name: 'Maschinenbau', node: 'factory', age: 7 },
  { id: 'r_locoworks', ring: 'ring', sector: 'eisen', angle: 123.4, radius: 224.8, size: 10, name: 'Lokwerk', planned: 'locoworks', age: 7 },
  { id: 'r_engines', ring: 'ring', sector: 'eisen', angle: 129.2, radius: 224.8, size: 9, name: 'Motorenwerk', planned: 'engineworks', age: 8 },
  { id: 'r_vehicles', ring: 'ring', sector: 'eisen', angle: 101.9, radius: 249.8, size: 9, name: 'Fahrzeugwerk', planned: 'vehicleworks', age: 8 },
  { id: 'r_robots', ring: 'ring', sector: 'eisen', angle: 113.5, radius: 249.8, size: 9, name: 'Roboterwerk', planned: 'robotworks', age: 9 },
  { id: 'r_nanolab', ring: 'ring', sector: 'eisen', angle: 124.5, radius: 249.8, size: 6, name: 'Nanolabor', planned: 'nanolab', age: 9 },
  // ── Ring · Waffen & Pulver (135–180°)
  { id: 'r_sulfur', ring: 'ring', sector: 'waffen', angle: 141.7, radius: 181.5, size: 8, name: 'Schwefelgrube', node: 'sulfurpit', age: 6 },
  { id: 'r_oilrig', ring: 'ring', sector: 'waffen', angle: 147.5, radius: 181.5, size: 6, name: 'Ölpumpe', node: 'oilrig', age: 8 },
  { id: 'l_ley2', ring: 'ring', sector: 'waffen', angle: 152, radius: 181.5, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 'r_tower', ring: 'ring', sector: 'waffen', angle: 159.1, radius: 181.5, size: 14, name: 'Turm der Winde (Wunder)', node: 'w_tower', age: 8 },
  { id: 'r_hellgate', ring: 'ring', sector: 'waffen', angle: 169.3, radius: 181.5, size: 14, name: 'Höllentor (Wunder)', planned: 'w_hellgate', age: 10 },
  { id: 'r_heavengate', ring: 'ring', sector: 'waffen', angle: 144, radius: 216.8, size: 14, name: 'Himmelspforte (Wunder)', planned: 'w_heavengate', age: 10 },
  { id: 'r_arms', ring: 'ring', sector: 'waffen', angle: 151.1, radius: 216.8, size: 8, name: 'Waffenfabrik', planned: 'armsfactory', age: 7 },
  { id: 'r_ammo', ring: 'ring', sector: 'waffen', angle: 156.6, radius: 216.8, size: 8, name: 'Munitionsfabrik', planned: 'ammofactory', age: 7 },
  { id: 'r_balloon', ring: 'ring', sector: 'waffen', angle: 162.7, radius: 216.8, size: 10, name: 'Ballonhalle', planned: 'balloonhall', age: 7 },
  { id: 'r_armorworks', ring: 'ring', sector: 'waffen', angle: 169, radius: 216.8, size: 9, name: 'Rüstungswerk', planned: 'armorworks', age: 9 },
  { id: 'r_drones', ring: 'ring', sector: 'waffen', angle: 174.6, radius: 216.8, size: 7, name: 'Drohnenwerk', planned: 'droneworks', age: 9 },
  { id: 'r_rockets', ring: 'ring', sector: 'waffen', angle: 150.3, radius: 247.1, size: 9, name: 'Raketenwerk', planned: 'rocketworks', age: 9 },
  { id: 'r_waffen_res3', ring: 'ring', sector: 'waffen', angle: 165.1, radius: 247.1, size: 8, reserve: true, name: 'Reserve', age: 0 },
  // ── Ring · Nahrung (180–225°)
  { id: 'r_hunt', ring: 'ring', sector: 'nahrung', angle: 188.6, radius: 178.5, size: 10, grow: 12.5, name: 'Jagdgrund', node: 'hunter', age: 1, model: 'hunt' },
  { id: 'r_bushes', ring: 'ring', sector: 'nahrung', angle: 196, radius: 178.5, size: 8, grow: 10.5, name: 'Sammelplatz', node: 'gatherer', age: 1, model: 'bushes' },
  { id: 'r_field', ring: 'ring', sector: 'nahrung', angle: 203.4, radius: 178.5, size: 10, grow: 12.2, name: 'Feld', node: 'field', age: 2, model: 'field' },
  { id: 'r_oats', ring: 'ring', sector: 'nahrung', angle: 211.4, radius: 178.5, size: 10, name: 'Haferfeld', node: 'oatfield', age: 5 },
  { id: 'r_herbs', ring: 'ring', sector: 'nahrung', angle: 218.5, radius: 178.5, size: 7, name: 'Kräutergarten', planned: 'herbgarden', age: 10 },
  { id: 'r_elevator', ring: 'ring', sector: 'nahrung', angle: 189.2, radius: 211.8, size: 14, name: 'Weltraumlift (Wunder)', node: 'w_elevator', age: 9 },
  { id: 'r_cannery', ring: 'ring', sector: 'nahrung', angle: 196.3, radius: 211.8, size: 8, name: 'Konservenfabrik', planned: 'cannery', age: 7 },
  { id: 'r_chemfactory', ring: 'ring', sector: 'nahrung', angle: 202, radius: 211.8, size: 9, name: 'Chemiefabrik', planned: 'chemfactory', age: 7 },
  { id: 'r_chemworks', ring: 'ring', sector: 'nahrung', angle: 208, radius: 211.8, size: 9, name: 'Chemiewerk', planned: 'chemworks', age: 8 },
  { id: 'r_pharma', ring: 'ring', sector: 'nahrung', angle: 213.8, radius: 211.8, size: 8, name: 'Pharmawerk', planned: 'pharmaworks', age: 8 },
  { id: 'r_tires', ring: 'ring', sector: 'nahrung', angle: 219.2, radius: 211.8, size: 8, name: 'Reifenwerk', planned: 'tireworks', age: 8 },
  { id: 'r_solar', ring: 'ring', sector: 'nahrung', angle: 194.7, radius: 245.1, size: 8, name: 'Solarwerk', planned: 'solarworks', age: 9 },
  { id: 'r_fusion', ring: 'ring', sector: 'nahrung', angle: 209.5, radius: 245.1, size: 10, name: 'Fusionsreaktor', node: 'fusion', age: 9 },
  // ── Ring · Vieh & Felder (225–270°)
  { id: 'r_pen', ring: 'ring', sector: 'vieh', angle: 233.4, radius: 174.8, size: 11, grow: 13.6, name: 'Pferch', node: 'pen', age: 2, model: 'pen' },
  { id: 'r_cattle', ring: 'ring', sector: 'vieh', angle: 242.3, radius: 174.8, size: 10, name: 'Viehweide', node: 'cattle', age: 3, model: 'pasture' },
  { id: 'r_chickens', ring: 'ring', sector: 'vieh', angle: 251, radius: 174.8, size: 6, name: 'Hühnerhof', node: 'chickens', age: 3 },
  { id: 'r_shipyard', ring: 'ring', sector: 'vieh', angle: 254, radius: 193.9, size: 9, name: 'Werft', planned: 'shipyard', age: 6 },
  { id: 'r_oxen', ring: 'ring', sector: 'vieh', angle: 259.7, radius: 174.8, size: 10, name: 'Ochsenzucht', node: 'oxpasture', age: 3, model: 'pasture', aka: ['Weide'] },
  { id: 'f_wheel1', ring: 'ring', sector: 'vieh', angle: 258, radius: 205.5, size: 3, name: 'Wasserrad', node: 'waterwheel1', age: 4, model: 'waterwheel' },
  // ── Ring · Fasern, Stoffe & Fluss (270–315°)
  { id: 'r_pasture', ring: 'ring', sector: 'textil', angle: 279.9, radius: 174.8, size: 10, name: 'Schafhirte', node: 'shepherd', age: 3, model: 'pasture' },
  { id: 'r_flax', ring: 'ring', sector: 'textil', angle: 289.5, radius: 174.8, size: 10, name: 'Flachsfeld', node: 'flaxfield', age: 3, model: 'field' },
  { id: 'r_sheep', ring: 'ring', sector: 'textil', angle: 298.8, radius: 174.8, size: 9, name: 'Schäferei', node: 'sheepfarm', age: 5 },
  { id: 'r_reeds', ring: 'ring', sector: 'textil', angle: 284, radius: 195.9, size: 6, grow: 11, name: 'Schilfsammler', node: 'reedcutter', age: 1, model: 'reeds' },
  { id: 'r_fish', ring: 'ring', sector: 'textil', angle: 296, radius: 204.6, size: 4.5, grow: 9, name: 'Fischer', node: 'fisher', age: 2, model: 'dock' },
  { id: 'r_dyegarden', ring: 'ring', sector: 'textil', angle: 307, radius: 174.8, size: 7, name: 'Färbergarten', node: 'dyegarden', age: 5 },
  { id: 'f_wheel2', ring: 'ring', sector: 'vieh', angle: 265, radius: 204, size: 3, name: 'Wasserrad', node: 'waterwheel2', age: 4, model: 'waterwheel' },
  { id: 'f_wheel3', ring: 'ring', sector: 'textil', angle: 278, radius: 204.3, size: 3, name: 'Wasserrad', node: 'waterwheel3', age: 4, model: 'waterwheel' },
  { id: 'f_wheel4', ring: 'ring', sector: 'textil', angle: 290, radius: 209.2, size: 3, name: 'Wasserrad', node: 'waterwheel4', age: 4, model: 'waterwheel' },
  // ── Ring · Holz & Forst (315–360°)
  { id: 'r_lumber', ring: 'ring', sector: 'holz', angle: 325.6, radius: 211.8, size: 10, grow: 13.5, name: 'Holzfällerplatz', node: 'lumberjack', age: 1, model: 'lumbercamp' },
  { id: 'r_forest', ring: 'ring', sector: 'holz', angle: 335.6, radius: 211.8, size: 9, grow: 13, name: 'Förster', node: 'forester', age: 2, model: 'forester' },
  { id: 'l_ley4', ring: 'ring', sector: 'holz', angle: 344, radius: 211.8, size: 4, name: 'Ley-Brunnen', planned: 'leywell', age: 10 },
  { id: 's_windmill', ring: 'ring', sector: 'holz', angle: 351.6, radius: 211.8, size: 6, name: 'Windmühle', node: 'b_windmill', age: 5, model: 'windmill' },
];

// ── Mauern ─────────────────────────────────────────
/** `materials`: Baustoff je Stufe, wenn die Mauer nicht mit der Palisade beginnt (fehlt = `wallMaterials`). */
export interface MapWallDef { id: string; ring: MapRingId; radius: number; node?: string; planned?: string; age: number; materials?: WallMaterial[] }

/** Mauer 1 (innen) um den Kern, Mauer 2 um die Stadt, Mauer 3 um den Ring. Tore: `mapTowerRows[].gates` (Phase 6.5.5). */
export const mapWalls: MapWallDef[] = [
  { id: 'w_inner', ring: 'kern', radius: 67, node: 'd_wall', age: 1 },
  // Runde 3, Phase 8: mittlere Mauer ab der Bronzezeit (als Palisade, wenn alle 8 inneren Türme stehen), äußere ab Epoche 6
  { id: 'w_middle', ring: 'stadt', radius: 159, node: 'd_wall2', age: 3, materials: ['palisade', 'stone', 'castle', 'fortress', 'bastion', 'bunker', 'forcefield'] },
  { id: 'w_outer', ring: 'ring', radius: 264, node: 'd_wall3', age: 6, materials: ['fortress', 'star', 'bunker', 'forcefield'] },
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
export interface MapTowerRowDef {
  ring: MapRingId; radius: number; count: number; wall: string;
  /** Tore der Mauer (Winkel in Grad): dort führen Straßen hindurch, links und rechts davon stehen die Türme. */
  gates: number[];
}

/**
 * Turmplätze: innen 8, Mitte 12, außen 16 (SPIELDESIGN Abschnitt 9), je auf ihrer Mauer.
 * Phase 6.5.5 (Spieler, 17.12.): Kein Turm steht mehr im Tor. Die Kernmauer hat 4 Tore (Hauptstraßen), die äußeren Mauern
 * eines an jeder Straße; die Türme stehen links und rechts der Tore (Stadt: an den Diagonal-Toren nur rechts).
 */
export const mapTowerRows: MapTowerRowDef[] = [
  { ring: 'kern', radius: 67, count: 8, wall: 'w_inner', gates: [0, 90, 180, 270] },
  { ring: 'stadt', radius: 159, count: 12, wall: 'w_middle', gates: [0, 45, 90, 135, 180, 225, 270, 315] },
  { ring: 'ring', radius: 264, count: 16, wall: 'w_outer', gates: [0, 45, 90, 135, 180, 225, 270, 315] },
];

/** Abstand (Meter) von der Tormitte zum Turm daneben. */
export const TOWER_GATE_DIST = 5;
/** Halbe Breite einer Toröffnung in der Mauer (Meter). */
export const GATE_HALF = 3.2;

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

/**
 * Lage der Türme (Turm n = Platz `t_<ring>_<n>`), neben den Toren; Karte und Kampf (Abdeckung der Seiten) nutzen sie.
 * Jeder Turm bekommt in Bau-Reihenfolge den freien Platz neben einem Tor, der seinem gleichmäßigen Winkel aus
 * `towerAngles` am nächsten liegt – Turm 1 steht also neben dem Südtor, Turm 2 neben dem Nordtor.
 */
export function towerMapAngles(row: MapTowerRowDef): number[] {
  const d = (TOWER_GATE_DIST / row.radius) * (180 / Math.PI);
  const norm = (a: number) => Math.round((((a % 360) + 360) % 360) * 10) / 10;
  let spots = row.gates.flatMap((g) => [norm(g - d), norm(g + d)]);
  // Zu wenige Türme für zwei je Tor: an den Diagonal-Toren nur der rechte
  for (const g of row.gates) if (spots.length > row.count && g % 90 !== 0) spots = spots.filter((a) => a !== norm(g - d));
  const dist = (a: number, b: number) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  const free = [...spots];
  return towerAngles(row.count).map((target) => {
    let best = 0;
    for (let i = 1; i < free.length; i++) if (dist(free[i], target) < dist(free[best], target)) best = i;
    return free.splice(best, 1)[0];
  });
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
  river: { points: [[200, 398.2], [222, 277.6], [238, 220.8], [255, 207.1], [270, 204.8], [285, 207.1], [300, 218.5], [314, 263.9], [330, 398.2]] as Array<[number, number]>, halfWidth: 4 },
  /**
   * Wald im Sektor Holz: so dicht, wie das Lager „Bäume“ gefüllt ist (schrumpft sichtbar ohne Förster).
   * Runde 3, Phase 2: Er ist der Knoten „Wald“ (`node`) – Landschaft statt Bauplatz.
   */
  forest: { from: 316, to: 359, inner: 160, outer: 258, resource: 'trees', maxTrees: 480, minShare: 0.08, node: 'forest' },
  /** Berge und Hänge hinter den Minen im Osten. */
  mountains: { from: 40, to: 150, inner: 267, height: 26 },
  /** Straßenachsen auf den Sektorgrenzen; die Torstraße im Süden ist breiter. Ab Epoche 4 gepflastert (Logistik), ab 7 mit Bahn. */
  roads: { axes: [0, 45, 90, 135, 180, 225, 270, 315], gate: 180, halfWidth: 1.1, gateHalfWidth: 1.7, pavedFrom: 4, railFrom: 7, railAxes: [0, 90] },
  /** Phase 6.5.5: Straßen, die durch die Tore der Kernmauer bis zum Platz vor dem Hauptgebäude führen. */
  kernRoads: [0, 90, 180, 270],
  /** Ley-Knoten: erst ab Epoche 10 zu sehen; auf ihnen stehen die Ley-Brunnen (Plätze l_ley1–4). */
  ley: { from: 10, slots: ['l_ley1', 'l_ley2', 'l_ley3', 'l_ley4'] },
};

export interface MapPlot {
  /** Platz, zu dem die Fläche gehört: Sie erscheint, sobald er bebaut ist, und ein Tipp darauf öffnet ihn. */
  slot: 'r_field' | 'r_pen' | 'r_oats' | 'r_sheep' | 'r_stud';
  kind: 'grain' | 'green' | 'plough' | 'paddock' | 'paddock2' | 'rye' | 'strips' | 'fallow' | 'oats' | 'cows' | 'cows2' | 'heath' | 'heath2' | 'horses' | 'horses2';
  angle: number; radius: number;
  /** Breite quer und Tiefe längs zur Kartenmitte, in Metern. */
  w: number; d: number;
  /** Sichtbar ab Epoche `from`; ab `until` steht hier ein späteres Gebäude, dann rückt die Fläche nach außen (neuer Eintrag). */
  from: number; until?: number;
}
/**
 * Äcker und Koppeln, die mit den Epochen zu Feld und Pferch dazukommen (Spieler, 22.12.: „immer größer und größer“, bis an den Kartenrand).
 * Landschaft wie der Wald, keine Bauplätze. Jede Land-Gruppe hängt Zeilen an; die Gesamtfläche wird nie kleiner (Test in tests/map.test.ts).
 */
export const mapPlots: MapPlot[] = [
  { slot: 'r_field', kind: 'grain', angle: 198.6, radius: 201.5, w: 26, d: 18, from: 3, until: 7 },
  { slot: 'r_field', kind: 'green', angle: 206.4, radius: 201.5, w: 26, d: 18, from: 3, until: 7 },
  { slot: 'r_field', kind: 'plough', angle: 202.5, radius: 222, w: 26, d: 18, from: 3, until: 7 },
  { slot: 'r_pen', kind: 'paddock', angle: 232, radius: 198.5, w: 24, d: 16, from: 3 },
  { slot: 'r_pen', kind: 'paddock2', angle: 239.3, radius: 195.4, w: 22, d: 16, from: 3 },
  // Mittelalter: Dreifelderwirtschaft bis über den Kartenrand hinaus, Hafer am Haferfeld, Weiden jenseits des Flusses, Heide, Pferdekoppeln
  { slot: 'r_field', kind: 'rye', angle: 192, radius: 284, w: 28, d: 20, from: 5 },
  { slot: 'r_field', kind: 'fallow', angle: 198.4, radius: 284, w: 28, d: 20, from: 5 },
  { slot: 'r_field', kind: 'strips', angle: 204.8, radius: 284, w: 28, d: 20, from: 5 },
  { slot: 'r_oats', kind: 'oats', angle: 197, radius: 246, w: 26, d: 20, from: 5, until: 9 },
  { slot: 'r_oats', kind: 'oats', angle: 204, radius: 246, w: 26, d: 20, from: 5, until: 9 },
  { slot: 'r_pen', kind: 'cows', angle: 241.6, radius: 247, w: 32, d: 20, from: 5 },
  { slot: 'r_pen', kind: 'cows2', angle: 249.8, radius: 247, w: 32, d: 20, from: 5 },
  { slot: 'r_sheep', kind: 'heath', angle: 283, radius: 245, w: 30, d: 22, from: 5 },
  { slot: 'r_sheep', kind: 'heath2', angle: 291, radius: 245, w: 30, d: 22, from: 5 },
  { slot: 'r_stud', kind: 'horses', angle: 97, radius: 227, w: 30, d: 24, from: 5, until: 7 },
  { slot: 'r_stud', kind: 'horses2', angle: 107, radius: 248, w: 22, d: 16, from: 5 },
  // Ersatz für die drei alten Äcker (ab Epoche 7 stehen dort Fabriken) und für den Hafer (ab 9)
  { slot: 'r_field', kind: 'strips', angle: 192, radius: 307, w: 28, d: 20, from: 7 },
  { slot: 'r_field', kind: 'rye', angle: 197.9, radius: 307, w: 28, d: 20, from: 7 },
  { slot: 'r_field', kind: 'fallow', angle: 203.8, radius: 307, w: 28, d: 20, from: 7 },
  { slot: 'r_oats', kind: 'oats', angle: 192, radius: 330, w: 26, d: 20, from: 9 },
  { slot: 'r_oats', kind: 'oats', angle: 197.4, radius: 330, w: 26, d: 20, from: 9 },
];
export const plotsAt = (age: number): MapPlot[] => mapPlots.filter((p) => age >= p.from && !(p.until && age >= p.until));

/** Punkt der Karte in den Maßen einer Fläche: x quer, z zur Stadt hin. */
export function plotLocal(p: MapPlot, x: number, z: number): { x: number; z: number } {
  const c = polar(p.angle, p.radius), a = (-p.angle * Math.PI) / 180, dx = x - c.x, dz = z - c.z;
  return { x: dx * Math.cos(a) - dz * Math.sin(a), z: dx * Math.sin(a) + dz * Math.cos(a) };
}

/** Bis zu dieser Epoche wächst ein Platz (6 = Renaissance; spätere Epochen planen ihre Phasen). */
const GROW_AGE = 6;
/** Wie weit ein Platz in einer Ausbaustufe gewachsen ist: Stufe 1 = 0, die Stufe der Renaissance = 1. */
const grown = (age: number, tier: number): number => Math.min(1, Math.max(0, (tier - 1) / Math.max(1, GROW_AGE - age)));
/** Radius eines Platzes in einer Ausbaustufe: Stufe 1 = `size`, danach gleichmäßig bis `grow`. */
export const slotSize = (s: Pick<MapSlotDef, 'size' | 'grow' | 'age'>, tier = 1): number => s.size + ((s.grow ?? s.size) - s.size) * grown(s.age, tier);
/** Abstand der Platzmitte von der Stadtmitte in einer Ausbaustufe (`shift`). */
export const slotRadius = (s: Pick<MapSlotDef, 'radius' | 'shift' | 'age'>, tier = 1): number => s.radius + (s.shift ?? 0) * grown(s.age, tier);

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
    const from = mapLandscape.kernRoads.includes(a) ? GATE_ROAD_FROM : mapRings[0].outer;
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
