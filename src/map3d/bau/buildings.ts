// Tabelle aller Gebäude im Code und die älteren Modelle aus dem Baukasten (Phase 6.6):
// - Rechenzentrum (Epoche 9, r_datacenter)
// Jedes Gebäude ist eine kompakte Komposition aus parametrischen Bauteilen (`kit.ts`),
// modelliert mit Vorderseite Richtung +Z (wird beim Einsetzen auf die Stadtmitte gedreht).
import * as THREE from 'three';
import type { FillStage } from '../../data/map';
import type { DaylightState } from '../grund';
import { live, type Anim } from '../models';
import {
  addClockTowerHands,
  addFlickeringFires,
  addWavingBanners,
} from './effekte';
import { buildHaeuptlingshalle } from './haeuptlingshalle';
import { buildManaquelle } from './manaquelle';
import { buildBibliothek } from './bibliothek';
import { E1_BAU_SPECS } from './e1';
import { E2_BAU_SPECS } from './e2';
import { E3_BAU_SPECS } from './e3';
import type { WorkSpot } from './arbeit';
import { E4_BAU_SPECS } from './e4';
import { E5_BAU_SPECS } from './e5';
import { buildKraftwerk } from './kraftwerk';
import { buildLanghaus } from './langhaus';
import { buildPalast } from './palast';
import { buildSaeulenhof } from './saeulenhof';
import { BURG_WORK, buildBurg } from './burg';
import { applyTriplanarUV, BauKit } from './kit';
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

