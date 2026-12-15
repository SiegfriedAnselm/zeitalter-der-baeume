import { levelCost } from '../engine/formulas';
import { D } from '../engine/num';
import { newResident } from '../engine/residents';
import type { Content, NodeDef, ResidentsState } from '../engine/types';
import { mapTowerNodes } from './map';

/**
 * v6 → v7 (Umbau Phase 2): Getreide, Mehl und Brot werden zu Nahrung.
 * Umrechnung nach Rohwert plus Verarbeitung: 1 Getreide = 1 Nahrung, 1 Mehl = 3 (aus 2 Getreide),
 * 1 Brot = 2 (aus ½ Mehl). Gilt für Bestände und für die Statistik „hergestellt“.
 */
export const foodConversion: Record<string, number> = { grain: 1, flour: 3, bread: 2 };

/** Entfallene Knoten mit ihren alten Kosten – ihre bezahlten Level werden vollständig erstattet. */
const removedNodes: NodeDef[] = [
  {
    id: 'mill', category: 'food', ring: 2, name: 'Mühle', icon: 'gear', desc: '',
    effects: [{ type: 'convert', input: { grain: 2 }, output: { flour: 1 }, perMin: 4 }],
    cost: { tiers: [{ blocks: 20, planks: 30 }, { iron: 6, blocks: 8 }, { iron: 15, coins: 8 }] },
  },
  {
    id: 'bakery', category: 'food', ring: 2, name: 'Bäckerei', icon: 'fire', desc: '',
    effects: [{ type: 'convert', input: { flour: 1 }, output: { bread: 2 }, perMin: 3 }],
    cost: { tiers: [{ blocks: 25, bronze: 10 }, { iron: 8, coins: 4 }, { iron: 15, coins: 10 }] },
  },
];

/** Summe aller Levelkosten, die für Stufe/Level eines Knotens bezahlt wurden. */
export function paidCost(def: NodeDef, tier: number, level: number, content: Content): Record<string, ReturnType<typeof D>> {
  const out: Record<string, ReturnType<typeof D>> = {};
  const b = content.balance;
  for (let t = 1; t <= tier; t++) {
    const top = t < tier ? b.maxLevel : level;
    for (let l = 1; l <= top; l++) {
      for (const [r, v] of Object.entries(levelCost(def, t, l, b, 1, def.ring ?? 1))) out[r] = (out[r] ?? D(0)).add(v);
    }
  }
  return out;
}

function v6to7(s: any, content: Content): any {
  const res: Record<string, any> = { ...(s.res ?? {}) };
  const stats: Record<string, any> = { ...(s.stats ?? {}) };
  const nodes: Record<string, any> = { ...(s.nodes ?? {}) };
  const discovered: Record<string, any> = { ...(s.discovered ?? {}) };
  const viewed: Record<string, any> = { ...(s.viewed ?? {}) };
  const notes: string[] = [];

  let food = D(res.food ?? 0);
  let gained = D(0);
  for (const [id, f] of Object.entries(foodConversion)) {
    if (res[id] !== undefined) gained = gained.add(D(res[id]).mul(f));
    delete res[id];
    if (stats['made:' + id] !== undefined) stats['made:food'] = D(stats['made:food'] ?? 0).add(D(stats['made:' + id]).mul(f));
    for (const k of Object.keys(stats)) if (k.endsWith(':' + id)) delete stats[k];
    delete discovered['res:' + id];
    delete viewed['res:' + id];
  }
  food = food.add(gained);
  res.food = food;
  if (gained.gt(0)) notes.push(`Getreide, Mehl und Brot wurden zu ${gained.floor().toString()} Nahrung.`);

  for (const def of removedNodes) {
    const n = nodes[def.id];
    delete discovered[def.id];
    delete viewed[def.id];
    if (!n) continue;
    delete nodes[def.id];
    if (!n.level) continue;
    const refund = paidCost(def, n.tier ?? 1, n.level, content);
    for (const [r, v] of Object.entries(refund)) res[r] = D(res[r] ?? 0).add(v);
    notes.push(`${def.name} gibt es nicht mehr – ihre Kosten wurden erstattet.`);
  }

  const t = s.time ?? 0;
  const log = [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))];
  return { ...s, version: 7, res, stats, nodes, discovered, viewed, log };
}

/**
 * v8 → v9 (Umbau Phase 4, Gilden): Alte Stände bekommen so viele Bewohner, wie ihre gebauten Kettenglieder
 * Arbeitsplätze haben – schon zugewiesen, damit die Produktion nach dem Update nicht einbricht (Anfänger leisten ×1,
 * also genau wie bisher). Mindestens einer (der Gratis-Bewohner). Das Wohnhaus wächst so weit mit, dass alle Platz haben.
 */
