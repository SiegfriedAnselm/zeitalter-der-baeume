// Übernimmt rohe KI-.glb-Modelle auf dem Mac ins Projekt:
// richtet sie auf dem Boden (y = 0) mittig aus, reduziert Dreiecke auf das Handy-Budget,
// komprimiert Geometrie (Meshopt) und Texturen (WebP max. 1024 px, optional KTX2) per gltf-transform
// und gibt eine übersichtliche Tabelle (Größe & Dreiecke vorher/nachher) aus.
//
// Beispiele:
//   npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel .tmp/ki-test
//   npx tsx scripts/ki-modelle/uebernehmen.ts --quelle public/models/real/mill.glb --ziel .tmp/ki-test
//   npx tsx scripts/ki-modelle/uebernehmen.ts --quelle .tmp/ki-roh --ziel public/models/ki --max-tex 1024

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { Document, Logger, NodeIO, getBounds, type Scene } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, quantize, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import type { GebaeudeListeDatei } from './liste';
import { DEFAULT_LOD1_TRIS, generateLod1File } from './optimieren';

interface CliOptions {
  quelle: string;
  ziel: string;
  dreiecke?: number;
  maxTex: number;
  textur: 'webp' | 'ktx2' | 'keine';
  webpQualitaet: number;
  boden: boolean;
  ueberschreiben: boolean;
  mitLod: boolean;
  lodTris: number;
}

interface ModellErgebnis {
  datei: string;
  vorherKB: number;
  nachherKB: number;
  lodKB: number;
  vorherTris: number;
  nachherTris: number;
  lodTris: number;
  zielTris: number;
  texturen: number;
  status: string;
}

function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    quelle: '.tmp/ki-roh',
    ziel: 'public/models/ki',
    maxTex: 512,
    textur: 'webp',
    webpQualitaet: 78,
    boden: true,
    ueberschreiben: false,
    mitLod: true,
    lodTris: DEFAULT_LOD1_TRIS,
  };

  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--quelle' || a === '-q') opts.quelle = next();
    else if (a === '--ziel' || a === '-z') opts.ziel = next();
    else if (a === '--dreiecke' || a === '-d') opts.dreiecke = Number(next());
    else if (a === '--max-tex') opts.maxTex = Number(next());
    else if (a === '--textur') opts.textur = next() as CliOptions['textur'];
    else if (a === '--qualitaet') opts.webpQualitaet = Number(next());
    else if (a === '--lod-tris') opts.lodTris = Number(next());
    else if (a === '--ohne-lod') opts.mitLod = false;
    else if (a === '--kein-boden') opts.boden = false;
    else if (a === '--ueberschreiben') opts.ueberschreiben = true;
    else if (a === '--hilfe' || a === '-h') {
      console.log(
        [
          'Aufruf: npx tsx scripts/ki-modelle/uebernehmen.ts [Optionen]',
          '  --quelle <pfad>      Ordner mit Roh-.glb oder einzelne .glb-Datei (Standard: .tmp/ki-roh)',
          '  --ziel <ordner>      Zielordner (Standard: public/models/ki; zum Testen z. B. .tmp/ki-test)',
          '  --dreiecke <zahl>    Feste Dreiecke-Obergrenze (sonst Wert aus gebaeude.json bzw. 10000)',
          '  --max-tex <px>       Maximale Texturgröße in Pixeln (Standard: 512)',
          '  --textur <art>       webp (Standard) | ktx2 (braucht toktx) | keine',
          '  --qualitaet <1-100>  WebP-Qualität (Standard: 78)',
          `  --lod-tris <zahl>    Dreiecks-Ziel für automatisches LOD1 unter lod/ (Standard: ${DEFAULT_LOD1_TRIS})`,
          '  --ohne-lod           Kein LOD1 unter lod/ erzeugen',
          '  --kein-boden         Modell nicht automatisch auf (0,0,0) zentrieren/erden',
          '  --ueberschreiben     Vorhandene Zieldateien überschreiben',
        ].join('\n'),
      );
      process.exit(0);
    }
  }
  return opts;
}

function loadTriangleTargets(): Map<string, number> {
  const map = new Map<string, number>();
  const jsonPath = resolve(process.cwd(), 'scripts/ki-modelle/gebaeude.json');
  if (!existsSync(jsonPath)) return map;
  const parsed = JSON.parse(readFileSync(jsonPath, 'utf8')) as GebaeudeListeDatei;
  for (const g of parsed.gebaeude) {
    map.set(g.id.toLowerCase(), g.zielDreiecke);
    for (const p of g.plaetze) map.set(p.toLowerCase(), g.zielDreiecke);
  }
  return map;
}

