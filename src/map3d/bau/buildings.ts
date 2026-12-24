// Tabelle aller Gebäude im Code und die älteren Modelle aus dem Baukasten (Phase 6.6):
// - Rechenzentrum (Epoche 9, r_datacenter)
// Jedes Gebäude ist eine kompakte Komposition aus parametrischen Bauteilen (`kit.ts`),
// modelliert mit Vorderseite Richtung +Z (wird beim Einsetzen auf die Stadtmitte gedreht).
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import { buildHaeuptlingshalle } from './haeuptlingshalle';
import { buildManaquelle } from './manaquelle';
import { buildBibliothek } from './bibliothek';
import { E1_BAU_SPECS } from './e1';
import { E2_BAU_SPECS } from './e2';
import { E3_BAU_SPECS } from './e3';
import type { WorkSpot } from './arbeit';
import { E4_BAU_SPECS } from './e4';
import { E5_BAU_SPECS } from './e5';
import { E6_BAU_SPECS } from './e6';
import { buildKraftwerk } from './kraftwerk';
import { buildLanghaus } from './langhaus';
import { buildPalast } from './palast';
import { buildSaeulenhof } from './saeulenhof';
import { BURG_WORK, buildBurg } from './burg';
import { buildPalazzo, PALAZZO_WORK } from './palazzo';
import { BauKit } from './kit';
import { buildToepferei } from './toepferei';
import { buildTempel, buildTempelHof } from './tempel';
import { buildFusionsreaktor } from './fusionsreaktor';
import { BAUHUETTE_WORK, buildKathedralplatz } from './kathedralplatz';
import { buildKathedrale, KATHEDRALE_WORK } from './kathedrale';
import { buildDom, DOM_WORK } from './dom';
import { buildDomplatz, DOMPLATZ_WORK } from './domplatz';
import { buildLokwerk } from './lokwerk';
import { buildSternwarte } from './sternwarte';
import { buildWindmuehle } from './windmuehle';

export type BauBuildingId =
  | 'gestuet'
  | 'schaeferei'
  | 'haferfeld'
  | 'baeckerei'
  | 'raeucherei'
  | 'siederei'
  | 'marmorlager'
  | 'stahlschmiede'
  | 'hammerwerk'
  | 'bogner'
  | 'leimsiederei'
  | 'pechsiederei'
  | 'zimmerei'
  | 'plattnerei'
  | 'stahllager'
  | 'glockengiesserei'
  | 'sandgrube'
  | 'kalkofen'
  | 'moertelmischer'
  | 'walkmuehle' | 'faerberei' | 'faerbergarten'
  | 'papiermuehle' | 'druckerei' | 'tintenkueche'
  | 'glashuette' | 'schleiferei' | 'pumpwerk'
  | 'kohlemine' | 'schwefelgrube' | 'hochofen'
  | 'salpetersiederei' | 'pulvermuehle' | 'pulvermagazin' | 'kanonengiesserei' | 'buechsenmacherei'
  | 'steinschleiferei'
  | 'wagnerei'
  | 'wegebau'
  | 'pyramide'
  | 'wasserrad'
  | 'goldwaesche'
  | 'muehle'
  | 'ahnenfeuer'
  | 'feld'
  | 'forsthaus'
  | 'pferch'
  | 'steinbruch'
  | 'lehmgrube'
  | 'steinmetz'
  | 'brunnen'
  | 'koehlerei'
  | 'brennofen'
  | 'steinofen'
  | 'saegewerk'
  | 'spitzenmacher'
  | 'ruestmacher'
  | 'seilerei'
  | 'gerberei'
  | 'schreiber'
  | 'stall'
  | 'scheune'
  | 'fischer'
  | 'heilerhuette'
  | 'lagerhaus'
  | 'manaquelle'
  | 'holzfaeller'
  | 'kraftwerk'
  | 'bibliothek'
  | 'tempel'
  | 'dom'
  | 'rechenzentrum'
  | 'halle'
  | 'kathedrale'
  | 'lagerfeuer'
  | 'wohnhaus'
  | 'rathaus'
  | 'kaserne'
  | 'schiesshaus'
  | 'kriegerlager'
  | 'werkzeuglager'
  | 'holzlager'
  | 'vorratsgrube'
  | 'steinlager'
  | 'schilflager'
  | 'waffenkammer'
  | 'werkplatz'
  | 'jagdgrund'
  | 'sammelplatz'
  | 'steinsammler'
  | 'schilfsammler'
  | 'schafhirte'
  | 'viehweide'
  | 'ochsenzucht'
  | 'huehnerhof'
  | 'flachsfeld' | 'kupfermine' | 'zinnmine' | 'metalllager' | 'schmelze' | 'giesserei' | 'weberei' | 'webstube' | 'bogenbauer' | 'pfeilmacher' | 'plattenwerk' | 'poekelei' | 'salzsiederei' | 'schrein' | 'priesterhaus' | 'pilgerweg'
  | 'lyzeum' | 'theater' | 'volksbildung' | 'festplatz' | 'bildhauer'
  | 'schmiede' | 'kriegsschmiede' | 'waffenschmiede' | 'zeugschmiede' | 'werkstatt'
  | 'eisenmine' | 'bleimine' | 'goldmine' | 'marmorbruch' | 'rennofen' | 'bleihuette' | 'muenzpraegung' | 'schatzkammer'
  | 'windmuehle'
  | 'toepferei'
  | 'fusionsreaktor'
  | 'lokwerk'
  | 'sternwarte';