function v8to9(s: any, content: Content): any {
  const b = content.balance.residents;
  const nodes: Record<string, any> = { ...(s.nodes ?? {}) };
  const seed = (Number(s.savedAt) || b.seed) ^ b.seed;
  const rs: ResidentsState = { list: [], nextId: 1, rng: seed | 0, auto: true, capBuys: { n: 0, caps: {} } };
  for (const n of content.nodes) {
    const st = nodes[n.id];
    if (!n.job || !st || st.level <= 0) continue;
    for (let i = 0; i < st.tier * b.slotsPerTier; i++) {
      const r = newResident(rs, content);
      r.at = n.id;
      rs.list.push(r);
    }
  }
  if (!rs.list.length) rs.list.push(newResident(rs, content));
  const house = content.nodes.find((n) => n.id === 'house');
  const need = Math.ceil(Math.max(0, rs.list.length - b.baseCap) / 5);
  if (house && need > 0 && !nodes.house) nodes.house = { tier: 1, level: Math.min(house.maxLevel ?? 5, need) };
  const notes = [`Neu: Gilden. ${rs.list.length} Bewohner arbeiten schon in deinen Kettengliedern.`];
  return { ...s, version: 9, nodes, residents: rs, log: [...notes.map((text) => ({ t: s.time ?? 0, text, kind: 'info' })), ...(s.log ?? [])] };
}

/**
 * v9 → v10 (Umbau Phase 4b, Verflechtung): Level 4/5 und Stufen haben jetzt Hürden, die Zusatzkosten wurden zu Kostenleitern.
 * Bereits gekaufte Level bleiben – auch wenn ihre Hürde nicht erfüllt ist (Hürden sperren nur neue Käufe). Nur ein Hinweis im Protokoll.
 */
function v9to10(s: any): any {
  const t = s.time ?? 0;
  const built = Object.values<any>(s.nodes ?? {}).some((n) => (n?.level ?? 0) > 0);
  const log = built
    ? [...(s.log ?? []), { t, text: 'Neu: Hürden für Level 4, 5 und Stufen. Was du schon gebaut hast, bleibt.', kind: 'info' }]
    : (s.log ?? []);
  return { ...s, version: 10, log };
}

/** Werkzeuge je Epoche (Phase 4c): auf diese wird das alte Sammel-Gut „Werkzeuge“ verteilt. */
export const toolsByAge: Record<number, string[]> = {
  1: ['stonehammer', 'stoneaxe', 'diggingstick', 'scraper'],
  2: ['chisel', 'sickle', 'shears', 'bellows'],
  3: ['saw', 'pickaxe', 'tongs', 'plow'],
};

/**
 * v10 → v11 (Umbau Phase 4c, Werkzeuge als einzelne Güter): Der alte Vorrat „Werkzeuge“ wird gleichmäßig auf die
 * Werkzeuge der aktuellen Epoche verteilt (ab Epoche 4 auf die der Eisenzeit), aufgerundet – nichts geht verloren.
 * Die Zähler `made:tools` und `worn:tools` bleiben (sie zählen jetzt alle Werkzeuge zusammen).
 */
function v10to11(s: any): any {
  const res: Record<string, any> = { ...(s.res ?? {}) };
  const old = Number(res.tools ?? 0);
  delete res.tools;
  const nodes: Record<string, any> = { ...(s.nodes ?? {}) };
  const notes: string[] = [];
  if (old > 0) {
    const list = toolsByAge[Math.min(3, Math.max(1, s.age ?? 1))];
    const each = Math.ceil(old / list.length);
    for (const r of list) res[r] = D(res[r] ?? 0).add(each);
    notes.push(`Neu: einzelne Werkzeuge. Deine ${Math.floor(old)} Werkzeuge wurden auf ${list.length} Sorten verteilt (je ${each}).`);
  }
  // Wer die Gießerei schon hatte, bekommt die Werkbank als Grundstock dazu (die Steinwerkzeuge werden weiter gebraucht)
  if (nodes.foundry && !nodes.workbench) nodes.workbench = { tier: 1, level: 1 };
  const t = s.time ?? 0;
  return { ...s, version: 11, res, nodes, log: [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))] };
}

/** Alte Truppgröße (bis v11): 2 × (1 + 0,5 × (Level − 1)) × 3,5^(Stufe − 1) Krieger je Einheiten-Knoten. */
export function oldTroopSize(tier: number, level: number): number {
  if (level <= 0) return 0;
  return Math.floor(2 * (1 + 0.5 * (level - 1)) * Math.pow(3.5, tier - 1));
}