/**
 * Wurde ein Modell auf dem PC mit `erzeugen.py --dreiecke N` erzeugt (z. B. 40000 für Strohdächer),
 * steht N in der manifest.json neben den Roh-Dateien. Dann gilt N als Ziel, damit die Feinheiten bleiben.
 */
function addPcTriangleTargets(map: Map<string, number>, quelle: string): void {
  const dir = resolve(process.cwd(), quelle);
  const path = existsSync(dir) && statSync(dir).isDirectory() ? join(dir, 'manifest.json') : join(dirname(dir), 'manifest.json');
  if (!existsSync(path)) return;
  const parsed = JSON.parse(readFileSync(path, 'utf8')) as { modelle?: Record<string, { dreiecke?: number }> };
  for (const [id, m] of Object.entries(parsed.modelle ?? {})) {
    const key = id.toLowerCase();
    if (typeof m.dreiecke === 'number' && m.dreiecke > (map.get(key) ?? 0)) map.set(key, m.dreiecke);
  }
}

function countTriangles(doc: Document): number {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      if (idx) {
        tris += Math.floor(idx.getCount() / 3);
      } else {
        const pos = prim.getAttribute('POSITION');
        if (pos) tris += Math.floor(pos.getCount() / 3);
      }
    }
  }
  return tris;
}

/** Zentriert die Szene auf X=0, Z=0 und stellt die Unterkante sauber auf Y=0. */
function centerAndGroundScene(doc: Document, scene: Scene): void {
  const bounds = getBounds(scene);
  if (!Number.isFinite(bounds.min[0]) || !Number.isFinite(bounds.max[0])) return;
  const cx = (bounds.min[0] + bounds.max[0]) / 2;
  const minY = bounds.min[1];
  const cz = (bounds.min[2] + bounds.max[2]) / 2;
  if (Math.abs(cx) < 1e-4 && Math.abs(minY) < 1e-4 && Math.abs(cz) < 1e-4) return;

  const wrapper = doc.createNode('ground_root').setTranslation([-cx, -minY, -cz]);
  const children = [...scene.listChildren()];
  for (const child of children) {
    scene.removeChild(child);
    wrapper.addChild(child);
  }
  scene.addChild(wrapper);
}

function collectInputFiles(quelle: string): string[] {
  const abs = resolve(process.cwd(), quelle);
  if (!existsSync(abs)) {
    throw new Error(`Quelle nicht gefunden: ${abs}`);
  }
  const st = statSync(abs);
  if (st.isFile()) {
    if (extname(abs).toLowerCase() !== '.glb') throw new Error(`Keine .glb-Datei: ${abs}`);
    return [abs];
  }
  return readdirSync(abs)
    .filter((f) => extname(f).toLowerCase() === '.glb')
    .sort()
    .map((f) => join(abs, f));
}

function compressKtx2WithCli(glbPath: string, maxTex: number): void {
  // Prüfen, ob toktx installiert ist (Khronos KTX-Software)
  try {
    execFileSync('which', ['toktx'], { stdio: 'ignore' });
  } catch {
    throw new Error(
      "Für '--textur ktx2' wird 'toktx' (Khronos KTX-Software) benötigt.\n" +
        'Entweder KTX-Software installieren oder den Standard --textur webp nutzen (läuft sofort ohne Zusatzsoftware).',
    );
  }
  // Nutzt das lokal installierte gltf-transform CLI für ETC1S/UASTC-KTX2
  execFileSync(
    'npx',
    ['gltf-transform', 'etc1s', glbPath, glbPath, '--quality', '180', '--resize', `${maxTex}x${maxTex}`],
    { stdio: 'inherit' },
  );
}

