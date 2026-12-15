// Erzeugt scripts/ki-modelle/gebaeude.json aus src/data/map.ts (abgeglichen mit docs/KARTE.md).
// Aufruf: npx tsx scripts/ki-modelle/liste.ts

import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { mapSectors, mapSlots, mapTowerNodes, type MapSlotDef } from '../../src/data/map';
import {
  BUILDING_PROMPTS,
  DEFAULT_TIER_VARIANTS,
  EPOCH_STYLES,
  MOVABLE_BUILDINGS,
  STYLE_FRAME,
  TIERED_BUILDING_IDS,
  buildPrompt,
  type Bauart,
  type MovablePartInfo,
} from './stil';

export interface GebaeudeStufe {
  stufe: 1 | 2 | 3;
  dateiSuffix: string;
  prompt: string;
}

export interface GebaeudeEintrag {
  /** Primäre Modell-ID (Dateiname ohne .glb, z. B. campfire, bloomery, mill). */
  id: string;
  /** Zugeordnete Platz-IDs aus src/data/map.ts. */
  plaetze: string[];
  /** Deutscher Name im Spiel. */
  name: string;
  /** Weitere Namen (aka), falls vorhanden. */
  aka?: string[];
  /** Epoche 1–10. */
  epoche: number;
  epocheName: string;
  /** Sektor / Produktionskette. */
  ketteId: string;
  ketteName: string;
  /** Ring (kern | stadt | ring) oder turm. */
  ring: string;
  /** Art des Objekts (gebaeude | zone | wunder | turm). */
  kategorie: 'gebaeude' | 'zone' | 'wunder' | 'turm';
  /** Fußabdruck-Radius in Metern aus map.ts. */
  groesseMeter: number;
  /** Bereits als Knoten im Spiel vorhanden oder noch geplant. */
  status: 'vorhanden' | 'geplant';
  /** Bisheriges prozedurales Modell in map.ts (falls gesetzt). */
  bisherigesModell?: string;
  /** Ob das Objekt komplett statisch ist ('fest') oder ein separates bewegliches 3D-Teil braucht ('beweglich'). */
  bauart: Bauart;
  /** Angaben zum separaten beweglichen 3D-Bauteil (nur bei bauart === 'beweglich'). */
  beweglichesTeil?: MovablePartInfo;
  /** Empfohlenes Dreiecke-Ziel nach Mac-Optimierung mit gltf-transform. */
  zielDreiecke: number;
  /** Fertiger englischer Bild-Prompt aus dem zentralen Stil-Rahmen. */
  prompt: string;
  /** Optionale Stufen-Varianten (I / II / III) für Gebäude mit sichtbarem Stufen-Wachstum. */
  stufen?: GebaeudeStufe[];
}

export interface GebaeudeListeDatei {
  erzeugtAm: string;
  quelle: string;
  stilRahmen: typeof STYLE_FRAME;
  epochenStile: typeof EPOCH_STYLES;
  anzahl: number;
  anzahlFest: number;
  anzahlBeweglich: number;
  gebaeude: GebaeudeEintrag[];
}

const SECTOR_NAMES = new Map<string, string>([
  ['kern', 'Kern (Dorfplatz, Wohnen, Wissen, Glaube, Militär)'],
  ...mapSectors.map((s) => [s.id, s.name] as const),
]);

const TOWER_META: Record<string, { name: string; epoche: number }> = {
  tw_wood: { name: 'Holzturm', epoche: 1 },
  tw_bow: { name: 'Bogenturm', epoche: 3 },
  tw_ballista: { name: 'Ballistenturm', epoche: 4 },
  tw_fire: { name: 'Feuerturm', epoche: 5 },
  tw_trebuchet: { name: 'Trebuchet-Turm', epoche: 5 },
  tw_cannon: { name: 'Kanonenturm', epoche: 6 },
  tw_mortar: { name: 'Mörserturm', epoche: 7 },
  tw_tesla: { name: 'Teslaturm', epoche: 8 },
  tw_laser: { name: 'Laserturm', epoche: 9 },
};

/** Bestimmt die saubere Modell-ID für einen Platz (dedupliziert Wasserräder & Ley-Brunnen). */
function modelKeyForSlot(slot: MapSlotDef): string {
  if (slot.id === 'k_hall') return 'hall';
  if (slot.node && /^waterwheel\d+$/.test(slot.node)) return 'waterwheel';
  if (slot.planned === 'leywell') return 'leywell';
  return slot.node ?? slot.planned ?? slot.id;
}

function classifySlot(slot: MapSlotDef): 'gebaeude' | 'zone' | 'wunder' {
  const key = slot.node ?? slot.planned ?? '';
  if (key.startsWith('w_') || slot.name.includes('(Wunder)')) return 'wunder';
  if (slot.ring === 'ring' && slot.size >= 6.5) return 'zone';
  return 'gebaeude';
}

/** Handyfreundliches Dreiecke-Ziel je Objektgröße und Bedeutung. */
function targetTriangles(kategorie: GebaeudeEintrag['kategorie'], groesseMeter: number, id: string): number {
  if (kategorie === 'wunder' || id === 'hall') return 14000;
  if (kategorie === 'turm') return 7000;
  if (id === 'campfire' || id === 'well' || id === 'stonecollector') return 6000;
  if (groesseMeter >= 6) return 12000;
  return 9000;
}

function fallbackDesc(name: string, sectorName: string): string {
  return `a realistic historical ${name} structure belonging to the ${sectorName} craft sector`;
}