/**
 * v11 → v12 (Umbau Phase 5, Militär): Die Truppgröße kam aus den Leveln der Einheiten-Knoten, jetzt aus der Ausbildung.
 * Alte Trupps werden als ausgebildete, ausgerüstete Soldaten übernommen (sie hatten ihre Ausrüstung mit den Leveln
 * bezahlt); die Level bleiben und zählen jetzt als Drill (+Angriff, Verteidigung, Leben). So wird kein Stand schwächer.
 */
function v11to12(s: any, content: Content): any {
  const units: Record<string, { plain: number; geared: number }> = {};
  let total = 0;
  for (const u of content.combat.units) {
    const n = s.nodes?.[u.node ?? `u_${u.id}`];
    const size = n ? oldTroopSize(n.tier ?? 1, n.level ?? 0) : 0;
    if (size > 0) {
      units[u.id] = { plain: 0, geared: size };
      total += size;
    }
  }
  const army = { units, queue: [], refill: {}, due: {} };
  const t = s.time ?? 0;
  const notes = total
    ? [`Neu: Soldaten werden jetzt ausgebildet. Deine ${total} Krieger stehen als ausgerüstete Soldaten bereit; die Level der Einheiten zählen als Drill.`]
    : [];
  return { ...s, version: 12, army, log: [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))] };
}

/**
 * v13 → v14 (Runde 3, Phase 2: Urzeit neu, Nahrung als Mischform):
 * - Der alte Rohstoff „Nahrung“ wird zur Sorte Beeren (Nährwert 1, also 1 : 1); auch in den Puffern der Gebäude.
 * - Der Wald ist jetzt ein Knoten (wächst von selbst nach) und steht in jedem Spiel.
 * - Gebaute Knoten bleiben (Förster, Seilerei und Spitzenmacher gehören jetzt in die Jungsteinzeit, laufen aber weiter).
 */
export function v13to14(s: any): any {
  const res = { ...(s.res ?? {}) };
  const toBerries = (v: unknown) => D(typeof v === 'object' && v ? (v as any).toString() : Number(v ?? 0));
  let moved = D(0);
  if (res.food !== undefined) {
    moved = toBerries(res.food);
    res.berries = D(res.berries ? (res.berries as any).toString() : 0).add(moved);
    delete res.food;
  }
  const nodes: Record<string, any> = {};
  for (const [id, n] of Object.entries<any>(s.nodes ?? {})) {
    const buf = n.buf;
    if (!buf) {
      nodes[id] = n;
      continue;
    }
    const fix = (b?: Record<string, number>) => {
      if (!b || b.food === undefined) return b;
      const { food, ...rest } = b;
      return { ...rest, berries: (rest.berries ?? 0) + food };
    };
    nodes[id] = { ...n, buf: { in: fix(buf.in), out: fix(buf.out) } };
  }
  nodes.forest ??= { tier: 1, level: 1 };
  // Der neue Wald steht voll da (400 Bäume), auch wenn der alte Förster-Wald kleiner war
  const trees = res.trees ? D((res.trees as any).toString()) : D(0);
  res.trees = trees.lt(400) ? D(400) : trees;
  const t = s.time ?? 0;
  const text = moved.gt(0)
    ? `Neu: Nahrung gibt es jetzt in Sorten (Beeren, Fleisch, gebratenes Fleisch). Deine ${Math.floor(moved.toNumber())} Nahrung liegen jetzt als Beeren im Lager.`
    : 'Neu: Nahrung gibt es jetzt in Sorten (Beeren, Fleisch, gebratenes Fleisch).';
  return { ...s, version: 14, res, nodes, log: [{ t, text, kind: 'info' }, ...(s.log ?? [])] };
}

/** Umbenannte Kennungen (Runde 3, Phase 2.5): alt → neu. */
export const renamedIds: Record<string, string> = { b_longhouse: 'b_townhall' };

/**
 * v15 → v16 (Runde 3, Phase 2.5): Das Langhaus heißt Rathaus – auch die Kennung. Alle Schlüssel und Texte im Spielstand,
 * die die alte Kennung enthalten (Knoten, Entdeckt/Gesehen, Arbeitsplätze, Kennzahlen wie „made:…“), werden umbenannt;
 * in der Chronik wird „Langhaus“ zu „Rathaus“. Decimal-Werte bleiben unberührt.
 */
export function v15to16(s: any): any {
  const ids = Object.entries(renamedIds);
  const fixStr = (v: string) => ids.reduce((x, [a, b]) => x.split(a).join(b), v);
  const walk = (v: any): any => {
    if (typeof v === 'string') return fixStr(v);
    if (Array.isArray(v)) return v.map(walk);
    if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) {
      const out: Record<string, any> = {};
      for (const [k, x] of Object.entries(v)) out[fixStr(k)] = walk(x);
      return out;
    }
    return v;
  };
  const next = walk(s);
  next.log = (next.log ?? []).map((e: any) => (typeof e?.text === 'string' ? { ...e, text: e.text.split('Langhaus').join('Rathaus') } : e));
  return { ...next, version: 16 };
}

