import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { FILL_STAGES } from '../src/data/map';
import { footprint } from '../src/map3d/models';
import { DetailModel } from '../src/map3d/bau/detail';
import { ahnenfeuerModel } from '../src/map3d/bau/ahnenfeuer';
import { bibliothekModel } from '../src/map3d/bau/bibliothek';
import type { BauKit } from '../src/map3d/bau/kit';
import { feldModel } from '../src/map3d/bau/feld';
import { forsthausModel } from '../src/map3d/bau/forsthaus';
import { hallModel } from '../src/map3d/bau/haeuptlingshalle';
import { heilerhuetteModel } from '../src/map3d/bau/heilerhuette';
import { holzfaellerplatzModel } from '../src/map3d/bau/holzfaellerplatz';
import { holzlagerModel } from '../src/map3d/bau/holzlager';
import { jagdgrundModel } from '../src/map3d/bau/jagdgrund';
import { kaserneModel } from '../src/map3d/bau/kaserne';
import { kraftwerkModel } from '../src/map3d/bau/kraftwerk';
import { kriegerlagerModel } from '../src/map3d/bau/kriegerlager';
import { lagerfeuerModel } from '../src/map3d/bau/lagerfeuer';
import { lagerhausModel } from '../src/map3d/bau/lagerhaus';
import { langhausModel } from '../src/map3d/bau/langhaus';
import { manaquelleModel } from '../src/map3d/bau/manaquelle';
import { pferchModel } from '../src/map3d/bau/pferch';
import { brennofenModel } from '../src/map3d/bau/brennofen';
import { koehlereiModel } from '../src/map3d/bau/koehlerei';
import { steinofenModel } from '../src/map3d/bau/steinofen';
import { brunnenModel } from '../src/map3d/bau/brunnen';
import { lehmgrubeModel } from '../src/map3d/bau/lehmgrube';
import { ruestmacherModel } from '../src/map3d/bau/ruestmacher';
import { saegewerkModel } from '../src/map3d/bau/saegewerk';
import { spitzenmacherModel } from '../src/map3d/bau/spitzenmacher';
import { fischerModel } from '../src/map3d/bau/fischer';
import { gerbereiModel } from '../src/map3d/bau/gerberei';
import { seilereiModel } from '../src/map3d/bau/seilerei';
import { steinbruchModel } from '../src/map3d/bau/steinbruch';
import { steinmetzModel } from '../src/map3d/bau/steinmetz';
import { rathausModel } from '../src/map3d/bau/rathaus';
import { sammelplatzModel } from '../src/map3d/bau/sammelplatz';
import { schiesshausModel } from '../src/map3d/bau/schiesshaus';
import { schilflagerModel } from '../src/map3d/bau/schilflager';
import { schilfsammlerModel } from '../src/map3d/bau/schilfsammler';
import { steinlagerModel } from '../src/map3d/bau/steinlager';
import { steinsammlerModel } from '../src/map3d/bau/steinsammler';
import { vorratsgrubeModel } from '../src/map3d/bau/vorratsgrube';
import { waffenkammerModel } from '../src/map3d/bau/waffenkammer';
import { werkplatzModel } from '../src/map3d/bau/werkplatz';
import { werkzeuglagerModel } from '../src/map3d/bau/werkzeuglager';
import { giessereiModel } from '../src/map3d/bau/giesserei';
import { kupfermineModel } from '../src/map3d/bau/kupfermine';
import { metalllagerModel } from '../src/map3d/bau/metalllager';
import { schmelzeModel } from '../src/map3d/bau/schmelze';
import { bogenbauerModel } from '../src/map3d/bau/bogenbauer';
import { pfeilmacherModel } from '../src/map3d/bau/pfeilmacher';
import { plattenwerkModel } from '../src/map3d/bau/plattenwerk';
import { poekeleiModel } from '../src/map3d/bau/poekelei';
import { salzsiedereiModel } from '../src/map3d/bau/salzsiederei';
import { webereiModel } from '../src/map3d/bau/weberei';
import { webstubeModel } from '../src/map3d/bau/webstube';
import { zinnmineModel } from '../src/map3d/bau/zinnmine';
import { flachsfeldModel } from '../src/map3d/bau/flachsfeld';
import { plotModel } from '../src/map3d/bau/flur';
import { huehnerhofModel } from '../src/map3d/bau/huehnerhof';
import { ochsenzuchtModel } from '../src/map3d/bau/ochsenzucht';
import { schafhirteModel } from '../src/map3d/bau/schafhirte';
import { viehweideModel } from '../src/map3d/bau/viehweide';
import { mapPlots } from '../src/data/map';
import { palastModel } from '../src/map3d/bau/palast';
import { pilgerwegModel } from '../src/map3d/bau/pilgerweg';
import { priesterhausModel } from '../src/map3d/bau/priesterhaus';
import { burgModel } from '../src/map3d/bau/burg';
import { palazzoModel } from '../src/map3d/bau/palazzo';
import { saeulenhofModel } from '../src/map3d/bau/saeulenhof';
import { bildhauerModel } from '../src/map3d/bau/bildhauer';
import { festplatzModel } from '../src/map3d/bau/festplatz';
import { lyzeumModel } from '../src/map3d/bau/lyzeum';
import { theaterModel } from '../src/map3d/bau/theater';
import { volksbildungModel } from '../src/map3d/bau/volksbildung';
import { schmiedeModel } from '../src/map3d/bau/schmiede';
import { kriegsschmiedeModel } from '../src/map3d/bau/kriegsschmiede';
import { waffenschmiedeModel } from '../src/map3d/bau/waffenschmiede';
import { zeugschmiedeModel } from '../src/map3d/bau/zeugschmiede';
import { werkstattModel } from '../src/map3d/bau/werkstatt';
import { eisenmineModel } from '../src/map3d/bau/eisenmine';
import { bleimineModel } from '../src/map3d/bau/bleimine';
import { goldmineModel } from '../src/map3d/bau/goldmine';
import { marmorbruchModel } from '../src/map3d/bau/marmorbruch';
import { rennofenModel } from '../src/map3d/bau/rennofen';
import { bleihuetteModel } from '../src/map3d/bau/bleihuette';
import { muenzpraegungModel } from '../src/map3d/bau/muenzpraegung';
import { schatzkammerModel } from '../src/map3d/bau/schatzkammer';
import { goldwaescheModel } from '../src/map3d/bau/goldwaesche';
import { baeckereiModel } from '../src/map3d/bau/baeckerei';
import { raeuchereiModel } from '../src/map3d/bau/raeucherei';
import { siedereiModel } from '../src/map3d/bau/siederei';
import { marmorlagerModel } from '../src/map3d/bau/marmorlager';
import { salpetersiedereiModel } from '../src/map3d/bau/salpetersiederei';
import { pulvermuehleModel } from '../src/map3d/bau/pulvermuehle';
import { pulvermagazinModel } from '../src/map3d/bau/pulvermagazin';
import { kanonengiessereiModel } from '../src/map3d/bau/kanonengiesserei';
import { buechsenmachereiModel } from '../src/map3d/bau/buechsenmacherei';
import { steinschleifereiModel } from '../src/map3d/bau/steinschleiferei';
import { wagnereiModel } from '../src/map3d/bau/wagnerei';
import { wegebauModel } from '../src/map3d/bau/wegebau';
import { domModel } from '../src/map3d/bau/dom';
import { domplatzModel } from '../src/map3d/bau/domplatz';
import { kathedraleModel } from '../src/map3d/bau/kathedrale';
import { kathedralplatzModel } from '../src/map3d/bau/kathedralplatz';
import { gestuetModel } from '../src/map3d/bau/gestuet';
import { haferfeldModel } from '../src/map3d/bau/haferfeld';
import { schaefereiModel } from '../src/map3d/bau/schaeferei';
import { pyramideModel } from '../src/map3d/bau/pyramide';
import { muehleModel } from '../src/map3d/bau/muehle';
import { wasserradModel } from '../src/map3d/bau/wasserrad';
import { schreinModel } from '../src/map3d/bau/schrein';
import { scheuneModel } from '../src/map3d/bau/scheune';
import { schreiberModel } from '../src/map3d/bau/schreiber';
import { stallModel } from '../src/map3d/bau/stall';
import { stahlschmiedeModel } from '../src/map3d/bau/stahlschmiede';
import { hammerwerkModel } from '../src/map3d/bau/hammerwerk';
import { bognerModel } from '../src/map3d/bau/bogner';
import { leimsiedereiModel } from '../src/map3d/bau/leimsiederei';
import { pechsiedereiModel } from '../src/map3d/bau/pechsiederei';
import { zimmereiModel } from '../src/map3d/bau/zimmerei';
import { plattnereiModel } from '../src/map3d/bau/plattnerei';
import { stahllagerModel } from '../src/map3d/bau/stahllager';
import { glockengiessereiModel } from '../src/map3d/bau/glockengiesserei';
import { sandgrubeModel } from '../src/map3d/bau/sandgrube';
import { kalkofenModel } from '../src/map3d/bau/kalkofen';
import { faerbereiModel } from '../src/map3d/bau/faerberei';
import { faerbergartenModel } from '../src/map3d/bau/faerbergarten';
import { moertelmischerModel } from '../src/map3d/bau/moertelmischer';
import { walkmuehleModel } from '../src/map3d/bau/walkmuehle';
import { druckereiModel } from '../src/map3d/bau/druckerei';
import { papiermuehleModel } from '../src/map3d/bau/papiermuehle';
import { tintenkuecheModel } from '../src/map3d/bau/tintenkueche';
import { glashuetteModel } from '../src/map3d/bau/glashuette';
import { schleifereiModel } from '../src/map3d/bau/schleiferei';
import { hochofenModel } from '../src/map3d/bau/hochofen';
import { kohlemineModel } from '../src/map3d/bau/kohlemine';
import { pumpwerkModel } from '../src/map3d/bau/pumpwerk';
import { schwefelgrubeModel } from '../src/map3d/bau/schwefelgrube';
import { windmuehleModel } from '../src/map3d/bau/windmuehle';
import { wohnhausModel } from '../src/map3d/bau/wohnhaus';