export interface BauPlazaContext {
  /** Fußabdruck-Radius des Gebäudes laut map.ts (z. B. 14 m beim Dom). */
  size: number;
  /** Freier Ring laut map.ts (z. B. 8 m beim Dom). */
  free: number;
  /** Tatsächlicher Ziel-Radius des skalierten Gebäudes (`size * levelScale(level)`). */
  buildingRadius: number;
  /** Skalierungsfaktor des Gebäudes von lokalen Einheiten auf Weltmeter. */
  buildingScale: number;
  /** Maximal erlaubter Außenradius (`size + free`). Nichts im Platz darf darüber hinausragen. */
  maxRadius: number;
}

export interface BauProbeSpec {
  id: BauBuildingId;
  slotId: string;
  age: number;
  build: (kit: BauKit, daylight: DaylightState, anims: Anim[], tier?: number, age?: number, fill?: FillStage) => THREE.Group;
  /** True = Lager zeigt seinen Füllstand selbst (`fill`), die Karte stellt keine Kisten davor. */
  ownStock?: boolean;
  /** True = eigener Hof aus Erde (`soil`): Das Gelände der Karte wird rundherum unregelmäßig mit abgetreten. */
  earthYard?: boolean;
  /** True = Weide oder Feld, das direkt im Gras der Karte liegt: kein brauner Ring rundherum. */
  meadow?: boolean;
  /** Optionaler eigenständiger Platz/Vorhof im freien Ring (`free`), unabhängig vom Gebäude skaliert. */
  buildPlaza?: (kit: BauKit, ctx: BauPlazaContext, daylight: DaylightState, anims: Anim[]) => THREE.Group;
  /** True = Modell wird direkt in echten Weltmetern gebaut (nicht auf `size * levelScale` aufgeblasen, nur auf ≤ `size` gekappt). */
  fixedScale?: boolean;
  /** Nur mit `fixedScale`: so viele Meter dürfen Steg und Boot über den Platz hinaus in den Fluss ragen. */
  waterReach?: number;
  /** False = Vorderseite (+Z) nicht um 180° drehen (für k_hall im Zentrum, wo +Z direkt zur Hauptstraße im Süden zeigt). */
  flipFront?: boolean;
  /** Arbeitsplätze für die Menschen aus Phase 6.9, der wichtigste zuerst (ab Gruppe 4.7). */
  work?: WorkSpot[];
  /** Dasselbe je Ausbaustufe, wenn jede Stufe ein eigenes Gebäude ist. */
  workTier?: Record<number, WorkSpot[]>;
  /** 'age' = ohne Ausbaustufen im Spiel: Aussehen und `workTier` richten sich nach der Epoche. */
  tierBy?: 'age';
}