/**
 * v18 → v19 (Runde 3, Phase 2.9): Lager stehen im neuen Dorf-Ast Lagerung und werden über einen Punkt im
 * Forschungszweig Lagerung freigeschaltet; Werkzeuge und Waffenkammer stehen in der Wirtschaft (Kennungen bleiben).
 * Wer ein Lager schon gebaut oder entdeckt hat, bekommt dessen Lager-Forschung geschenkt – nichts verschwindet.
 */
export function v18to19(s: any, content: Content): any {
  const done: Record<string, number> = { ...(s.research?.done ?? {}) };
  const flags: Record<string, string> = { ...(s.flags ?? {}) };
  const t = s.time ?? 0;
  const researchOf = (c: any): string | null => {
    if (!c || typeof c !== 'object') return null;
    if (typeof c.flag === 'string') return c.flag.startsWith('research:store_') ? c.flag.slice(9) : null;
    for (const x of c.all ?? []) {
      const r = researchOf(x);
      if (r) return r;
    }
    return null;
  };
  const given: string[] = [];
  for (const n of content.nodes) {
    if ((n.stage ?? 1) !== 1 || !n.effects.some((e) => e.type === 'storage')) continue;
    const q = researchOf(n.unlock);
    if (!q || done[q] !== undefined) continue;
    const known = (s.nodes?.[n.id]?.level ?? 0) > 0 || s.discovered?.[n.id] !== undefined;
    if (!known) continue;
    done[q] = t;
    flags['research:' + q] = '1';
    given.push(q);
  }
  const research = { ...(s.research ?? {}), done, queue: (s.research?.queue ?? []).filter((q: string) => !given.includes(q)) };
  const text = 'Neu: Lager haben einen eigenen Ast „Lagerung“ im Dorf, Werkzeuge und Waffenkammer stehen in der Wirtschaft. Neue Lager schaltest du im Wissen unter „Lagerung“ frei.';
  // Hinweis nur, wenn es schon Lager gab (sonst merkt der Spieler den Umzug gar nicht)
  const log = given.length ? [{ t, text, kind: 'info' }, ...(s.log ?? [])] : s.log ?? [];
  return { ...s, version: 19, research, flags, log };
}

/** Beruf je Glied bis Spielstand v19 (vor dem Berufsbaum) – für die Migration v19 → v20. */
const v19JobOfNode: Record<string, string> = {
  forester: 'woodcutter', lumberjack: 'woodcutter', sawmill: 'carpenter', platemill: 'carpenter',
  gatherer: 'gatherer', hunter: 'hunter', fisher: 'fisher', field: 'farmer',
  stonecollector: 'gatherer', quarry: 'stonemason', mason: 'stonemason',
  reedcutter: 'gatherer', ropery: 'farmer', workbench: 'toolmaker', toolsmith: 'smith',
  tipmaker: 'stonemason', fletcher: 'carpenter', bowyer: 'bowyer', armorer: 'tanner', weaponsmith: 'smith',
  coppermine: 'miner', tinmine: 'miner', smelter: 'smelter', foundry: 'smith',
  shepherd: 'herder', weaver: 'herder', chickens: 'herder', cattle: 'tanner',
  campfire: 'scholar', scribe: 'scholar', university: 'scholar',
  ironmine: 'miner', charcoal: 'charcoaler', bloomery: 'smelter', blastfurnace: 'smelter',
  goldpan: 'miner', goldmine: 'miner', mint: 'trader',
  marblequarry: 'stonemason', polisher: 'stonemason',
  steelworks: 'smelter', coalpit: 'miner',
  papermill: 'carpenter', printer: 'scholar', saltpeterworks: 'miner', powdermill: 'chemist',
  steamengine: 'engineer', factory: 'engineer',
  oilrig: 'miner', refinery: 'chemist', powerplant: 'engineer',
  sandpit: 'miner', siliconworks: 'chemist', chipfab: 'physicist', fusion: 'physicist',
  m_militia: 'militia',
  shrine: 'priest', priests: 'priest', theater: 'scholar', artists: 'stonemason',
};