/** Stufe 6 (Renaissance, gilt auch für Stufe > 6): Palazzo mit Arkadenhof, Uhrturm mit Glockengeschoss & Laterne, Pilastern, Gesimsen & Balkon. */
function buildHalleStage6(kit: BauKit, daylight: DaylightState, anims: Anim[]): THREE.Group {
  const g = new THREE.Group();
  const mul = { mullionMat: 'limestoneTrim' as const, mullionTint: 0x26292e, mullionShadow: true };

  // 1. Sauberer Renaissance-Steinsockel bündig unter dem Palazzo + gepflasterte Zufahrts-Podeste zu allen 4 Straßen
  // Spielerwunsch (18.12.): mehr Grundfläche bei gleicher Höhe, näher an der Vorlage (lange Fassaden mit vielen Achsen)
  const outerHalf = 7.90; // 15,8 × 15,8 m (Traufecke bei 8,10 → r = 11,46 m; Südtreppe bis r ≈ 11,9 m < 12 m)
  const courtHalf = 5.60; // Weiter Arkadenhof (11,2 × 11,2 m)
  const wingD = outerHalf - courtHalf; // 1,90 m elegante Flügeltiefe (wie in der Vorlage!)
  const gfH = 2.24; // Erdgeschoss (stately horizontale Renaissance-Proportionen)
  const pfH = 2.26; // Piano Nobile (Obergeschoss)
  const totalH = gfH + pfH; // 4,50 m einheitliche Renaissance-Traufhöhe rundum
  const plazaH = 0.26;
  const y0 = plazaH;
  const midCornY = y0 + gfH;
  const eavesY = y0 + totalH;

  // Grundsockel (unter Palazzo + Innenhofboden)
  kit.plazaSlab(g, {
    w: outerHalf * 2 + 0.28,
    d: outerHalf * 2 + 0.28,
    h: plazaH + 0.16,
    bevel: 0.14,
    y: -0.16,
    mat: 'ashlar',
    curb: true,
    uv: 2.1,
  });
  // 4 saubere Eingangs-Podeste bündig zu den 4 Straßenachsen
  for (const [ax, az, aw, ad] of [
    [0, outerHalf + 1.32, 5.10, 2.38],
    [0, -(outerHalf + 0.88), 2.70, 1.50],
    [outerHalf + 0.88, 0, 1.50, 2.70],
    [-(outerHalf + 0.88), 0, 1.50, 2.70],
  ] as const) {
    kit.plazaSlab(g, { w: aw, d: ad, h: plazaH + 0.10, bevel: 0.10, y: -0.10, x: ax, z: az, mat: 'ashlar', curb: false, uv: 2.0 });
  }

  // 2. Weiter, sonniger Arkadenhof (offene Rundbogen-Arkaden im EG + dunkler Kreuzgang + Brunnen)
  const courtSpan = courtHalf * 2; // 8,36 m
  const towerW = 3.04;
  const towerZ = -(outerHalf - towerW * 0.5 - 0.10); // bündig im Nordflügel, ragt etwas in den Hof
  /** n gleich breite Achsen zwischen `from` und `to` (Mitten). */
  const axes = (from: number, to: number, n: number) => Array.from({ length: n }, (_, i) => from + ((i + 0.5) / n) * (to - from));
  /** Grenzen zwischen diesen Achsen (n + 1 Pilaster). */
  const bounds = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + (i / n) * (to - from));
  const mirror = (xs: number[]) => [...xs.map((x) => -x).reverse(), ...xs];
  const towerFrontZ = towerZ + towerW * 0.5; // -3,00 m

  // Süd-, Ost- & West-Arkade mit je 5 schlanken Rundbögen + tief schattigem Kreuzgang dahinter
  const fullArcadeSides: Array<[number, number, number]> = [
    [0, courtHalf - 0.18, Math.PI],      // Süd-Arkade (schaut nach -Z in den Hof)
    [-courtHalf + 0.18, 0, Math.PI / 2], // West-Arkade (schaut nach +X in den Hof)
    [courtHalf - 0.18, 0, -Math.PI / 2], // Ost-Arkade (schaut nach -X in den Hof)
  ];
  for (const [ax, az, ry] of fullArcadeSides) {
    kit.arcadeRow(g, {
      w: courtSpan,
      h: gfH,
      depth: 0.36,
      bays: 7,
      x: ax,
      y: y0,
      z: az,
      ry,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.8,
    });
    // Schattige Rückwand des Arkadengangs (0,78 m zurückgesetzt → plastische Tiefe am Tag!)
    const bx = ax - Math.sin(ry) * 0.78;
    const bz = az - Math.cos(ry) * 0.78;
    kit.box(g, courtSpan - 0.40, gfH - 0.10, 0.18, 'ashlar', {
      x: bx,
      y: y0,
      z: bz,
      ry,
      tint: 0x332c24,
      baseDark: 0.55,
      topDark: 0.68,
    });
    // Dezente warm beleuchtete Kreuzgang-Türöffnungen im Hintergrund (nachts warmes Licht aus dem Hof!)
    for (const off of [-3.6, 0, 3.6]) {
      const tx = Math.cos(ry) * off;
      const tz = -Math.sin(ry) * off;
      kit.box(g, 0.68, 1.28, 0.06, 'glassWarm', {
        x: bx + Math.sin(ry) * 0.10 + tx,
        y: y0 + 0.14,
        z: bz + Math.cos(ry) * 0.10 + tz,
        ry,
        shadow: false,
      });
    }
  }
  // Nord-Arkade links & rechts neben dem in den Hof vortretenden Uhrturm (je 2 schlanke Bögen)
  const northSideSpan = courtHalf - towerW * 0.5 + 0.08; // 4,16 m je Seite
  for (const sx of [-1, 1] as const) {
    const cx = sx * (towerW * 0.5 + northSideSpan * 0.5 - 0.04);
    kit.arcadeRow(g, {
      w: northSideSpan,
      h: gfH,
      depth: 0.34,
      bays: 3,
      x: cx,
      y: y0,
      z: -courtHalf + 0.17,
      ry: 0,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.8,
    });
    kit.box(g, northSideSpan - 0.20, gfH - 0.10, 0.18, 'ashlar', {
      x: cx,
      y: y0,
      z: -courtHalf - 0.62,
      tint: 0x332c24,
      baseDark: 0.55,
      topDark: 0.68,
    });
    kit.box(g, 0.68, 1.24, 0.06, 'glassWarm', {
      x: cx,
      y: y0 + 0.14,
      z: -courtHalf - 0.51,
      shadow: false,
    });
  }

  // Sonniger achteckiger Renaissance-Hofbrunnen (100 % frei im Blickfeld mitten im weiten Arkadenhof!)
  const ftnX = 0;
  const ftnZ = 0.45;
  kit.cyl(g, 1.48, 1.58, 0.14, 8, 'limestoneTrim', { x: ftnX, y: y0, z: ftnZ, ry: Math.PI / 8, uv: 1.8, baseDark: 0.88 });
  kit.plazaFountain(g, {
    x: ftnX,
    y: y0 + 0.14,
    z: ftnZ,
    radius: 1.18,
    baseMat: 'ashlar',
    waterMat: 'copper',
    waterTint: 0x46a2be,
    waterShadow: true,
    finialShadow: true,
  });

  // 3. Vier Palazzo-Flügel (einheitliche 2-geschossige Renaissance-Proportionen + umlaufendes 45°-Gehrungs-Walmdach)
  const wingCenter = courtHalf + wingD * 0.5; // 5,13 m
  const solidBackD = wingD - 0.90; // Äußerer Mauerwerks-Kern im EG hinter dem offenen Arkadengang
  const solidCenter = outerHalf - solidBackD * 0.5;

  // EG-Außenmauern aller 4 Flügel (lassen die Arkadengänge zum Hof & die Südloggia frei)
  // Nordflügel EG
  kit.box(g, outerHalf * 2, gfH, solidBackD, 'ashlar', { y: y0, z: -solidCenter, uv: 2.0, baseDark: 0.82 });
  // Südflügel EG (links & rechts der breiten zentralen Eingangshalle)
  const risalitW = 5.40;
  const southFlankW = (outerHalf * 2 - risalitW) * 0.5;
  for (const sx of [-1, 1] as const) {
    kit.box(g, southFlankW, gfH, solidBackD, 'ashlar', {
      x: sx * (risalitW * 0.5 + southFlankW * 0.5),
      y: y0,
      z: solidCenter,
      uv: 2.0,
      baseDark: 0.82,
    });
  }
  // Mittlere Eingangswand im Südflügel (etwas hinter der vorgelagerten 3-Bogen-Loggia)
  kit.box(g, risalitW + 0.12, gfH, solidBackD, 'ashlar', { y: y0, z: solidCenter, uv: 2.0, baseDark: 0.78 });
  // Ost- & Westflügel EG
  for (const sx of [-1, 1] as const) {
    kit.box(g, solidBackD, gfH, courtSpan + 0.16, 'ashlar', { x: sx * solidCenter, y: y0, z: 0, uv: 2.0, baseDark: 0.82 });
  }

  // Piano Nobile (durchgehendes Obergeschoss über allen 4 Flügeln)
  kit.box(g, outerHalf * 2, pfH, wingD, 'ashlar', { y: midCornY, z: -wingCenter, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  kit.box(g, outerHalf * 2, pfH, wingD, 'ashlar', { y: midCornY, z: wingCenter, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  for (const sx of [-1, 1] as const) {
    kit.box(g, wingD, pfH, courtSpan + 0.08, 'ashlar', { x: sx * wingCenter, y: midCornY, z: 0, uv: 2.0, baseDark: 0.86, topDark: 0.99 });
  }

  // Durchlaufende horizontale Renaissance-Gesimse NUR an den 4 einzelnen Flügeln (lässt den gesamten Arkadenhof 100 % offen!)
  const wingCorniceSpecs: Array<[number, number, number, number]> = [
    [0, -wingCenter, outerHalf * 2, wingD],   // Nordflügel
    [0, wingCenter, outerHalf * 2, wingD],    // Südflügel
    [-wingCenter, 0, wingD, courtSpan + 0.16], // Westflügel
    [wingCenter, 0, wingD, courtSpan + 0.16],  // Ostflügel
  ];
  for (const [cx, cz, cw, cd] of wingCorniceSpecs) {
    // Gurtgesims zwischen Erdgeschoss & Piano Nobile
    kit.cornice(g, { w: cw, d: cd, h: 0.24, overhang: 0.15, y: midCornY - 0.10, x: cx, z: cz, stepped: false, uv: 2.0 });
    // Kräftiges gestuftes Kranzgesims unter der Traufe (außen & zum Hof)
    kit.cornice(g, { w: cw, d: cd, h: 0.34, overhang: 0.21, y: eavesY - 0.26, x: cx, z: cz, stepped: true, uv: 2.0 });
  }
  // Geerdete Sockel-Leiste rund um die 4 Außenwände des Erdgeschosses
  kit.box(g, outerHalf * 2 + 0.12, 0.32, 0.14, 'limestoneTrim', { y: y0, z: outerHalf + 0.02, uv: 1.8, baseDark: 0.78 });
  kit.box(g, outerHalf * 2 + 0.12, 0.32, 0.14, 'limestoneTrim', { y: y0, z: -(outerHalf + 0.02), uv: 1.8, baseDark: 0.78 });
  kit.box(g, 0.14, 0.32, outerHalf * 2 + 0.12, 'limestoneTrim', { x: outerHalf + 0.02, y: y0, uv: 1.8, baseDark: 0.78 });
  kit.box(g, 0.14, 0.32, outerHalf * 2 + 0.12, 'limestoneTrim', { x: -(outerHalf + 0.02), y: y0, uv: 1.8, baseDark: 0.78 });

  // Umlaufendes 45°-Gehrungs-Walmdach aus Terrakotta-Ziegeln (mit Terrakotta-First- & Gratziegeln wie in der Vorlage!)
  kit.quadCourtyardRoof(g, {
    outerHalf,
    innerHalf: courtHalf,
    h: 1.10,
    y: eavesY + 0.02,
    overhangOut: 0.20,
    overhangIn: 0.16,
    thickness: 0.13,
    roofMat: 'terracottaTile',
    ridgeMat: 'terracottaTile',
    uv: 1.55,
  });

  // 4. Hofseitige Piano-Nobile-Fenster (Zwillingsbogen-Biforen + Pilaster über allen Arkaden!)
  for (const pos of [-4.62, -3.08, -1.54, 0, 1.54, 3.08, 4.62]) {
    // Süd-Hofwand (-Z)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: pos, y: midCornY + 0.44, z: courtHalf, ry: Math.PI, depth: 0.14, glassMat: 'glassWarm', ...mul });
    // West-Hofwand (+X)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: -courtHalf, y: midCornY + 0.44, z: pos, ry: Math.PI / 2, depth: 0.14, glassMat: 'glassWarm', ...mul });
    // Ost-Hofwand (-X)
    kit.biforaWindow(g, { w: 1.00, h: 1.26, x: courtHalf, y: midCornY + 0.44, z: pos, ry: -Math.PI / 2, depth: 0.14, glassMat: 'glassWarm', ...mul });
  }
  for (const pos of mirror(axes(towerW * 0.5 + 0.2, courtHalf - 0.25, 3))) {
    // Nord-Hofwand (+Z, je 2 Biforen links & rechts des Turms)
    kit.biforaWindow(g, { w: 0.90, h: 1.24, x: pos, y: midCornY + 0.44, z: -courtHalf, ry: 0, depth: 0.14, glassMat: 'glassWarm', ...mul });
  }
  // Pilaster im Hof-Obergeschoss
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: 0, z: courtHalf, ry: Math.PI, width: 0.18, depth: 0.11 });
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: -courtHalf, z: 0, ry: Math.PI / 2, width: 0.18, depth: 0.11 });
  kit.pilasterRow(g, { count: 8, span: courtSpan - 0.52, h: pfH - 0.22, y: midCornY, x: courtHalf, z: 0, ry: -Math.PI / 2, width: 0.18, depth: 0.11 });

  // 5. Hauptfassade Süd (+Z zum Hauptplatz): Mittelrisalit mit vorgelagerter 3-Bogen-Loggia, Balkon, Bannern & Dreiecksgiebel!
  const loggiaProj = 1.12; // Loggia kragt +1,12 m vor die Südfassade → bildet die echte Balkon-Terrasse!
  const loggiaFrontZ = outerHalf + loggiaProj; // 7,18 m

  // 5a. Vorgelagerte 3-Bogen-Eingangsloggia im EG (+ 2 offene Seitenbögen links/rechts + schattiger Portikus-Innenraum)
  kit.arcadeRow(g, {
    w: risalitW,
    h: gfH,
    depth: 0.42,
    bays: 3,
    x: 0,
    y: y0,
    z: loggiaFrontZ - 0.20,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    uv: 1.75,
  });
  for (const sx of [-1, 1] as const) {
    kit.arcadeRow(g, {
      w: loggiaProj + 0.12,
      h: gfH,
      depth: 0.34,
      bays: 1,
      x: sx * (risalitW * 0.5 - 0.17),
      y: y0,
      z: outerHalf + loggiaProj * 0.5,
      ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2,
      wallMat: 'ashlar',
      trimMat: 'limestoneTrim',
      uv: 1.75,
    });
  }
  // Schattige Decke & Boden der Loggia + repräsentatives kassettiertes Rundbogen-Hauptportal dahinter
  kit.box(g, risalitW - 0.10, 0.22, loggiaProj + 0.14, 'limestoneTrim', { y: midCornY - 0.14, z: outerHalf + loggiaProj * 0.5, uv: 1.6 });
  kit.archedDoor(g, {
    w: 1.58,
    h: 1.98,
    x: 0,
    y: y0,
    z: outerHalf + 0.02,
    surroundMat: 'limestoneTrim',
    doorMat: 'timber',
    coffered: true,
  });

  // 5b. Balkon-Balustrade direkt auf der 3-Bogen-Loggia + hohes Balkonportal + 2 Seitenfenster + 2 Wappenbanner!
  const balBaseY = midCornY + 0.08;
  const railH = 0.70;
  const balW = risalitW + 0.10;
  // Eck- & Zwischenpfeiler der Balkon-Balustrade
  for (const sx of [-1, 1] as const) {
    kit.box(g, 0.24, railH + 0.06, 0.24, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY, z: loggiaFrontZ - 0.10, uv: 1.2 });
    kit.box(g, 0.20, railH + 0.04, 0.20, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY, z: outerHalf + 0.12, uv: 1.2 });
    // Seiten-Handlauf + Docken
    kit.box(g, 0.14, 0.09, loggiaProj, 'limestoneTrim', { x: sx * (balW * 0.5 - 0.10), y: balBaseY + railH - 0.05, z: outerHalf + loggiaProj * 0.5 });
    for (let j = 1; j <= 3; j++) {
      kit.cyl(g, 0.042, 0.052, railH - 0.10, 6, 'limestoneTrim', {
        x: sx * (balW * 0.5 - 0.10),
        y: balBaseY + 0.03,
        z: outerHalf + (j / 4) * (loggiaProj - 0.10),
      });
    }
  }
  // Front-Handlauf + Zwischenpfeiler über den Loggia-Säulen + Docken
  kit.box(g, balW + 0.08, 0.10, 0.16, 'limestoneTrim', { y: balBaseY + railH - 0.05, z: loggiaFrontZ - 0.10 });
  for (const px of [-risalitW / 6, risalitW / 6]) {
    kit.box(g, 0.22, railH + 0.04, 0.22, 'limestoneTrim', { x: px, y: balBaseY, z: loggiaFrontZ - 0.10, uv: 1.2 });
  }
  for (let i = 0; i < 12; i++) {
    const bx = -(balW * 0.5 - 0.34) + (i / 11) * (balW - 0.68);
    if (Math.abs(Math.abs(bx) - risalitW / 6) < 0.14) continue;
    kit.cyl(g, 0.040, 0.052, railH - 0.10, 6, 'limestoneTrim', { x: bx, y: balBaseY + 0.03, z: loggiaFrontZ - 0.10 });
  }
  // Leicht vortretender Mittelrisalit-Wandrahmen im Piano Nobile + hohes Balkonportal + 2 schmale Seitenfenster
  kit.box(g, risalitW + 0.16, pfH, 0.18, 'ashlar', { y: midCornY, z: outerHalf + 0.06, uv: 1.9, baseDark: 0.88, topDark: 0.99 });
  kit.deepArchedWindow(g, {
    w: 1.12,
    h: 1.76,
    x: 0,
    y: midCornY + 0.14,
    z: outerHalf + 0.14,
    depth: 0.20,
    glassMat: 'glassWarm',
    ...mul,
  });
  for (const sx of [-1, 1] as const) {
    kit.deepArchedWindow(g, {
      w: 0.64,
      h: 1.26,
      x: sx * 1.98,
      y: midCornY + 0.46,
      z: outerHalf + 0.14,
      depth: 0.16,
      glassMat: 'glassWarm',
      ...mul,
    });
  }

  // 5c. Krönender klassischer Dreiecksgiebel (Mittelrisalit-Pediment) über dem Hauptbalkon (wie in der Vorlage!)
  const pedW = risalitW + 0.36;
  const pedH = 1.06;
  const pedY = eavesY + 0.05;
  const pedZ = outerHalf + 0.14;
  // Klassisches Gebälk unter dem Giebeldreieck
  kit.box(g, pedW + 0.22, 0.22, 0.36, 'limestoneTrim', { y: pedY - 0.20, z: pedZ + 0.06, uv: 1.6, baseDark: 0.88 });
  // Zurückgesetztes Giebel-Tympanon + dreieckiges Relief-Medaillon in der Mitte
  const tymp = new THREE.Shape();
  tymp.moveTo(-pedW * 0.5, 0);
  tymp.lineTo(pedW * 0.5, 0);
  tymp.lineTo(0, pedH);
  tymp.closePath();
  const tympGeo = new THREE.ExtrudeGeometry(tymp, { depth: 0.22, bevelEnabled: false });
  applyTriplanarUV(tympGeo, 1.8);
  kit.place(g, tympGeo, 'ashlar', { y: pedY, z: pedZ - 0.10, baseDark: 0.86, topDark: 0.96 });
  // Dezentes Wappen-/Medaillon-Relief im Giebelfeld
  const crestGeo = new THREE.CylinderGeometry(0.30, 0.32, 0.10, 10);
  crestGeo.rotateX(Math.PI / 2);
  kit.place(g, crestGeo, 'limestoneTrim', { y: pedY + pedH * 0.38, z: pedZ + 0.12, baseDark: 0.92 });
  // Schräge profilierte Giebel-Gesimsschenkel links & rechts
  const rakeLen = Math.hypot(pedW * 0.5 + 0.18, pedH + 0.08);
  const rakeAng = Math.atan2(pedH + 0.08, pedW * 0.5 + 0.18);
  for (const sx of [-1, 1] as const) {
    kit.box(g, rakeLen, 0.18, 0.34, 'limestoneTrim', {
      x: sx * (pedW * 0.25 + 0.04),
      y: pedY + pedH * 0.5 + 0.02,
      z: pedZ + 0.08,
      rz: -sx * rakeAng,
      uv: 1.5,
      baseDark: 0.92,
    });
  }
  // Kurzes Ziegel-Anschlussdach hinter dem Dreiecksgiebel (sauber bündig im vorderen Walmdach, nicht höher als der First!)
  kit.gableRoof(g, {
    w: pedW - 0.18,
    d: 1.10,
    h: pedH - 0.04,
    y: pedY - 0.04,
    z: outerHalf - 0.44,
    roofMat: 'terracottaTile',
    trimMat: 'limestoneTrim',
    ridgeMat: 'terracottaTile',
    overhangX: 0.08,
    overhangZ: 0.02,
    thickness: 0.12,
    rafters: 0,
    uv: 1.55,
  });

  // 5d. Breite Zeremonial-Freitreppe + 2 kräftige Wangen-Postamente mit flackernden Bronze-Feuerschalen (exakt wie Vorlage!)
  kit.grandStairs(g, { w: 4.30, h: plazaH + 0.08, depth: 1.24, count: 4, y: -0.08, z: loggiaFrontZ + 1.24, cheeks: true });
  for (const sx of [-1, 1] as const) {
    const px = sx * 2.55;
    const pz = loggiaFrontZ + 0.58;
    // Kräftiger Sockel-Pfeiler neben der Treppe
    kit.box(g, 0.78, 0.52, 0.78, 'ashlar', { x: px, y: 0, z: pz, uv: 1.5, baseDark: 0.80 });
    kit.box(g, 0.88, 0.11, 0.88, 'limestoneTrim', { x: px, y: 0.52, z: pz, uv: 1.5, baseDark: 0.92 });
    // Warm glänzende Bronze-Dreibein-Feuerschale direkt auf dem Treppen-Postament!
    kit.brazier(g, { x: px, y: 0.63, z: pz, scale: 0.94, style: 'tripod', mat: 'gold', tint: 0xdca954, ember: false });
  }
  addFlickeringFires(g, daylight, anims, [
    {
      x: -2.55,
      y: 0.63 + 0.78,
      z: loggiaFrontZ + 0.58,
      radius: 0.27,
      height: 0.62,
      seed: 59,
      light: true,
      lightRange: 8.8,
      lightPos: [0, plazaH + 2.05, loggiaFrontZ + 0.95],
    },
    { x: 2.55, y: 0.63 + 0.78, z: loggiaFrontZ + 0.58, radius: 0.27, height: 0.62, seed: 69 },
  ]);

  // 5e. Flankierende Süd-Fassadenachsen (je 3 Fensterachsen links & rechts des Mittelrisalits + rhythmische Pilaster)
  const southFrom = risalitW * 0.5 + 0.05;
  const southTo = outerHalf - 0.22;
  for (const px of mirror(bounds(southFrom, southTo, 5))) {
    kit.box(g, 0.22, totalH - 0.24, 0.15, 'limestoneTrim', { x: px, y: y0, z: outerHalf + 0.04, uv: 1.6, baseDark: 0.84, topDark: 0.98 });
  }
  for (const wx of mirror(axes(southFrom, southTo, 5))) {
    kit.deepArchedWindow(g, { w: 0.66, h: 1.14, x: wx, y: y0 + 0.46, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
    kit.biforaWindow(g, { w: 0.86, h: 1.24, x: wx, y: midCornY + 0.44, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
  }

  // 6. Ost- (+X), West- (-X) & Nordfassade (-Z): je 3+1+3 Achsen, vorspringendes Portal mit kleinem Balkon & Freitreppe!
  const sideFacades: Array<{ ry: number; withBalcony: boolean }> = [
    { ry: Math.PI / 2, withBalcony: true },   // Ost (+X, im Foto rechts voll sichtbar!)
    { ry: -Math.PI / 2, withBalcony: true },  // West (-X)
    { ry: Math.PI, withBalcony: false },      // Nord (-Z, zur Nordstraße)
  ];
  for (const { ry, withBalcony } of sideFacades) {
    const fg = new THREE.Group();
    fg.rotation.y = ry;
    g.add(fg);

    // Leicht vorspringender zentraler Portal-Risalit (w = 2,26 m, Vorsprung 0,38 m)
    kit.box(fg, 2.26, totalH - 0.10, 0.38, 'ashlar', { y: y0, z: outerHalf + 0.18, uv: 1.9, baseDark: 0.83, topDark: 0.98 });
    kit.cornice(fg, { w: 2.30, d: 0.42, h: 0.22, overhang: 0.14, y: midCornY - 0.09, z: outerHalf + 0.18, stepped: false, uv: 1.8 });
    kit.cornice(fg, { w: 2.30, d: 0.42, h: 0.30, overhang: 0.18, y: eavesY - 0.24, z: outerHalf + 0.18, stepped: true, uv: 1.8 });
    // Kassettiertes Rundbogen-Seitenportal + Freitreppe zur Straße
    kit.archedDoor(fg, {
      w: 1.32,
      h: 1.92,
      x: 0,
      y: y0,
      z: outerHalf + 0.38,
      surroundMat: 'limestoneTrim',
      doorMat: 'timber',
      coffered: true,
    });
    kit.grandStairs(fg, { w: 2.15, h: plazaH + 0.06, depth: 0.96, count: 3, y: -0.06, z: outerHalf + 1.34, cheeks: true });

    if (withBalcony) {
      // Kleiner repräsentativer Renaissance-Balkon mit sauberem hohem Bogenportal (wie an der Ostseite der Vorlage!)
      kit.balcony(fg, {
        w: 2.04,
        d: 0.56,
        x: 0,
        y: midCornY + 0.06,
        z: outerHalf + 0.36,
        withDoor: false,
      });
      kit.deepArchedWindow(fg, {
        w: 0.98,
        h: 1.56,
        x: 0,
        y: midCornY + 0.22,
        z: outerHalf + 0.38,
        depth: 0.18,
        glassMat: 'glassWarm',
        ...mul,
      });
    } else {
      kit.biforaWindow(fg, { w: 1.02, h: 1.28, x: 0, y: midCornY + 0.44, z: outerHalf + 0.38, depth: 0.16, glassMat: 'glassWarm', ...mul });
    }

    // Pilaster & je 3 symmetrische Fensterachsen links & rechts (3 + 1 + 3 = 7 Achsen, genau wie in der Vorlage!)
    for (const px of mirror(bounds(1.24, outerHalf - 0.22, 5))) {
      kit.box(fg, 0.22, totalH - 0.24, 0.15, 'limestoneTrim', { x: px, y: y0, z: outerHalf + 0.04, uv: 1.6, baseDark: 0.84, topDark: 0.98 });
    }
    for (const wx of mirror(axes(1.24, outerHalf - 0.22, 5))) {
      kit.deepArchedWindow(fg, { w: 0.70, h: 1.14, x: wx, y: y0 + 0.46, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
      kit.biforaWindow(fg, { w: 0.92, h: 1.24, x: wx, y: midCornY + 0.44, z: outerHalf, depth: 0.16, glassMat: 'glassWarm', ...mul });
    }
  }

  // 7. Majestätischer Renaissance-Uhrturm im Nordflügel (weiterentwickelter Bergfried aus Stufe 5!)
  // Schaft (EG-Hofportal + OG-Bifora) → Uhrgeschoss (4 römische Zifferblätter) → Offenes Doppelbogen-Glockengeschoss → Balustrade → Kupfer-Laterne!
  const shaftTopY = eavesY + 1.24; // 6,00 m – bündig knapp über dem Dachfirst
  kit.box(g, towerW, shaftTopY - y0, towerW, 'ashlar', { y: y0, z: towerZ, uv: 2.0, baseDark: 0.84, topDark: 0.98 });
  // Eckpilaster am Turmschaft (Hofseite voll sichtbar)
  for (let side = 0; side < 4; side++) {
    const ry = side * (Math.PI / 2);
    const nx = Math.sin(ry);
    const nz = Math.cos(ry);
    kit.pilasterRow(g, {
      count: 2,
      span: towerW - 0.34,
      h: shaftTopY - y0 - 0.22,
      y: y0,
      x: nx * (towerW * 0.5),
      z: towerZ + nz * (towerW * 0.5),
      ry,
      width: 0.26,
      depth: 0.14,
    });
  }
  // Hofseitiges Erdgeschoss-Rundbogenportal am Turmfuß (Eingang zum alten Pfalz-Kern!) + Gurtgesims + Bifora im OG
  kit.archedDoor(g, {
    w: 1.24,
    h: 1.84,
    x: 0,
    y: y0,
    z: towerFrontZ,
    surroundMat: 'limestoneTrim',
    doorMat: 'timber',
    coffered: true,
  });
  kit.cornice(g, { w: towerW, d: towerW, h: 0.20, overhang: 0.14, y: midCornY - 0.08, z: towerZ, stepped: false, uv: 1.8 });
  kit.biforaWindow(g, {
    w: 1.08,
    h: 1.28,
    x: 0,
    y: midCornY + 0.44,
    z: towerFrontZ,
    depth: 0.16,
    glassMat: 'glassWarm',
    ...mul,
  });
  // Kräftiges Übergangs-Gesims zum Uhrgeschoss (knapp über dem Dachfirst)
  kit.cornice(g, { w: towerW, d: towerW, h: 0.28, overhang: 0.22, y: shaftTopY - 0.20, z: towerZ, stepped: true, uv: 1.8 });

  // Uhrgeschoss (4 laufende Zifferblätter) + offenes Doppelbogen-Glockengeschoss darüber + Balustrade + Kupfer-Kuppel-Laterne!
  const { clockFaces, finialY } = kit.clockTowerCrown(g, {
    w: towerW - 0.06,
    stageH: 2.75,
    withBelfry: true,
    belfryH: 2.26,
    x: 0,
    y: shaftTopY + 0.06,
    z: towerZ,
    wallMat: 'ashlar',
    trimMat: 'limestoneTrim',
    glassMat: 'glassWarm',
    ribMat: 'copper',
  });
  addClockTowerHands(g, kit, daylight, anims, clockFaces);

  // Alle 3 wehenden Renaissance-Banner (Uhrturm-Spitze + 2× Balkon links/rechts der Balkontür) gemeinsam in EINEM Mesh!
  addWavingBanners(g, kit, anims, [
    { x: 0, y: finialY - 0.36, z: towerZ, ry: 0.22, w: 1.56, h: 0.70, mode: 'flag', goldTrim: true, seed: 60 },
    { x: -0.96, y: midCornY + 1.94, z: outerHalf + 0.24, w: 0.48, h: 1.44, mode: 'hanging', goldTrim: true, seed: 65 },
    { x: 0.96, y: midCornY + 1.94, z: outerHalf + 0.24, w: 0.48, h: 1.44, mode: 'hanging', goldTrim: true, seed: 67 },
  ]);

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
    default: return buildHalleStage6(kit, daylight, anims);
  }
}

export const BAU_PROBE_SPECS: Record<string, BauProbeSpec> = {
  k_hall: { id: 'halle', slotId: 'k_hall', age: 1, build: buildHalle, fixedScale: true, flipFront: false, earthYard: true, workTier: { 5: BURG_WORK } },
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
};

/** Plätze, deren Gebäude einen Hof aus Erde mitbringen. */
export const EARTH_YARDS: ReadonlySet<string> = new Set(Object.keys(BAU_PROBE_SPECS).filter((id) => BAU_PROBE_SPECS[id].earthYard));
/** Plätze, die ohne Übergang im Gras liegen. */
export const MEADOWS: ReadonlySet<string> = new Set(Object.keys(BAU_PROBE_SPECS).filter((id) => BAU_PROBE_SPECS[id].meadow));