async function processFile(
  io: NodeIO,
  srcPath: string,
  zielDir: string,
  opts: CliOptions,
  targetMap: Map<string, number>,
): Promise<ModellErgebnis> {
  const fileName = basename(srcPath);
  const slug = basename(srcPath, '.glb').replace(/_s[123]$/, '').toLowerCase();
  const dstPath = join(zielDir, fileName);
  const lodDir = join(zielDir, 'lod');
  const lodPath = join(lodDir, fileName);

  const vorherKB = statSync(srcPath).size / 1024;
  const zielTris = opts.dreiecke ?? targetMap.get(slug) ?? 10000;

  if (!opts.ueberschreiben && existsSync(dstPath)) {
    const existingDoc = await io.read(dstPath);
    const nachherKB = statSync(dstPath).size / 1024;
    const nachherTris = countTriangles(existingDoc);
    let lodKB = 0;
    let lodTris = 0;
    let status = 'ÜBERSPRUNGEN';
    if (opts.mitLod) {
      mkdirSync(lodDir, { recursive: true });
      if (!existsSync(lodPath)) {
        const res = await generateLod1File(io, dstPath, lodPath, opts.lodTris);
        lodKB = res.lodKB;
        lodTris = res.lodTris;
        status = 'LOD1 NACHGEHOLT';
      } else {
        lodKB = statSync(lodPath).size / 1024;
        lodTris = countTriangles(await io.read(lodPath));
      }
    }
    return {
      datei: fileName,
      vorherKB,
      nachherKB,
      lodKB,
      vorherTris: nachherTris,
      nachherTris,
      lodTris,
      zielTris,
      texturen: existingDoc.getRoot().listTextures().length,
      status,
    };
  }

  const doc = await io.read(srcPath);
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const vorherTris = countTriangles(doc);

  // 1. Auf den Boden stellen und zentrieren
  if (opts.boden) {
    const scene = doc.getRoot().getDefaultScene() ?? doc.getRoot().listScenes()[0];
    if (scene) centerAndGroundScene(doc, scene);
  }

  // 2. Aufräumen & doppelte Vertices verschweißen
  await doc.transform(dedup(), prune(), weld());

  // 3. Dreiecke reduzieren, falls über Zielbudget
  let curTris = countTriangles(doc);
  if (curTris > zielTris) {
    const ratio = Math.max(0.05, Math.min(0.99, zielTris / curTris));
    await doc.transform(
      simplify({
        simplifier: MeshoptSimplifier,
        ratio,
        error: 0.01,
        lockBorder: false,
      }),
    );
    curTris = countTriangles(doc);
    // Zweiter sanfter Durchgang, falls noch deutlich über Ziel
    if (curTris > zielTris * 1.25) {
      const ratio2 = Math.max(0.1, Math.min(0.95, zielTris / curTris));
      await doc.transform(
        simplify({
          simplifier: MeshoptSimplifier,
          ratio: ratio2,
          error: 0.05,
          lockBorder: false,
        }),
      );
    }
  }

  // KI-Modelle haben dünne Dächer und offene Stellen ohne Rückseite: beidseitig zeichnen,
  // sonst sieht man durch Löcher im Dach dunkle Flecken (Test 17.12.2026)
  for (const mat of doc.getRoot().listMaterials()) mat.setDoubleSided(true);

  // 4. Texturen verkleinern & komprimieren
  const texCount = doc.getRoot().listTextures().length;
  if (texCount > 0 && opts.textur === 'webp') {
    doc.createExtension(EXTTextureWebP).setRequired(false);
    await doc.transform(
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [opts.maxTex, opts.maxTex],
        quality: opts.webpQualitaet,
      }),
    );
  } else if (texCount > 0 && opts.textur === 'keine') {
    await doc.transform(
      textureCompress({
        encoder: sharp,
        resize: [opts.maxTex, opts.maxTex],
      }),
    );
  }

  // 5. Meshopt-Geometrie-Kompression (12/8/11-Bit Quantisierung, schnelle Dekodierung auf Handy-CPUs)
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  await doc.transform(
    prune(),
    quantize({ quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 11 }),
    meshopt({
      encoder: MeshoptEncoder,
      level: 'medium',
    }),
  );

  await io.write(dstPath, doc);

  if (texCount > 0 && opts.textur === 'ktx2') {
    compressKtx2WithCli(dstPath, opts.maxTex);
  }

  // 6. Passendes LOD1 gleich mit erzeugen (für Fernzoom & Sparmodus)
  let lodKB = 0;
  let lodTris = 0;
  if (opts.mitLod) {
    mkdirSync(lodDir, { recursive: true });
    const res = await generateLod1File(io, dstPath, lodPath, opts.lodTris);
    lodKB = res.lodKB;
    lodTris = res.lodTris;
  }

  const nachherKB = statSync(dstPath).size / 1024;
  const nachherTris = countTriangles(doc);
  let status = 'OK';
  if (nachherKB > 500) status = 'GROSS (>500 KB)';
  else if (nachherTris > zielTris * 1.35) status = `TRIS > ${zielTris}`;

  return {
    datei: fileName,
    vorherKB,
    nachherKB,
    lodKB,
    vorherTris,
    nachherTris,
    lodTris,
    zielTris,
    texturen: texCount,
    status,
  };
}