/**
 * v19 → v20 (Runde 3, Phase 3: Berufe und Berufslinien). Kein Neustart.
 * - Erfahrung alter Berufe zieht zum neuen Beruf derselben Tätigkeit (z. B. Fischer → Jäger, Werkzeugmacher →
 *   Holzfäller, Zimmermann am Sägewerk → Förster); bei zwei Quellen zählt die größere.
 * - Laufbahn: Wer in einem Startberuf schon Level 4 hätte, hat ihn als Hauptberuf. Spätere Berufe mit Erfahrung
 *   kommen in die Laufbahn, wenn ein Vorberuf schon darin steht (so bleibt erarbeitetes Können erhalten).
 * - Gilden und Talente alter Berufe gehen an die Gilden der neuen Berufe (höchstes Level zählt), samt Entdeckung.
 */
export function v19to20(s: any, content: Content): any {
  const t = s.time ?? 0;
  const newJob: Record<string, string> = {};
  for (const n of content.nodes) if (n.job && (n.stage ?? 1) === 1) newJob[n.id] = n.job;
  // alter Beruf → neue Berufe (über die Glieder, die ihn hatten)
  const remap = new Map<string, Set<string>>();
  for (const [node, old] of Object.entries(v19JobOfNode)) {
    const nj = newJob[node];
    if (!nj) continue;
    if (!remap.has(old)) remap.set(old, new Set());
    remap.get(old)!.add(nj);
  }
  const profs = new Map(content.professions.map((p) => [p.id, p]));
  // Erfahrung: je alter Beruf an den Beruf der ersten (frühesten) Tätigkeit
  const firstOf = (old: string): string | undefined => {
    const set = remap.get(old);
    if (!set) return profs.has(old) ? old : undefined;
    return [...set].sort((a, b) => (profs.get(a)?.epoch ?? 99) - (profs.get(b)?.epoch ?? 99))[0];
  };
  const b = content.balance.residents;
  // 0.9.11: feste Tabelle von damals – die Erfahrung ist hier noch in alten Minuten, v24 → v25 rechnet sie um
  const levelOf = (m: number) => 1 + OLD_LEVEL_MIN.filter((x) => m >= x - 1e-9).length;
  const list = (s.residents?.list ?? []).map((r: any) => {
    const xp: Record<string, number> = {};
    for (const [j, m] of Object.entries((r.xp ?? {}) as Record<string, number>)) {
      const nj = firstOf(j);
      if (nj) xp[nj] = Math.max(xp[nj] ?? 0, m);
    }
    const career: Array<{ job: string; from?: string; t: number }> = [];
    const roots = Object.entries(xp).filter(([j, m]) => profs.get(j)?.root && levelOf(m) >= b.mainLevel).sort((a, c) => c[1] - a[1]);
    if (roots.length) {
      career.push({ job: roots[0][0], t });
      const later = Object.entries(xp)
        .filter(([j, m]) => !profs.get(j)?.root && profs.get(j)?.epoch !== undefined && levelOf(m) >= 2)
        .sort((a, c) => (profs.get(a[0])!.epoch ?? 0) - (profs.get(c[0])!.epoch ?? 0));
      for (const [j] of later) {
        const from = profs.get(j)!.from?.find((f) => career.some((c) => c.job === f) && levelOf(xp[f] ?? 0) >= b.mainLevel);
        if (from && !career.some((c) => c.from === from)) career.push({ job: j, from, t });
      }
    }
    return { ...r, xp, career, origin: r.origin ?? 'root' };
  });
  // Gilden, Talente und Gilden-Kategorien: alte Kennung → neue (höchstes Level)
  const nodes: Record<string, any> = { ...(s.nodes ?? {}) };
  const discovered: Record<string, any> = { ...(s.discovered ?? {}) };
  const viewed: Record<string, any> = { ...(s.viewed ?? {}) };
  const ids = (old: string, nj: string) => [
    [`guild_${old}`, `guild_${nj}`],
    [`talent_${old}_learn`, `talent_${nj}_learn`],
    [`talent_${old}_master`, `talent_${nj}_master`],
  ];
  for (const [old, set] of remap) {
    for (const nj of set) {
      if (nj === old) continue;
      for (const [a, c] of ids(old, nj)) {
        for (const key of Object.keys(s.nodes ?? {})) {
          if (key !== a && !key.startsWith(a + '_t')) continue;
          const to = c + key.slice(a.length);
          const st = s.nodes[key];
          const cur = nodes[to];
          if (!cur || (cur.level ?? 0) < (st.level ?? 0)) nodes[to] = { ...st };
          if (s.discovered?.[key] !== undefined && discovered[to] === undefined) discovered[to] = s.discovered[key];
        }
      }
      if (s.discovered?.['gj_' + old] !== undefined && discovered['gj_' + nj] === undefined) discovered['gj_' + nj] = s.discovered['gj_' + old];
      if (s.viewed?.['gj_' + old]) viewed['gj_' + nj] = true;
    }
    // Alte Kennungen, die es nicht mehr gibt, entfernen. Runde 3, Phase 10: auch wenn die Kennung später wieder einen
    // Beruf bezeichnet (Zimmermann der Epoche 5), aber hier auf andere Berufe umgezogen ist – sonst bliebe die alte Gilde
    const moved = !set.has(old);
    if (moved || !profs.has(old) || !content.nodes.some((n) => n.job === old)) {
      for (const key of Object.keys(nodes)) if (key === `guild_${old}` || key.startsWith(`guild_${old}_t`) || key.startsWith(`talent_${old}_`)) if (moved || !content.nodes.some((n) => n.id === key)) delete nodes[key];
    }
  }
  const text = 'Neu: Berufe und Berufslinien. Bewohner haben jetzt Level 1–5 je Tätigkeit, ab Level 4 einen Hauptberuf und können befördert werden (Gilden › Berufsbaum).';
  // Hinweis nur, wenn schon jemand gearbeitet hat (sonst gibt es nichts umzustellen)
  const worked = list.some((r: any) => Object.keys(r.xp).length > 0);
  const log = worked ? [{ t, text, kind: 'info' }, ...(s.log ?? [])] : s.log ?? [];
  return { ...s, version: 20, residents: { ...(s.residents ?? {}), list }, nodes, discovered, viewed, log };
}