function main(): void {
  const root = process.cwd();
  const karteMdPath = resolve(root, 'docs/KARTE.md');
  if (!existsSync(karteMdPath)) {
    throw new Error(`docs/KARTE.md nicht gefunden unter ${karteMdPath}`);
  }
  const karteMd = readFileSync(karteMdPath, 'utf8');

  const grouped = new Map<string, MapSlotDef[]>();
  let missingInKarteMd = 0;

  for (const slot of mapSlots) {
    if (slot.reserve) continue;
    if (!karteMd.includes(`| ${slot.id} |`)) missingInKarteMd++;
    const key = modelKeyForSlot(slot);
    const list = grouped.get(key) ?? [];
    list.push(slot);
    grouped.set(key, list);
  }

  const eintraege: GebaeudeEintrag[] = [];
  let fallbackPrompts = 0;

  for (const [id, slots] of grouped) {
    const first = slots[0];
    const kategorie = classifySlot(first);
    const epoche = first.age;
    const epocheName = EPOCH_STYLES[epoche]?.name ?? `Epoche ${epoche}`;
    const ketteName = SECTOR_NAMES.get(first.sector) ?? first.sector;
    const desc = BUILDING_PROMPTS[id];
    if (!desc) fallbackPrompts++;

    const prompt = buildPrompt(epoche, desc ?? fallbackDesc(first.name, ketteName), undefined, id);
    const zielDreiecke = targetTriangles(kategorie, first.size, id);
    const movable = MOVABLE_BUILDINGS[id];
    const entry: GebaeudeEintrag = {
      id,
      plaetze: slots.map((s) => s.id),
      name: first.name,
      ...(first.aka?.length ? { aka: first.aka } : {}),
      epoche,
      epocheName,
      ketteId: first.sector,
      ketteName,
      ring: first.ring,
      kategorie,
      groesseMeter: first.size,
      status: first.node || first.id === 'k_hall' ? 'vorhanden' : 'geplant',
      ...(first.model ? { bisherigesModell: first.model } : {}),
      bauart: movable ? 'beweglich' : 'fest',
      ...(movable ? { beweglichesTeil: movable } : {}),
      zielDreiecke,
      prompt,
    };

    if (TIERED_BUILDING_IDS.has(id)) {
      entry.stufen = DEFAULT_TIER_VARIANTS.map((t) => ({
        stufe: t.stufe,
        dateiSuffix: `_s${t.stufe}`,
        prompt: buildPrompt(epoche, desc ?? fallbackDesc(first.name, ketteName), t.zusatz, id),
      }));
    }

    eintraege.push(entry);
  }

  // Die 9 Turmtypen aus mapTowerNodes ebenfalls aufnehmen
  for (const twId of mapTowerNodes) {
    const meta = TOWER_META[twId] ?? { name: twId, epoche: 1 };
    const desc = BUILDING_PROMPTS[twId];
    if (!desc) fallbackPrompts++;
    const movable = MOVABLE_BUILDINGS[twId];
    eintraege.push({
      id: twId,
      plaetze: [twId],
      name: meta.name,
      epoche: meta.epoche,
      epocheName: EPOCH_STYLES[meta.epoche]?.name ?? `Epoche ${meta.epoche}`,
      ketteId: 'verteidigung',
      ketteName: 'Verteidigung (Türme)',
      ring: 'mauer',
      kategorie: 'turm',
      groesseMeter: 1.8,
      status: 'vorhanden',
      bauart: movable ? 'beweglich' : 'fest',
      ...(movable ? { beweglichesTeil: movable } : {}),
      zielDreiecke: targetTriangles('turm', 1.8, twId),
      prompt: buildPrompt(meta.epoche, desc ?? fallbackDesc(meta.name, 'defense'), undefined, twId),
    });
  }

  // Stabil sortieren: Epoche aufsteigend, dann Kategorie, dann ID
  eintraege.sort((a, b) => a.epoche - b.epoche || a.ketteId.localeCompare(b.ketteId) || a.id.localeCompare(b.id));

  const anzahlBeweglich = eintraege.filter((e) => e.bauart === 'beweglich').length;
  const anzahlFest = eintraege.length - anzahlBeweglich;

  const out: GebaeudeListeDatei = {
    erzeugtAm: new Date().toISOString(),
    quelle: 'src/data/map.ts + docs/KARTE.md + scripts/ki-modelle/stil.ts',
    stilRahmen: STYLE_FRAME,
    epochenStile: EPOCH_STYLES,
    anzahl: eintraege.length,
    anzahlFest,
    anzahlBeweglich,
    gebaeude: eintraege,
  };

  const outPath = resolve(root, 'scripts/ki-modelle/gebaeude.json');
  writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

  const vorhanden = eintraege.filter((e) => e.status === 'vorhanden').length;
  const geplant = eintraege.filter((e) => e.status === 'geplant').length;
  const perEpoch = new Map<number, number>();
  for (const e of eintraege) perEpoch.set(e.epoche, (perEpoch.get(e.epoche) ?? 0) + 1);

  console.log(
    `gebaeude.json geschrieben: ${eintraege.length} Einträge (${vorhanden} vorhanden, ${geplant} geplant; ${anzahlFest} fest, ${anzahlBeweglich} beweglich)`,
  );
  console.log(
    'Je Epoche:',
    [...perEpoch.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([ep, n]) => `E${ep}:${n}`)
      .join(' · '),
  );
  if (missingInKarteMd > 0) console.warn(`Warnung: ${missingInKarteMd} Plätze nicht in docs/KARTE.md gefunden.`);
  if (fallbackPrompts > 0) console.warn(`Hinweis: ${fallbackPrompts} Einträge nutzen Fallback-Prompt (in stil.ts ergänzen).`);
  else console.log('Alle Einträge haben eigene, handgeschriebene Beschreibungen in stil.ts (0 Fallbacks).');
}

main();