// ── 4. Rechenzentrum (Epoche 9, Zukunft) ─────────────────────────────────────
// Vorlage: realistisches High-Tech-Rechenzentrum im Anno-2205-Stil auf abgefastem dunklem
// Beton-Vorplatz mit Pollern, massive abgefaste Sichtbeton-Eckpfeiler, dunkle gebürstete
// Metall-Spangen mit Kühllamellen, 3+2 vertiefte Glas-Vorhangfassaden mit sichtbaren
// Serverschränken & dezenten Cyan-LEDs, auskragendes Vordach mit Cyan-Leuchtlinie,
// zurückgesetztes Technik-Obergeschoss mit Kühlrohr-Bündeln, Solar-Lamellenfeld,
// 4 runden Industrie-Dachlüftern, Kälteanlagen, Satellitenschüssel & Funkmast.

function buildRechenzentrum(kit: BauKit, _daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();

  const apronH = 0.22;
  const hallW = 6.9;
  const hallD = 5.4;
  const hallH = 3.05;

  // 1. Abgefaster dunkler Beton-Vorplatz mit Bordstein & Sicherheits-Pollern
  kit.chamferBox(g, 8.6, apronH, 7.2, 0.72, 'concreteDark', { y: 0, uv: 2.2, baseDark: 0.76 });
  // Eingangstreppe vorn (+Z)
  kit.steps(g, 2.6, apronH + 0.14, 0.62, 3, 'concrete', 0, 0, 2.75);

  // Sicherheits-Poller am Rand des Vorplatzes
  for (const bx of [-3.7, -2.5, 2.5, 3.7]) {
    kit.cyl(g, 0.055, 0.065, 0.42, 6, 'metalDark', { x: bx, y: apronH, z: 3.25 });
  }
  for (const bz of [-2.4, -0.8, 0.8, 2.2]) {
    for (const sx of [-4.02, 4.02]) {
      kit.cyl(g, 0.055, 0.065, 0.42, 6, 'metalDark', { x: sx, y: apronH, z: bz });
    }
  }

  // 2. Haupt-Serverhalle (zurückgesetzter Betonkern, damit die Glas-Vorhangfassaden frei davor liegen!)
  kit.box(g, hallW - 0.72, hallH, hallD - 0.72, 'concreteDark', { y: apronH, uv: 2.0, baseDark: 0.75, topDark: 0.90 });
  // Dunkle Dachfläche + umlaufende Beton-Attika (sauber gestuft ohne Z-Fighting)
  kit.box(g, hallW + 0.12, 0.32, hallD + 0.12, 'concrete', { y: apronH + hallH - 0.16, uv: 2.2, baseDark: 0.86 });
  kit.box(g, hallW - 0.42, 0.08, hallD - 0.42, 'concreteDark', { y: apronH + hallH + 0.17, uv: 2.0 });

  // 4 wuchtige abgefaste Sichtbeton-Eckpfeiler (Signatur-Silhouette aus der Vorlage!)
  for (const sx of [-1, 1] as const) {
    for (const sz of [-1, 1] as const) {
      kit.chamferBox(g, 1.24, hallH + 0.24, 1.18, 0.24, 'concrete', {
        x: sx * (hallW * 0.5 - 0.32),
        y: apronH,
        z: sz * (hallD * 0.5 - 0.30),
        uv: 1.8,
        baseDark: 0.78,
        topDark: 0.98,
      });
    }
  }

  // 4 dunkle gebürstete Metall-Spangen mit Kühllamellen, die an den Wänden hoch und übers Dach laufen
  for (const sx of [-1, 1] as const) {
    // Vorn & hinten links/rechts der Mitte
    for (const sz of [-1, 1] as const) {
      const px = sx * (hallW * 0.5 - 1.18);
      const pz = sz * (hallD * 0.5 - 0.04);
      kit.chamferBox(g, 0.74, hallH + 0.32, 0.42, 0.08, 'metalDark', { x: px, y: apronH, z: pz, uv: 1.4, baseDark: 0.78 });
      // Dach-Übergriff der Metallspange
      kit.box(g, 0.74, 0.26, 0.92, 'metalDark', { x: px, y: apronH + hallH + 0.06, z: sz * (hallD * 0.5 - 0.42), uv: 1.4 });
      kit.louverPanel(g, 0.44, hallH * 0.72, 12, px, apronH + 0.36, sz * (hallD * 0.5 + 0.18), sz < 0 ? Math.PI : 0);
    }
    // Seitliche Mittelspange (±X)
    const mx = sx * (hallW * 0.5 - 0.04);
    kit.chamferBox(g, 0.42, hallH + 0.32, 0.82, 0.08, 'metalDark', { x: mx, y: apronH, z: 0, uv: 1.4 });
    kit.box(g, 0.92, 0.26, 0.82, 'metalDark', { x: sx * (hallW * 0.5 - 0.42), y: apronH + hallH + 0.06, z: 0, uv: 1.4 });
    kit.louverPanel(g, 0.48, hallH * 0.72, 12, sx * (hallW * 0.5 + 0.18), apronH + 0.36, 0, sx > 0 ? Math.PI / 2 : -Math.PI / 2);
  }

  // 3. Glas-Vorhangfassaden mit Serverschränken + Cyan-LEDs (sauber vor dem Betonkern, hinter den Eckpfeilern!)
  const frontZ = hallD * 0.5 - 0.28;
  // Vorn: Mitte (breit) + links & rechts
  kit.curtainWallBay(g, { w: 2.05, h: hallH - 0.34, x: 0, y: apronH + 0.06, z: frontZ, cols: 4, rows: 3 });
  for (const sx of [-1, 1] as const) {
    kit.curtainWallBay(g, { w: 1.08, h: hallH - 0.34, x: sx * 1.62, y: apronH + 0.06, z: frontZ, cols: 2, rows: 3 });
    // Hinten
    kit.curtainWallBay(g, { w: 1.08, h: hallH - 0.34, x: sx * 1.62, y: apronH + 0.06, z: -frontZ, ry: Math.PI, cols: 2, rows: 3 });
    // Seiten (±X): je 2 Felder
    for (const sz of [-1.22, 1.22]) {
      kit.curtainWallBay(g, {
        w: 1.38,
        h: hallH - 0.34,
        x: sx * (hallW * 0.5 - 0.28),
        y: apronH + 0.06,
        z: sz,
        ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
        cols: 3,
        rows: 3,
      });
    }
  }
  kit.curtainWallBay(g, { w: 2.05, h: hallH - 0.34, x: 0, y: apronH + 0.06, z: -frontZ, ry: Math.PI, cols: 4, rows: 3 });

  // Auskragendes Eingangs-Vordach mit gebürstetem Rahmen, getönter Glas-Oberfläche & dezenter Cyan-LED-Leiste
  const canY = apronH + 1.18;
  kit.box(g, 2.38, 0.11, 0.96, 'metalDark', { y: canY, z: frontZ + 0.48, uv: 1.2 });
  kit.box(g, 2.18, 0.03, 0.78, 'metalLight', { y: canY + 0.11, z: frontZ + 0.48, shadow: false, baseDark: 0.62 });
  kit.box(g, 2.40, 0.042, 0.04, 'cyanLed', { y: canY + 0.03, z: frontZ + 0.97, shadow: false });
  kit.box(g, 0.04, 0.042, 0.96, 'cyanLed', { x: -1.19, y: canY + 0.03, z: frontZ + 0.49, shadow: false });
  kit.box(g, 0.04, 0.042, 0.96, 'cyanLed', { x: 1.19, y: canY + 0.03, z: frontZ + 0.49, shadow: false });

  // 4. Zurückgesetztes Technik-Obergeschoss (Penthouse) – sauber gestufte Dachfläche ohne Z-Fighting!
  const pentY = apronH + hallH + 0.24;
  const pentW = 4.95;
  const pentD = 3.25;
  const pentH = 1.62;
  const pentZ = -0.58;

  kit.box(g, pentW, pentH, pentD, 'concrete', { y: pentY, z: pentZ, uv: 2.0, baseDark: 0.82, topDark: 0.96 });
  // Dunkles Technik-Band + schmales Lichtband an der Penthouse-Front
  kit.box(g, pentW + 0.06, 0.62, 0.10, 'metalDark', { y: pentY + pentH - 0.72, z: pentZ + pentD * 0.5 + 0.02, uv: 1.4 });
  kit.box(g, pentW * 0.68, 0.18, 0.06, 'serverGlass', { x: 0.35, y: pentY + pentH - 0.50, z: pentZ + pentD * 0.5 + 0.06, shadow: false });
  kit.louverPanel(g, 0.52, pentH - 0.25, 9, -1.55, pentY + 0.12, pentZ + pentD * 0.5 + 0.05);
  // Umlaufende Attika-Brüstung + klar abgehobene dunkle Dachfläche (kein Z-Fighting!)
  for (const sz of [-1, 1] as const) {
    kit.box(g, pentW + 0.18, 0.22, 0.16, 'concrete', { y: pentY + pentH - 0.02, z: pentZ + sz * (pentD * 0.5 + 0.01), uv: 2.0 });
  }
  for (const sx of [-1, 1] as const) {
    kit.box(g, 0.16, 0.22, pentD + 0.18, 'concrete', { x: sx * (pentW * 0.5 + 0.01), y: pentY + pentH - 0.02, z: pentZ, uv: 2.0 });
  }
  kit.box(g, pentW - 0.16, 0.08, pentD - 0.16, 'concreteDark', { y: pentY + pentH + 0.02, z: pentZ, uv: 2.0 });

  // Geschwungene gebürstete Edelstahl-Kühlrohre vom Penthouse aufs Unterdach (wie in der Vorlage!)
  kit.coolantPipe(g, [
    [-0.15, pentY + 0.95, pentZ + pentD * 0.5],
    [-0.15, pentY + 0.95, pentZ + pentD * 0.5 + 0.35],
    [-0.15, pentY + 0.22, pentZ + pentD * 0.5 + 0.55],
    [-1.45, pentY + 0.22, pentZ + pentD * 0.5 + 0.55],
    [-1.45, pentY + 0.08, pentZ + pentD * 0.5 + 0.85],
  ], 0.075);
  kit.coolantPipe(g, [
    [0.10, pentY + 0.95, pentZ + pentD * 0.5],
    [0.10, pentY + 0.95, pentZ + pentD * 0.5 + 0.48],
    [0.10, pentY + 0.22, pentZ + pentD * 0.5 + 0.72],
    [-1.25, pentY + 0.22, pentZ + pentD * 0.5 + 0.72],
    [-1.25, pentY + 0.08, pentZ + pentD * 0.5 + 1.02],
  ], 0.075);
  // Über-Dach-Kühlrohr an der linken und rechten Penthouse-Flanke
  kit.coolantPipe(g, [
    [-pentW * 0.5 + 0.35, pentY + pentH + 0.14, pentZ + 0.55],
    [-pentW * 0.5 - 0.15, pentY + pentH + 0.14, pentZ + 0.55],
    [-pentW * 0.5 - 0.15, pentY + 0.20, pentZ + 0.55],
    [-pentW * 0.5 - 0.45, pentY + 0.20, pentZ + 0.55],
  ], 0.08);
  kit.coolantPipe(g, [
    [pentW * 0.5 - 0.35, pentY + pentH + 0.14, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + pentH + 0.14, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + 0.20, pentZ + 0.75],
    [pentW * 0.5 + 0.15, pentY + 0.20, pentZ + 1.65],
  ], 0.08);

  // 5. Unterdach-Kälteaggregate & Seiten-Technik
  // 3-Lüfter-Kältemodul vorn rechts auf dem Unterdach
  const chX = 1.65;
  const chZ = 1.62;
  kit.box(g, 1.55, 0.74, 0.84, 'metalLight', { x: chX, y: pentY, z: chZ, uv: 1.2, baseDark: 0.80 });
  kit.louverPanel(g, 1.38, 0.54, 6, chX, pentY + 0.10, chZ + 0.42);
  for (const fx of [-0.46, 0, 0.46]) {
    kit.cyl(g, 0.18, 0.18, 0.08, 12, 'iron', { x: chX + fx, y: pentY + 0.74, z: chZ });
  }
  // Zwei Split-Klima-Kästen links am Penthouse
  for (const kz of [-0.15, 0.45]) {
    kit.box(g, 0.46, 0.56, 0.44, 'metalLight', { x: -pentW * 0.5 - 0.28, y: pentY, z: kz, uv: 1.0 });
    kit.cyl(g, 0.16, 0.16, 0.04, 10, 'iron', { x: -pentW * 0.5 - 0.51, y: pentY + 0.28, z: kz, rz: Math.PI / 2 });
  }
  // Boden-Trafokasten + Schaltkästen seitlich auf dem Beton-Vorplatz
  kit.box(g, 0.65, 0.78, 0.52, 'metalLight', { x: -hallW * 0.5 - 0.34, y: apronH, z: 1.78, uv: 1.0 });
  kit.box(g, 0.58, 0.62, 0.56, 'metalDark', { x: -hallW * 0.5 + 0.35, y: apronH, z: 2.86, uv: 1.0 });
  for (const ix of [-0.16, 0, 0.16]) {
    kit.cyl(g, 0.03, 0.035, 0.18, 6, 'metalLight', { x: -hallW * 0.5 + 0.35 + ix, y: apronH + 0.62, z: 2.86 });
  }
  kit.box(g, 0.55, 0.68, 0.46, 'metalLight', { x: hallW * 0.5 + 0.30, y: apronH, z: 1.65, uv: 1.0 });

  // 6. Oberdach-Ausstattung (Penthouse-Dach): Solarfeld + 4 große runde Dachlüfter + Satellit & Funkmast
  const topY = pentY + pentH + 0.12;
  // 3×4 Photovoltaik-Solarfeld (links)
  kit.solarArray(g, 4, 3, 0.46, 0.58, -1.05, topY, pentZ + 0.15);

  // 2×2 Bank aus 4 großen runden Industrie-Dachlüftern (rechts)
  for (const fx of [0.68, 1.72]) {
    for (const fz of [pentZ - 0.58, pentZ + 0.48]) {
      kit.hvacFanUnit(g, 0.88, 0.44, fx, topY, fz);
    }
  }
  // 3 kleine Abluft-Aggregate hinten links
  for (let i = 0; i < 3; i++) {
    kit.box(g, 0.44, 0.42, 0.42, 'metalLight', { x: -1.95 + i * 0.54, y: topY, z: pentZ - 1.22, uv: 1.0 });
  }
  // Satellitenschüssel & Kommunikationsmast hinten rechts
  kit.satDish(g, 0.42, 1.15, topY, pentZ - 1.35, 0.35);
  const mastX = 1.98;
  const mastZ = pentZ - 1.32;
  kit.cyl(g, 0.045, 0.095, 1.95, 6, 'metalDark', { x: mastX, y: topY, z: mastZ });
  for (const my of [0.75, 1.28]) {
    kit.box(g, 0.18, 0.42, 0.10, 'metalLight', { x: mastX + 0.12, y: topY + my, z: mastZ });
  }
  // Dezent pulsierende Status-Leuchte an der Mastspitze (nachts sichtbar)
  const beaconMat = kit.mats.cyanLed.clone();
  beaconMat.vertexColors = false;
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), beaconMat);
  beacon.position.set(mastX, topY + 2.0, mastZ);
  beacon.castShadow = false;
  live(beacon);
  g.add(beacon);
  anims.push((t) => {
    const pulse = 0.55 + 0.45 * Math.sin(t * 2.4);
    (beacon.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.45 + pulse * 1.8;
  });

  return g;
}