/**
 * v21 → v22 (Runde 3, Phase 4): Forschung ist levelbar – alles Erforschte steht auf Level 1. Die Warteschlange bleibt
 * vollständig erhalten (auch ein dritter Eintrag aus der alten Schlange mit 3 Plätzen läuft noch zu Ende, nur neue
 * Aufträge achten auf 1 + 1), der Fortschritt der laufenden Forschung bleibt. Ein schon angelegtes Feld bekommt seine
 * Saatgut-Rücklage, sonst könnte es ohne Getreide nie wieder säen.
 */
function v21to22(s: any): any {
  const rs = s.research ?? { done: {}, queue: [], progress: 0, eureka: {} };
  const level: Record<string, number> = {};
  for (const id of Object.keys(rs.done ?? {})) level[id] = 1;
  const res = { ...(s.res ?? {}) };
  if ((s.nodes?.field?.level ?? 0) > 0) {
    const g = res.grain ? Number(res.grain.toString()) : 0;
    if (!(g >= 10)) res.grain = D(10);
  }
  const t = s.time ?? 0;
  const text = 'Neu: Forschung ist levelbar (1 aktiv + 1 wartend), der Aufstieg braucht Wellenziel, Tribut und Meilenstein. Die laufende Forschung läuft weiter.';
  const had = Object.keys(rs.done ?? {}).length > 0 || (rs.queue ?? []).length > 0;
  return { ...s, version: 22, res, research: { ...rs, level }, log: had ? [{ t, text, kind: 'info' }, ...(s.log ?? [])] : s.log ?? [] };
}

/**
 * v22 → v23 (Runde 3, Phase 5): Energie-Zuteilung (leer – Ochsen gibt es erst jetzt). Verderb braucht keinen Zustand.
 */
function v22to23(s: any): any {
  const t = s.time ?? 0;
  const text = 'Neu in der Bronzezeit: Nahrung verdirbt, Salz und Pökelfleisch halten sie frisch, Ochsen treiben Gebäude an (Wirtschaft › Energie).';
  const bronze = (s.age ?? 1) >= 3;
  return { ...s, version: 23, energy: s.energy ?? {}, log: bronze ? [{ t, text, kind: 'info' }, ...(s.log ?? [])] : s.log ?? [] };
}

/** Arbeitsminuten für Level 2–5 bis Spielstand 24 (Runde 3, Phase 3 bis 0.9.10). */
const OLD_LEVEL_MIN = [6, 16, 32, 80];
/** Arbeitsminuten für Level 2–5 in Spielstand 25 (0.9.11). */
const V25_LEVEL_MIN = [12, 35, 75, 180];
/** Arbeitsminuten für Level 2–5 in Spielstand 26 und 27 (0.9.12 bis 0.10.2). */
const V26_LEVEL_MIN = [30, 75, 150, 300];

/** Erfahrung stückweise von einer Lerntabelle auf eine andere umrechnen (gleiches Level, gleicher Fortschritt). */
function convertXp(m: number, from: number[], to: number[]): number {
  let lo = 0;
  let nlo = 0;
  for (let i = 0; i < from.length; i++) {
    const hi = from[i];
    const nhi = to[i] ?? hi;
    if (m < hi) return nlo + ((m - lo) / (hi - lo)) * (nhi - nlo);
    lo = hi;
    nlo = nhi;
  }
  return nlo + (m - lo);
}