const kit = () => ({ mats: { iron: new THREE.MeshStandardMaterial(), glassWarm: new THREE.MeshStandardMaterial() } }) as unknown as BauKit;
const triangles = (g: THREE.Object3D) => {
  let n = 0;
  g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) n += m.geometry.getAttribute('position').count / 3; });
  return n;
};

describe('Gebäude mit zwei Detailstufen (?bau=1)', () => {
  it.each([
    ['Werkzeuglager', werkzeuglagerModel], ['Holzlager', holzlagerModel], ['Steinlager', steinlagerModel], ['Schilflager', schilflagerModel], ['Waffenkammer', waffenkammerModel],
    ['Vorratsgrube', vorratsgrubeModel], ['Lagerhaus', lagerhausModel], ['Scheune', scheuneModel], ['Metalllager', metalllagerModel], ['Schatzkammer', schatzkammerModel], ['Marmorlager', marmorlagerModel], ['Stahllager', stahllagerModel], ['Pulvermagazin', pulvermagazinModel],
  ] as const)('%s: Die Ware wächst mit dem Füllstand, das Haus bleibt gleich groß', (_name, make) => {
    const k = kit(), size = footprint(make(k, true, 100));
    for (const far of [true, false]) {
      const n = FILL_STAGES.map((f) => { const g = make(k, far, f); expect(footprint(g)).toBeCloseTo(far ? size : footprint(make(k, far, 100)), 2); return triangles(g); });
      for (let i = 1; i < n.length; i++) expect(n[i]).toBeGreaterThan(n[i - 1]);
    }
  });

  it.each([['Windmühle', windmuehleModel], ['Bibliothek', bibliothekModel]] as const)('%s: Die Fern-Fassung ist viel leichter, aber gleich groß', (_name, make) => {
    const k = kit(), near = make(k), far = make(k, true);
    expect(triangles(far)).toBeLessThan(20000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.1);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.1);
    }
  });

  it.each([
    ['Lagerfeuer', lagerfeuerModel, 2.5, 2500], ['Wohnhaus', wohnhausModel, 4, 4000], ['Rathaus', rathausModel, 7, 8000],
    ['Kaserne', kaserneModel, 7, 10000], ['Schießhaus', schiesshausModel, 5.5, 7000], ['Lager der Krieger', kriegerlagerModel, 6, 7000],
    ['Werkzeuglager', werkzeuglagerModel, 3.3, 8000], ['Holzlager', holzlagerModel, 3.65, 8000], ['Steinlager', steinlagerModel, 3.65, 8000],
    ['Schilflager', schilflagerModel, 3.3, 8000], ['Waffenkammer', waffenkammerModel, 3.65, 8000],
    ['Vorratsgrube', vorratsgrubeModel, 3.95, 8000], ['Werkplatz', werkplatzModel, 3, 4000], ['Steinsammler', steinsammlerModel, 6, 9000],
    ['Jagdgrund', jagdgrundModel, 10, 14000], ['Sammelplatz', sammelplatzModel, 8, 14000], ['Schilfsammler', schilfsammlerModel, 9, 9000],
    ['Hauptgebäude', hallModel, 12, 14000], ['Holzfällerplatz', holzfaellerplatzModel, 10, 14000],
    ['Hauptgebäude Stufe 2', langhausModel, 12, 14000], ['Ahnenfeuer', ahnenfeuerModel, 3, 5000], ['Heilerhütte', heilerhuetteModel, 5, 8000], ['Lagerhaus', lagerhausModel, 6, 8000],
    ['Förster', forsthausModel, 9, 14000], ['Feld', feldModel, 10, 14000], ['Pferch', pferchModel, 11, 14000],
    ['Steinbruch', steinbruchModel, 11.5, 14000], ['Lehmgrube', lehmgrubeModel, 9.5, 14000], ['Steinmetz', steinmetzModel, 4.5, 12000], ['Brunnen', brunnenModel, 2.8, 8000],
    ['Köhlerei', koehlereiModel, 4.5, 12000], ['Brennofen', brennofenModel, 4.5, 12000], ['Steinofen', steinofenModel, 3, 8000],
    ['Sägewerk', saegewerkModel, 6, 12000], ['Spitzenmacher', spitzenmacherModel, 3.5, 8000], ['Rüstmacher', ruestmacherModel, 4, 8000],
    ['Seilerei', seilereiModel, 5, 10000], ['Gerberei', gerbereiModel, 4.5, 9000], ['Fischer', fischerModel, 8, 11000],
    // Der Palast ist das größte Haus der Karte und steht nur einmal: Obergrenze der Bauregeln (rund 20 000)
    ['Hauptgebäude Stufe 3', palastModel, 12, 20000], ['Schreiber', schreiberModel, 4, 8000], ['Stall', stallModel, 6, 12000], ['Scheune', scheuneModel, 6, 9000],
    ['Schafhirte', schafhirteModel, 10, 14000], ['Viehweide', viehweideModel, 10, 14000], ['Ochsenzucht', ochsenzuchtModel, 10, 14000],
    ['Hühnerhof', huehnerhofModel, 6, 9000], ['Flachsfeld', flachsfeldModel, 10, 14000],
    ['Kupfermine', kupfermineModel, 9, 14000], ['Zinnmine', zinnmineModel, 9, 14000], ['Metalllager', metalllagerModel, 5, 9000], ['Schmelze', schmelzeModel, 5, 9000], ['Gießerei', giessereiModel, 5.5, 9000],
    ['Weberei', webereiModel, 5, 9000], ['Webstube', webstubeModel, 4, 8000], ['Bogenbauer', bogenbauerModel, 4, 8000], ['Pfeilmacher', pfeilmacherModel, 3.5, 8000],
    ['Plattenwerk', plattenwerkModel, 6, 12000], ['Pökelei', poekeleiModel, 4, 8000], ['Salzsiederei', salzsiedereiModel, 5, 9000],
    ['Hauptgebäude Stufe 4', saeulenhofModel, 12, 20000], ['Hauptgebäude Stufe 5', burgModel, 12, 20000], ['Hauptgebäude Stufe 6', palazzoModel, 12, 20000], ['Schrein', schreinModel, 2.5, 9000], ['Priesterhaus', priesterhausModel, 5, 14000], ['Pilgerweg', pilgerwegModel, 3.5, 10000],
    ['Lyzeum', lyzeumModel, 7, 14000], ['Theater', theaterModel, 7.5, 14000], ['Volksbildung', volksbildungModel, 5.5, 9000], ['Festplatz', festplatzModel, 6, 9000], ['Bildhauer', bildhauerModel, 4.5, 7000],
    ['Schmiede', schmiedeModel, 4.5, 8000], ['Kriegsschmiede', kriegsschmiedeModel, 5, 8000], ['Waffenschmiede', waffenschmiedeModel, 4.5, 8000], ['Zeugschmiede', zeugschmiedeModel, 4.5, 8000], ['Werkstatt', werkstattModel, 5, 8000],
    ['Eisenmine', eisenmineModel, 9, 14000], ['Bleimine', bleimineModel, 9, 14000], ['Goldmine', goldmineModel, 9, 14000], ['Marmorbruch', marmorbruchModel, 10, 14000],
    ['Rennofen', rennofenModel, 4, 8000], ['Bleihütte', bleihuetteModel, 5, 8000], ['Münzprägung', muenzpraegungModel, 5, 8000], ['Schatzkammer', schatzkammerModel, 5, 9000],
    ['Wasserrad', wasserradModel, 9.5, 5000], ['Goldwäsche', goldwaescheModel, 6, 9000], ['Mühle', muehleModel, 6, 9000],
    ['Bäckerei', baeckereiModel, 4.5, 8000], ['Räucherei', raeuchereiModel, 4, 8000], ['Siederei', siedereiModel, 4.5, 8000],
    ['Marmorlager', marmorlagerModel, 5, 9000], ['Steinschleiferei', steinschleifereiModel, 4, 8000], ['Wagnerei', wagnereiModel, 4.5, 8000], ['Wegebau', wegebauModel, 4, 8000],
    ['Pyramide', pyramideModel, 19.5, 14000], ['Kathedrale', kathedraleModel, 15, 20000], ['Kathedralplatz', kathedralplatzModel, 23, 14000],
    ['Dom', domModel, 14, 20000], ['Domplatz', domplatzModel, 22, 14000],
    ['Gestüt', gestuetModel, 9, 14000], ['Schäferei', schaefereiModel, 9, 14000], ['Haferfeld', haferfeldModel, 10, 14000],
    ['Stahlschmiede', stahlschmiedeModel, 5.5, 9000], ['Hammerwerk', hammerwerkModel, 5.6, 9000], ['Plattnerei', plattnereiModel, 4.6, 9000], ['Stahllager', stahllagerModel, 5.5, 9000], ['Glockengießerei', glockengiessereiModel, 5.5, 9000],
    ['Zimmerei', zimmereiModel, 5.5, 9000], ['Bogner', bognerModel, 4, 9000], ['Leimsiederei', leimsiedereiModel, 4, 9000], ['Pechsiederei', pechsiedereiModel, 4, 9000],
    ['Sandgrube', sandgrubeModel, 8, 14000], ['Kalkofen', kalkofenModel, 4.5, 8000], ['Mörtelmischer', moertelmischerModel, 4, 8000],
    ['Walkmühle', walkmuehleModel, 5, 9500], ['Färberei', faerbereiModel, 5, 9500], ['Färbergarten', faerbergartenModel, 7, 14000],
    ['Papiermühle', papiermuehleModel, 5.5, 9500], ['Druckerei', druckereiModel, 5, 9500], ['Tintenküche', tintenkuecheModel, 3.5, 8000],
    ['Glashütte', glashuetteModel, 5.5, 9500], ['Schleiferei', schleifereiModel, 4, 8000], ['Pumpwerk', pumpwerkModel, 5, 9500],
    ['Kohlemine', kohlemineModel, 10, 13000], ['Schwefelgrube', schwefelgrubeModel, 8, 10000], ['Hochofen', hochofenModel, 7.5, 10500],
    ['Salpetersiederei', salpetersiedereiModel, 5, 9500], ['Pulvermühle', pulvermuehleModel, 5.5, 9500], ['Pulvermagazin', pulvermagazinModel, 5, 9500], ['Kanonengießerei', kanonengiessereiModel, 6.5, 9500], ['Büchsenmacherei', buechsenmachereiModel, 4.5, 9500],
  ] as const)('%s: passt auf den Platz, von weitem leicht und gleich groß, ohne kaputte Punkte', (_name, make, size, limit) => {
    const k = kit(), near = make(k), far = make(k, true);
    expect(triangles(far)).toBeLessThan(limit);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    expect(triangles(near)).toBeLessThan(190000);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.15);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.15);
    }
    for (const g of [near, far]) g.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true);
      expect(m.geometry.getAttribute('normal').array.every(Number.isFinite)).toBe(true);
    });
    for (const x of [a.min.x, a.max.x, a.min.z, a.max.z]) expect(Math.abs(x)).toBeLessThanOrEqual(size);
  });

  it.each(mapPlots.map((p) => [`${p.kind} ${p.w} × ${p.d} m`, p] as const))('Fläche %s: nah und fern gleich groß und leicht', (_name, p) => {
    const k = kit(), near = plotModel(k, p.kind, p.w, p.d), far = plotModel(k, p.kind, p.w, p.d, true);
    expect(triangles(far)).toBeLessThan(9000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    expect(triangles(near)).toBeLessThan(150000);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) { expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.3); expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.3); }
    for (const g of [near, far]) g.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) expect(m.geometry.getAttribute('position').array.every(Number.isFinite)).toBe(true); });
  });

  it('Kraftwerk: Die Fern-Fassung ist viel leichter, aber gleich groß', () => {
    const k = kit(), near = kraftwerkModel(k, false), far = kraftwerkModel(k, true);
    expect(triangles(far)).toBeLessThan(30000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.1);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.1);
    }
    near.traverse((o) => { // keine kaputten Punkte oder Normalen
      const g = (o as THREE.Mesh).geometry;
      if (g) for (const n of ['position', 'normal', 'uv', 'color']) expect(Array.from(g.getAttribute(n).array).every(Number.isFinite)).toBe(true);
    });
  });

  it('Manaquelle: Die Fern-Fassung ist viel leichter, gleich groß und bleibt im Fußabdruck von 6 m', () => {
    const k = kit(), near = manaquelleModel(k), far = manaquelleModel(k, true);
    expect(triangles(far)).toBeLessThan(20000);
    expect(triangles(near)).toBeGreaterThan(triangles(far) * 4);
    const a = new THREE.Box3().setFromObject(near), b = new THREE.Box3().setFromObject(far);
    for (const key of ['x', 'y', 'z'] as const) {
      expect(Math.abs(a.min[key] - b.min[key])).toBeLessThan(0.3);
      expect(Math.abs(a.max[key] - b.max[key])).toBeLessThan(0.3);
      if (key !== 'y') expect(Math.max(-a.min[key], a.max[key])).toBeLessThan(6);
    }
  });

  it('schaltet beim Heranzoomen um und baut die volle Fassung nur einmal', async () => {
    const owner = {}, built: boolean[] = [];
    const make = (far: boolean) => {
      built.push(far);
      const g = new THREE.Group();
      g.name = far ? 'fern' : 'nah';
      return g;
    };
    const cam = new THREE.PerspectiveCamera();
    const look = (m: DetailModel, d: number) => { cam.position.z = d; cam.updateMatrixWorld(); m.update(cam); };
    const shown = (m: DetailModel) => m.children.filter((c) => c.visible).map((c) => c.name);

    const m = new DetailModel(owner, 'x', make, 75);
    look(m, 200);
    expect(shown(m)).toEqual(['fern']);
    expect(built).toEqual([true]);
    look(m, 20);
    expect(shown(m)).toEqual(['fern']); // wird im Hintergrund gebaut
    await new Promise((r) => setTimeout(r, 5));
    look(m, 20);
    expect(shown(m)).toEqual(['nah']);
    look(m, 200);
    expect(shown(m)).toEqual(['fern']);

    // Neuaufbau der Karte: beide Fassungen kommen aus dem Speicher
    const again = new DetailModel(owner, 'x', make, 75);
    look(again, 20);
    expect(shown(again)).toEqual(['nah']);
    expect(built).toEqual([true, false]);
  });
});