/** Hauptgebäude `k_hall`: wählt anhand der Epoche (`tier`) die passende Ausbaustufe 1–6 (Stufen 7–10 zeigen Stufe 6). */
function buildHalle(kit: BauKit, daylight: DaylightState, anims: Anim[], tier = 1): THREE.Group {
  const stage = Math.max(1, Math.min(6, Math.round(tier)));
  switch (stage) {
    case 1: return buildHaeuptlingshalle(kit, daylight, anims);
    case 2: return buildLanghaus(kit, daylight, anims);
    case 3: return buildPalast(kit, daylight, anims);
    case 4: return buildSaeulenhof(kit, daylight, anims);
    case 5: return buildBurg(kit, daylight, anims);
    default: return buildPalazzo(kit, daylight, anims);
  }
}

export const BAU_PROBE_SPECS: Record<string, BauProbeSpec> = {
  k_hall: { id: 'halle', slotId: 'k_hall', age: 1, build: buildHalle, fixedScale: true, flipFront: false, earthYard: true, workTier: { 5: BURG_WORK, 6: PALAZZO_WORK } },
  r_powerplant: { id: 'kraftwerk', slotId: 'r_powerplant', age: 8, build: buildKraftwerk, earthYard: true },
  k_library: { id: 'bibliothek', slotId: 'k_library', age: 3, build: buildBibliothek, earthYard: true },
  s_pottery: { id: 'toepferei', slotId: 's_pottery', age: 2, build: buildToepferei, earthYard: true },
  k_temple: { id: 'tempel', slotId: 'k_temple', age: 4, build: buildTempel, buildPlaza: buildTempelHof, fixedScale: true, earthYard: true },
  s_windmill: { id: 'windmuehle', slotId: 's_windmill', age: 5, build: buildWindmuehle, earthYard: true },
  r_locoworks: { id: 'lokwerk', slotId: 'r_locoworks', age: 7, build: buildLokwerk, earthYard: true },
  r_cathedral: { id: 'kathedrale', slotId: 'r_cathedral', age: 5, build: buildKathedrale, buildPlaza: buildKathedralplatz, fixedScale: true, earthYard: true, work: [...KATHEDRALE_WORK, BAUHUETTE_WORK] },
  r_dome: { id: 'dom', slotId: 'r_dome', age: 6, build: buildDom, buildPlaza: buildDomplatz, fixedScale: true, earthYard: true, work: [...DOM_WORK, ...DOMPLATZ_WORK] },
  r_fusion: { id: 'fusionsreaktor', slotId: 'r_fusion', age: 9, build: buildFusionsreaktor },
  k_observatory: { id: 'sternwarte', slotId: 'k_observatory', age: 6, build: buildSternwarte, earthYard: true },
  r_datacenter: { id: 'rechenzentrum', slotId: 'r_datacenter', age: 9, build: buildRechenzentrum },
  r_mana: { id: 'manaquelle', slotId: 'r_mana', age: 10, build: buildManaquelle, fixedScale: true, earthYard: true },
  ...E1_BAU_SPECS,
  ...E2_BAU_SPECS,
  ...E3_BAU_SPECS,
  ...E4_BAU_SPECS,
  ...E5_BAU_SPECS,
  ...E6_BAU_SPECS,
};

/** Plätze, deren Gebäude einen Hof aus Erde mitbringen. */
export const EARTH_YARDS: ReadonlySet<string> = new Set(Object.keys(BAU_PROBE_SPECS).filter((id) => BAU_PROBE_SPECS[id].earthYard));
/** Plätze, die ohne Übergang im Gras liegen. */
export const MEADOWS: ReadonlySet<string> = new Set(Object.keys(BAU_PROBE_SPECS).filter((id) => BAU_PROBE_SPECS[id].meadow));