function rescaleXp(s: any, from: number[], to: number[], version: number): any {
  const list = (s.residents?.list ?? []).map((r: any) => ({
    ...r,
    xp: Object.fromEntries(Object.entries((r.xp ?? {}) as Record<string, number>).map(([j, m]) => [j, convertXp(Number(m) || 0, from, to)])),
  }));
  return { ...s, version, residents: { ...(s.residents ?? {}), list } };
}

/**
 * v24 → v25 (0.9.11): Bewohner lernen langsamer. Erfahrung stückweise umrechnen, damit jeder sein Level und den
 * Fortschritt darin behält; über Level 5 hinaus zählt sie 1:1 weiter.
 */
function v24to25(s: any): any {
  return rescaleXp(s, OLD_LEVEL_MIN, V25_LEVEL_MIN, 25);
}

/** v25 → v26 (0.9.12, Spieler: Level 2 erst nach etwa einer Stunde): dieselbe Umrechnung auf die neue Tabelle. */
function v25to26(s: any): any {
  // Runde 3, Phase 6.3: Ziel fest (die Tabelle in balance.ts hat sich mit v28 wieder geändert)
  return rescaleXp(s, V25_LEVEL_MIN, V26_LEVEL_MIN, 26);
}

/**
 * v23 → v24 (0.9.10): Zähler für Bewohner zum Höchstpreis (leer – der nächste Höchstpreis-Kauf beginnt bei 1).
 */
function v23to24(s: any): any {
  const rs = s.residents ?? {};
  return { ...s, version: 24, residents: { ...rs, capBuys: rs.capBuys ?? { n: 0, caps: {} } } };
}

/**
 * v26 → v27 (0.10.0, Runde 3 Phase 6): Der Rennofen macht jetzt Roheisen; Eisenbarren kommen aus der Grobschmiede.
 * Wer schon einen Rennofen hat, bekommt die Grobschmiede auf Level 1 dazu, damit die Eisenkette nicht stehen bleibt.
 * Neue Felder (Ablassen, Logistik) brauchen keine Umrechnung.
 */
function v26to27(s: any): any {
  const nodes = { ...(s.nodes ?? {}) };
  const notes: string[] = [];
  const hasBloomery = Object.entries(nodes).some(([id, n]: [string, any]) => (id === 'bloomery' || id.startsWith('bloomery_t')) && (n?.level ?? 0) > 0);
  if (hasBloomery && !((nodes.forge?.level ?? 0) > 0)) {
    nodes.forge = { ...(nodes.forge ?? {}), tier: 1, level: 1 };
    notes.push('Neu: Der Rennofen macht Roheisen und Schlacke. Die Grobschmiede (geschenkt) schmiedet daraus Eisenbarren.');
  }
  const t = s.time ?? 0;
  return { ...s, version: 27, nodes, log: [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))] };
}

/**
 * v27 → v28 (0.10.3, Runde 3 Phase 6.3): Bewohner lernen langsamer (Level 5 nach 10 h statt 5 h) – Erfahrung stückweise
 * umrechnen wie in v25/v26. Neue Felder (Miliz-Rang, Kampfzahl, Beförderung in der Ausbildungs-Schlange) sind optional.
 */
function v27to28(s: any, content: Content): any {
  return rescaleXp(s, V26_LEVEL_MIN, content.balance.residents.levelMin, 28);
}

/**
 * v28 → v29 (0.11.0, Runde 3 Phase 7): Gegner haben jetzt Klasse, Rüstungsart und Eigenschaften statt einer Rüstungszahl.
 * Eine gerade laufende Welle passt nicht mehr dazu und wird abgebrochen – sie zählt weder als Sieg noch als Niederlage,
 * die Welle bleibt dieselbe und kann sofort neu gestartet werden. Kampftempo und Kampfbericht sind neue, optionale Felder.
 */
function v28to29(s: any): any {
  const w = s.waves ?? {};
  if (!w.battle) return { ...s, version: 29 };
  const t = s.time ?? 0;
  const note = { t, text: `Neue Kampfregeln: Die laufende Welle ${w.battle.wave} wurde abgebrochen und kann sofort neu starten.`, kind: 'info' };
  return { ...s, version: 29, waves: { ...w, battle: null, restUntil: 0 }, log: [...(s.log ?? []), note] };
}

/**
 * v29 → v30 (0.12.0, Runde 3 Phase 8): Festung. Türme stehen einzeln auf Turmplätzen; die alten Turm-Knoten (je Typ
 * ein Turm) werden zu Turmtypen. Jeder gebaute alte Turm wird ein Turm im Kern (Plätze in Bau-Reihenfolge, alte
 * Reihenfolge `mapTowerNodes`) mit seinem Typ und dem Level der aktiven Stufe (höchstens 5). Die Palisade mit
 * Speerstellung gibt es jetzt von Anfang an. Die alten Spezialisierungen je Turmtyp entfallen (neu: je Turm ab Level 3).
 */
