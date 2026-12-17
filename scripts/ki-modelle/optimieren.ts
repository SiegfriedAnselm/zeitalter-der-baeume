// Nachbearbeitung & LOD-Erzeugung für übernommene KI-Modelle (Phase 6.5):
// 1. Optimiert die Hauptmodelle (LOD0) 100 % UV-treu auf 512 px WebP + Meshopt (12/8/11-Bit Quantisierung),
//    damit die Nahansicht scharf bleibt und jede Epoche samt Grundlage klar unter 15 MB liegt.
// 2. Erzeugt für jedes Modell eine form- und farbtreue Fern-Stufe (LOD1) unter `<ziel>/lod/<id>.glb`:
//    - Bäckt die BaseColor-Textur mit 3×3-Gutter-Filter linear in `COLOR_0` und übernimmt die echte
//      Durchschnitts-Rauheit/Metalligkeit aus der MetallicRoughness-Textur.
//    - Verschweißt doppelte UV-Naht-Vertices nach Position zu einem wasserdichten Netz, sodass
//      `MeshoptSimplifier.simplifyWithAttributes` ohne `simplifySloppy` sauber auf ~3.800–4.000 Dreiecke
//      vereinfacht (~30–40 KB/Modell, Silhouette und Farbkanten bleiben sauber erhalten).
// 3. Trägt `lod: "lod/"` in `modelle.json` ein (handgesetzte `drehung`/`groesse` bleiben erhalten).
//
// Aufruf:
//   npx tsx scripts/ki-modelle/optimieren.ts --quelle public/models/ki --ziel public/models/ki

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { basename, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Document, Logger, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, dequantize, meshopt, prune, quantize, textureCompress } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

export const DEFAULT_LOD1_TRIS = 4000;

interface OptCli {
  quelle: string;
  ziel: string;
  maxTex: number;
  webpQualitaet: number;
  lodTris: number;
  nur?: Set<string>;
  nurLod: boolean;
  repackTex: boolean;
}

function parseArgs(argv: string[]): OptCli {
  const opts: OptCli = {
    quelle: 'public/models/ki',
    ziel: 'public/models/ki',
    maxTex: 512,
    webpQualitaet: 80,
    lodTris: DEFAULT_LOD1_TRIS,
    nurLod: false,
    repackTex: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--quelle' || a === '-q') opts.quelle = next();
    else if (a === '--ziel' || a === '-z') opts.ziel = next();
    else if (a === '--max-tex') { opts.maxTex = Number(next()); opts.repackTex = true; }
    else if (a === '--qualitaet') { opts.webpQualitaet = Number(next()); opts.repackTex = true; }
    else if (a === '--lod-tris') opts.lodTris = Number(next());
    else if (a === '--nur') opts.nur = new Set(next().split(',').map((s) => s.trim().toLowerCase()).filter(Boolean));
    else if (a === '--nur-lod') opts.nurLod = true;
    else if (a === '--repack-tex') opts.repackTex = true;
  }
  return opts;
}

export function countTriangles(doc: Document): number {
  let tris = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const idx = prim.getIndices();
      tris += idx ? Math.floor(idx.getCount() / 3) : Math.floor((prim.getAttribute('POSITION')?.getCount() ?? 0) / 3);
    }
  }
  return tris;
}

const srgbToLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));

/**
 * Bäckt die BaseColor-Textur linear in `COLOR_0`, verschweißt UV-Naht-Vertices nach Position zu einem
 * wasserdichten Netz und vereinfacht form- und farbtreu mit `simplifyWithAttributes` (ohne `simplifySloppy`!).
 * Ergebnis: ~3.600–4.200 Dreiecke, ~30–40 KB, klare Silhouette, unverfälschte Farben und Materialwerte.
 */