function printSummary(rows: ModellErgebnis[], zielDir: string, opts: CliOptions): void {
  console.log(`\n=== Übersicht (${rows.length} Dateien → ${zielDir}, Meshopt + ${opts.textur.toUpperCase()} ≤ ${opts.maxTex}px${opts.mitLod ? `, LOD1 ≤ ${opts.lodTris} Tris` : ''}) ===`);
  const header = `${'Datei'.padEnd(22)} | ${'Vorher'.padStart(9)} | ${'LOD0'.padStart(9)} | ${'LOD1'.padStart(7)} | ${'Dreiecke'.padStart(19)} | ${'Tex'.padStart(3)} | Status`;
  console.log(header);
  console.log('-'.repeat(header.length));

  let sumBefore = 0;
  let sumAfter = 0;
  let sumLod = 0;
  for (const r of rows) {
    sumBefore += r.vorherKB;
    sumAfter += r.nachherKB;
    sumLod += r.lodKB;
    const trisStr = `${r.vorherTris} → ${r.nachherTris}`;
    const lodStr = r.lodKB > 0 ? `${r.lodKB.toFixed(0)} KB` : '–';
    console.log(
      `${r.datei.padEnd(22)} | ${(r.vorherKB.toFixed(1) + ' KB').padStart(9)} | ${(r.nachherKB.toFixed(1) + ' KB').padStart(9)} | ${lodStr.padStart(7)} | ${trisStr.padStart(19)} | ${String(r.texturen).padStart(3)} | ${r.status}`,
    );
  }

  console.log('-'.repeat(header.length));
  console.log(
    `${'GESAMT'.padEnd(22)} | ${(sumBefore.toFixed(1) + ' KB').padStart(9)} | ${(sumAfter.toFixed(1) + ' KB').padStart(9)} | ${(sumLod.toFixed(0) + ' KB').padStart(7)} |`,
  );
}

async function main(): Promise<void> {
  const opts = parseArgs(process.argv.slice(2));
  const files = collectInputFiles(opts.quelle);
  if (files.length === 0) {
    console.log(`Keine .glb-Dateien in ${opts.quelle} gefunden.`);
    return;
  }

  const zielDir = resolve(process.cwd(), opts.ziel);
  mkdirSync(zielDir, { recursive: true });

  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);

  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });

  const targetMap = loadTriangleTargets();
  addPcTriangleTargets(targetMap, opts.quelle);
  const rows: ModellErgebnis[] = [];

  for (const f of files) {
    rows.push(await processFile(io, f, zielDir, opts, targetMap));
  }
  printSummary(rows, opts.ziel, opts);
  writeManifest(zielDir);
}

/**
 * Schreibt `modelle.json` im Zielordner: die Liste, aus der die Karte ihre KI-Modelle lädt (src/map3d/ki.ts).
 * Von Hand gesetzte Werte (`drehung`, `groesse`) bleiben erhalten; Einträge ohne Datei fliegen raus.
 */
function writeManifest(zielDir: string): void {
  const path = join(zielDir, 'modelle.json');
  const old: { lod?: string; modelle?: Record<string, Record<string, unknown>> } = existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {};
  const modelle: Record<string, Record<string, unknown>> = {};
  const files = readdirSync(zielDir).filter((f) => extname(f).toLowerCase() === '.glb').sort();
  for (const f of files) {
    const key = basename(f, extname(f));
    modelle[key] = old.modelle?.[key] ?? {};
  }
  const out: Record<string, unknown> = {
    hinweis: 'Von uebernehmen.ts geschrieben. drehung (Grad) und groesse (Faktor) je Modell dürfen von Hand gesetzt werden.',
  };
  if (old.lod || existsSync(join(zielDir, 'lod'))) out.lod = old.lod ?? 'lod/';
  out.modelle = modelle;
  writeFileSync(path, JSON.stringify(out, null, 2) + '\n', 'utf8');
  console.log(`modelle.json: ${files.length} Modelle für die Karte eingetragen (${path}).`);
}

main().catch((err) => {
  console.error('Fehler beim Übernehmen:', err instanceof Error ? err.message : err);
  process.exit(1);
});