function v29to30(s: any): any {
  const nodes = { ...(s.nodes ?? {}) };
  const flags = { ...(s.flags ?? {}) };
  const slots: Record<string, { type?: string }> = {};
  const notes: string[] = [];
  const levelOf = (base: string) => {
    let lvl = 0;
    for (const [id, n] of Object.entries<any>(nodes)) if ((id === base || id.startsWith(base + '_t')) && (n?.level ?? 0) > 0 && !n.off) lvl = Math.max(lvl, n.level);
    if (!lvl && (nodes[base]?.level ?? 0) > 0) lvl = nodes[base].level;
    return lvl;
  };
  let k = 0;
  for (const base of mapTowerNodes) {
    const lvl = levelOf(base);
    if (!lvl || k >= 8) continue;
    k++;
    const slot = `tp_kern_${k}`;
    nodes[slot] = { tier: 1, level: Math.min(5, lvl) };
    slots[slot] = { type: base.replace(/^tw_/, '') };
  }
  if (!((nodes.tw_wood?.level ?? 0) > 0)) nodes.tw_wood = { ...(nodes.tw_wood ?? {}), tier: 1, level: 1 };
  let specs = 0;
  for (const key of Object.keys(flags))
    if (key.startsWith('choice:spec_')) {
      delete flags[key];
      specs++;
    }
  if (k) notes.push(`Festung: Deine ${k} Türme stehen jetzt einzeln auf Turmplätzen im Kern (Verteidigung › Kern). Typen wählst du je Turm.`);
  if (specs) notes.push('Die Spezialisierungen je Turmtyp gibt es nicht mehr – ab Level 3 spezialisierst du jeden Turm einzeln.');
  const t = s.time ?? 0;
  return {
    ...s,
    version: 30,
    nodes,
    flags,
    fort: { slots, dmg: {}, rng: (s.residents?.rng ?? 0) ^ 0x5eed8 },
    log: [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))],
  };
}

/**
 * Runde 3, Phase 9 (Spielstand 31): Aufklärung in Stufen – Spähtrupp, Kundschafter und Kriegsrat werden auf Stufen
 * umgerechnet (Spähtrupp → Wachposten, Kundschafter + Kriegsrat → Späher, erst ab der Bronzezeit, sonst zum Wachposten).
 * Held: Ausdauer voll, Schmuck ohne Würfe (die kommen mit dem nächsten Level), keine Edelsteine.
 */
function v30to31(s: any): any {
  const nodes = { ...(s.nodes ?? {}) };
  const lvl = (id: string) => Math.max(0, ...Object.entries<any>(nodes).filter(([k]) => k === id || k.startsWith(id + '_t')).map(([, n]) => n?.level ?? 0));
  const scout = lvl('sc_scout');
  const rest = lvl('sc_ranger') + lvl('sc_council');
  for (const k of Object.keys(nodes)) if (/^sc_(scout|ranger|council)(_t\d+)?$/.test(k)) delete nodes[k];
  const notes: string[] = [];
  const age = s.age ?? 1;
  if (scout + rest > 0) {
    const toScouts = age >= 3 ? rest : 0;
    nodes.sc_post = { tier: 1, level: Math.min(5, Math.max(1, scout + (age >= 3 ? 0 : rest))) };
    if (toScouts > 0) nodes.sc_scouts = { tier: 1, level: Math.min(5, toScouts) };
    notes.push(`Aufklärung in Stufen: Deine Späher sind jetzt ${toScouts > 0 ? 'Wachposten und Späher' : 'ein Wachposten'}. Bis Stufe 6 zeigt die Aufklärung Schätzungen – genaue Werte gibt es ab Radar.`);
  }
  const t = s.time ?? 0;
  return {
    ...s,
    version: 31,
    nodes,
    scout: { stage: 0, seed: ((s.fort?.rng ?? 0) ^ 0x5c0d7) | 0 },
    hero: { stamina: 1, rolls: {}, gems: [], sockets: {}, rng: ((s.residents?.rng ?? 0) ^ 0x4e70) | 0 },
    log: [...(s.log ?? []), ...notes.map((text) => ({ t, text, kind: 'info' }))],
  };
}

export const saveMigrations: Content['saveMigrations'] = { 6: v6to7, 8: v8to9, 9: v9to10, 10: v10to11, 11: v11to12, 13: v13to14, 15: v15to16, 18: v18to19, 19: v19to20, 21: v21to22, 22: v22to23, 23: v23to24, 24: v24to25, 25: v25to26, 26: v26to27, 27: v27to28, 28: v28to29, 29: v29to30, 30: v30to31 };