export async function buildWeldedLod1(doc: Document, targetTris = DEFAULT_LOD1_TRIS): Promise<void> {
  await doc.transform(dequantize(), dedup(), prune());
  const curTotal = countTriangles(doc);
  const ratio = curTotal > targetTris ? targetTris / curTotal : 1;

  for (const mesh of doc.getRoot().listMeshes()) {
    for (const prim of mesh.listPrimitives()) {
      const pos = prim.getAttribute('POSITION');
      const uv = prim.getAttribute('TEXCOORD_0');
      const idxAcc = prim.getIndices();
      const mat = prim.getMaterial();
      if (!pos || !idxAcc) continue;

      const posArr = pos.getArray();
      const idxArr = idxAcc.getArray();
      if (!posArr || !idxArr) continue;

      const vCount = pos.getCount();
      const rawColors = new Float32Array(vCount * 3);
      const factor = mat?.getBaseColorFactor() ?? [1, 1, 1, 1];
      const texBytes = mat?.getBaseColorTexture()?.getImage();

      // Echte durchschnittliche Rauheit/Metalligkeit aus der MetallicRoughness-Textur übernehmen
      let avgRough = mat ? mat.getRoughnessFactor() : 0.85;
      let avgMetal = mat ? mat.getMetallicFactor() : 0.04;
      const mrBytes = mat?.getMetallicRoughnessTexture()?.getImage();
      if (mrBytes && mat) {
        const { data } = await sharp(Buffer.from(mrBytes)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        let sr = 0, sm = 0;
        const cnt = Math.max(1, data.length / 4);
        for (let i = 0; i < data.length; i += 4) {
          sr += data[i + 1];
          sm += data[i + 2];
        }
        avgRough = (sr / cnt / 255) * mat.getRoughnessFactor();
        avgMetal = (sm / cnt / 255) * mat.getMetallicFactor();
      } else if (mat) {
        avgRough = Math.max(0.55, avgRough);
        avgMetal = Math.min(0.4, avgMetal);
      }

      if (texBytes && uv?.getArray()) {
        const { data, info } = await sharp(Buffer.from(texBytes)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const w = info.width;
        const h = info.height;
        const uvArr = uv.getArray()!;
        for (let i = 0; i < vCount; i++) {
          const u = ((uvArr[i * 2] % 1) + 1) % 1;
          const v = ((uvArr[i * 2 + 1] % 1) + 1) % 1;
          const px = Math.min(w - 1, Math.max(0, Math.round(u * (w - 1))));
          const py = Math.min(h - 1, Math.max(0, Math.round(v * (h - 1))));
          // Sanfter 3×3-Filter (Zentrum 4× gewichtet), schwarze UV-Gutter-Pixel (<18) überspringen
          let sr = 0, sg = 0, sb = 0, sw = 0;
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const nx = Math.min(w - 1, Math.max(0, px + dx));
              const ny = Math.min(h - 1, Math.max(0, py + dy));
              const o = (ny * w + nx) * 4;
              const pr = data[o], pg = data[o + 1], pb = data[o + 2];
              if (pr + pg + pb < 18) continue;
              const weight = dx === 0 && dy === 0 ? 4 : 1;
              sr += pr * weight;
              sg += pg * weight;
              sb += pb * weight;
              sw += weight;
            }
          }
          const o0 = (py * w + px) * 4;
          const r = sw > 0 ? sr / sw : data[o0];
          const g = sw > 0 ? sg / sw : data[o0 + 1];
          const b = sw > 0 ? sb / sw : data[o0 + 2];
          rawColors[i * 3] = srgbToLin(r / 255) * factor[0];
          rawColors[i * 3 + 1] = srgbToLin(g / 255) * factor[1];
          rawColors[i * 3 + 2] = srgbToLin(b / 255) * factor[2];
        }
      } else {
        for (let i = 0; i < vCount; i++) {
          rawColors[i * 3] = factor[0];
          rawColors[i * 3 + 1] = factor[1];
          rawColors[i * 3 + 2] = factor[2];
        }
      }

      // UV-Naht-Duplikate nach Position verschweißen (Toleranz 0,5 mm bei ~2-m-Modell → wasserdichtes Netz!)
      const norAttr = prim.getAttribute('NORMAL');
      const norArr = norAttr?.getArray() ?? null;
      const weldMap = new Map<string, number>();
      const oldToWelded = new Uint32Array(vCount);
      const accPos: number[] = [];
      const accCol: number[] = [];
      const accNor: number[] = [];
      const accCnt: number[] = [];
      const Q = 2000;

      for (let i = 0; i < vCount; i++) {
        const x = posArr[i * 3], y = posArr[i * 3 + 1], z = posArr[i * 3 + 2];
        const key = `${Math.round(x * Q)},${Math.round(y * Q)},${Math.round(z * Q)}`;
        let wi = weldMap.get(key);
        if (wi === undefined) {
          wi = accCnt.length;
          weldMap.set(key, wi);
          accPos.push(x, y, z);
          accCol.push(rawColors[i * 3], rawColors[i * 3 + 1], rawColors[i * 3 + 2]);
          if (norArr) accNor.push(norArr[i * 3], norArr[i * 3 + 1], norArr[i * 3 + 2]);
          accCnt.push(1);
        } else {
          accCol[wi * 3] += rawColors[i * 3];
          accCol[wi * 3 + 1] += rawColors[i * 3 + 1];
          accCol[wi * 3 + 2] += rawColors[i * 3 + 2];
          if (norArr) {
            accNor[wi * 3] += norArr[i * 3];
            accNor[wi * 3 + 1] += norArr[i * 3 + 1];
            accNor[wi * 3 + 2] += norArr[i * 3 + 2];
          }
          accCnt[wi]++;
        }
        oldToWelded[i] = wi;
      }

      const wCount = accCnt.length;
      const wPos = new Float32Array(accPos);
      const wCol = new Float32Array(wCount * 3);
      const wNor = norArr ? new Float32Array(wCount * 3) : null;
      for (let i = 0; i < wCount; i++) {
        const c = accCnt[i];
        wCol[i * 3] = accCol[i * 3] / c;
        wCol[i * 3 + 1] = accCol[i * 3 + 1] / c;
        wCol[i * 3 + 2] = accCol[i * 3 + 2] / c;
        if (wNor) {
          const nx = accNor[i * 3], ny = accNor[i * 3 + 1], nz = accNor[i * 3 + 2];
          const len = Math.hypot(nx, ny, nz) || 1;
          wNor[i * 3] = nx / len;
          wNor[i * 3 + 1] = ny / len;
          wNor[i * 3 + 2] = nz / len;
        }
      }

      const wIdxList: number[] = [];
      for (let i = 0; i < idxArr.length; i += 3) {
        const a = oldToWelded[idxArr[i]];
        const b = oldToWelded[idxArr[i + 1]];
        const c = oldToWelded[idxArr[i + 2]];
        if (a !== b && b !== c && a !== c) wIdxList.push(a, b, c);
      }
      let finalIdx: Uint32Array = new Uint32Array(wIdxList);

      // Form- und farbtreue Vereinfachung auf dem verschweißten Netz – niemals simplifySloppy!
      const primTris = Math.floor(finalIdx.length / 3);
      const wantTris = Math.max(240, Math.round(primTris * ratio));
      if (primTris > wantTris) {
        const targetIdx = wantTris * 3;
        const attrs = new Float32Array(wCount * 6);
        for (let i = 0; i < wCount; i++) {
          attrs[i * 6] = wCol[i * 3];
          attrs[i * 6 + 1] = wCol[i * 3 + 1];
          attrs[i * 6 + 2] = wCol[i * 3 + 2];
          if (wNor) {
            attrs[i * 6 + 3] = wNor[i * 3];
            attrs[i * 6 + 4] = wNor[i * 3 + 1];
            attrs[i * 6 + 5] = wNor[i * 3 + 2];
          }
        }
        const weights = [0.75, 0.75, 0.75, 0.25, 0.25, 0.25];
        let [simpIdx] = MeshoptSimplifier.simplifyWithAttributes(
          finalIdx, wPos, 3, attrs, 6, weights, null, targetIdx, 0.06, ['Prune'],
        );
        // Falls ein sehr feines 40k-Modell noch deutlich über Ziel liegt, sanfter zweiter Durchgang
        if (simpIdx.length / 3 > wantTris * 1.35) {
          const [simp2] = MeshoptSimplifier.simplifyWithAttributes(
            finalIdx, wPos, 3, attrs, 6, [0.55, 0.55, 0.55, 0.18, 0.18, 0.18], null, targetIdx, 0.12, ['Prune'],
          );
          if (simp2.length >= 240 * 3 && simp2.length < simpIdx.length) simpIdx = simp2;
        }
        finalIdx = simpIdx;
      }

      const [remap, uniqueVerts] = MeshoptSimplifier.compactMesh(finalIdx);
      const fPos = new Float32Array(uniqueVerts * 3);
      const fCol = new Float32Array(uniqueVerts * 3);
      const fNor = wNor ? new Float32Array(uniqueVerts * 3) : null;
      for (let oldI = 0; oldI < remap.length; oldI++) {
        const ni = remap[oldI];
        if (ni === 0xffffffff) continue;
        for (let k = 0; k < 3; k++) {
          fPos[ni * 3 + k] = wPos[oldI * 3 + k];
          fCol[ni * 3 + k] = wCol[oldI * 3 + k];
          if (fNor && wNor) fNor[ni * 3 + k] = wNor[oldI * 3 + k];
        }
      }

      pos.setArray(fPos);
      prim.setAttribute('COLOR_0', doc.createAccessor().setType('VEC3').setArray(fCol));
      if (fNor && norAttr) norAttr.setArray(fNor);
      else prim.setAttribute('NORMAL', null);
      prim.setAttribute('TEXCOORD_0', null);
      prim.setAttribute('TANGENT', null);
      idxAcc.setArray(uniqueVerts < 65536 ? new Uint16Array(finalIdx) : finalIdx);

      if (mat) {
        mat.setBaseColorTexture(null);
        mat.setMetallicRoughnessTexture(null);
        mat.setNormalTexture(null);
        mat.setOcclusionTexture(null);
        mat.setBaseColorFactor([1, 1, 1, 1]);
        mat.setRoughnessFactor(Math.max(0.45, Math.min(0.95, avgRough)));
        mat.setMetallicFactor(Math.max(0.0, Math.min(0.85, avgMetal)));
        mat.setDoubleSided(true);
      }
    }
  }

  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  await doc.transform(
    prune(),
    quantize({ quantizePosition: 12, quantizeNormal: 8, quantizeColor: 10 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
}

/** Erzeugt aus einer fertigen LOD0-Datei direkt das passende LOD1 (`lod/<id>.glb`). */
export async function generateLod1File(
  io: NodeIO,
  srcGlbPath: string,
  lodGlbPath: string,
  targetTris = DEFAULT_LOD1_TRIS,
): Promise<{ lodKB: number; lodTris: number }> {
  const docLod = await io.read(srcGlbPath);
  docLod.setLogger(new Logger(Logger.Verbosity.ERROR));
  await buildWeldedLod1(docLod, targetTris);
  await io.write(lodGlbPath, docLod);
  return {
    lodKB: statSync(lodGlbPath).size / 1024,
    lodTris: countTriangles(docLod),
  };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const srcDir = resolve(process.cwd(), opts.quelle);
  const dstDir = resolve(process.cwd(), opts.ziel);
  const lodDir = join(dstDir, 'lod');
  mkdirSync(dstDir, { recursive: true });
  mkdirSync(lodDir, { recursive: true });

  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

  const files = readdirSync(srcDir)
    .filter((f) => extname(f).toLowerCase() === '.glb')
    .filter((f) => !opts.nur || opts.nur.has(basename(f, '.glb').toLowerCase()))
    .sort();

  let sumBefore = 0;
  let sumHi = 0;
  let sumLod = 0;
  let sumTrisBefore = 0;
  let sumTrisLod = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const srcPath = join(srcDir, file);
    const hiPath = join(dstDir, file);
    const lodPath = join(lodDir, file);
    const beforeKB = statSync(srcPath).size / 1024;
    sumBefore += beforeKB;

    // 1. LOD0: 100 % UV-treu – 12/8/11-Bit Quantisierung + Meshopt (WebP nur bei --repack-tex/--max-tex neu packen)
    const docHi = await io.read(srcPath);
    docHi.setLogger(new Logger(Logger.Verbosity.ERROR));
    const trisBefore = countTriangles(docHi);
    sumTrisBefore += trisBefore;

    if (!opts.nurLod) {
      for (const mat of docHi.getRoot().listMaterials()) mat.setDoubleSided(true);
      if (opts.repackTex && docHi.getRoot().listTextures().length > 0) {
        docHi.createExtension(EXTTextureWebP).setRequired(false);
        await docHi.transform(
          textureCompress({
            encoder: sharp,
            targetFormat: 'webp',
            resize: [opts.maxTex, opts.maxTex],
            quality: opts.webpQualitaet,
          }),
        );
      }
      docHi.createExtension(EXTMeshoptCompression).setRequired(true);
      await docHi.transform(
        dequantize(),
        prune(),
        quantize({ quantizePosition: 12, quantizeNormal: 8, quantizeTexcoord: 11 }),
        meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
      );
      await io.write(hiPath, docHi);
    }
    const hiKB = statSync(existsSync(hiPath) ? hiPath : srcPath).size / 1024;
    sumHi += hiKB;

    // 2. LOD1: verschweißtes Netz + 3×3-Farb-Bake + simplifyWithAttributes (~4.000 Tris, ~30–40 KB)
    const { lodKB, lodTris } = await generateLod1File(io, existsSync(hiPath) ? hiPath : srcPath, lodPath, opts.lodTris);
    sumLod += lodKB;
    sumTrisLod += lodTris;

    if (files.length <= 20 || (i + 1) % 25 === 0 || i === files.length - 1) {
      console.log(
        `[${String(i + 1).padStart(3)}/${files.length}] ${file.padEnd(22)} | ${beforeKB.toFixed(0).padStart(4)}→${hiKB.toFixed(0).padStart(3)} KB (LOD ${lodKB.toFixed(0).padStart(2)} KB) | Tris ${String(trisBefore).padStart(5)} (LOD ${String(lodTris).padStart(4)})`,
      );
    }
  }

  const manifestPath = join(dstDir, 'modelle.json');
  if (existsSync(manifestPath)) {
    const json = JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, unknown>;
    json.lod = 'lod/';
    writeFileSync(manifestPath, JSON.stringify(json, null, 2) + '\n', 'utf8');
  }

  console.log('\n=== Zusammenfassung ===');
  console.log(`Dateien:   ${files.length}`);
  console.log(`LOD0:      ${(sumBefore / 1024).toFixed(2)} MB → ${(sumHi / 1024).toFixed(2)} MB (Ø ${(sumHi / Math.max(1, files.length)).toFixed(0)} KB, Ø ${Math.round(sumTrisBefore / Math.max(1, files.length))} Tris)`);
  console.log(`LOD1:      ${(sumLod / 1024).toFixed(2)} MB gesamt (Ø ${(sumLod / Math.max(1, files.length)).toFixed(0)} KB, Ø ${Math.round(sumTrisLod / Math.max(1, files.length))} Tris)`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error('Fehler:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
