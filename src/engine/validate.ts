import { contentRecipes } from './recipes';
import { allInputs, costResources, wearOptions } from './formulas';
import type { Cond, Content, Effect } from './types';

/** Prüft Inhalte auf doppelte IDs und kaputte Verweise. Liefert Fehlermeldungen. */
export function validateContent(c: Content): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const dup = (id: string) => {
    if (ids.has(id)) errors.push('Doppelte ID: ' + id);
    ids.add(id);
  };
  const res = new Set(c.resources.map((r) => r.id));
  const resGroups = new Set(c.resources.map((r) => r.group).filter((x): x is string => !!x));
  const groups = new Set(c.storageGroups.map((g) => g.id));
  const realms = new Set(c.realms.map((r) => r.id));
  const cats = new Set(c.categories.map((x) => x.id));
  const nodes = new Set(c.nodes.map((x) => x.id));
  // Runde 3, Phase 3: Berufsbaum – Vorberufe gibt es, sie liegen in einer früheren Epoche, Startberufe nur in Epoche 1
  const profs = new Map(c.professions.map((p) => [p.id, p]));
  for (const p of c.professions) {
    if (p.epoch === undefined) continue;
    if (!p.root && !p.from?.length) errors.push(`Beruf ${p.id}: weder Startberuf noch Vorberuf`);
    if (p.root && p.epoch !== 1) errors.push(`Beruf ${p.id}: Startberuf außerhalb von Epoche 1`);
    for (const f of p.from ?? []) {
      const q = profs.get(f);
      if (!q) errors.push(`Beruf ${p.id}: Vorberuf ${f} fehlt`);
      else if ((q.epoch ?? 0) >= p.epoch) errors.push(`Beruf ${p.id}: Vorberuf ${f} nicht aus einer früheren Epoche`);
    }
  }
  for (const r of c.resources) {
    dup('res:' + r.id);
    if (r.storage && !groups.has(r.storage)) errors.push(`Rohstoff ${r.id}: Lagergruppe ${r.storage} fehlt`);
  }
  for (const r of c.realms) dup(r.id);
  for (const x of c.categories) {
    dup(x.id);
    if (!realms.has(x.realm)) errors.push(`Kategorie ${x.id}: Reich ${x.realm} fehlt`);
  }
  const researchIds = new Set(c.research.map((x) => x.id));
  const all = new Set([...realms, ...cats, ...nodes, ...c.choices.map((x) => x.id), ...researchIds]);
  const cond = (where: string, k?: Cond) => {
    if (!k || k === true) return;
    if ('all' in k) return k.all.forEach((x) => cond(where, x));
    if ('any' in k) return k.any.forEach((x) => cond(where, x));
    if ('not' in k) return cond(where, k.not);
    if ('atLeast' in k) return k.of.forEach((x) => cond(where, x));
    if ('jobLevel' in k && k.jobLevel !== '*' && !c.professions.some((p) => p.id === k.jobLevel)) errors.push(`${where}: Beruf ${k.jobLevel} fehlt`);
    if ('flag' in k && k.flag.startsWith('research:') && !researchIds.has(k.flag.slice(9))) errors.push(`${where}: Forschung ${k.flag.slice(9)} fehlt`);
    if ('res' in k && !res.has(k.res)) errors.push(`${where}: Rohstoff ${k.res} fehlt`);
    if ('node' in k && !nodes.has(k.node)) errors.push(`${where}: Knoten ${k.node} fehlt`);
    if ('visible' in k && !all.has(k.visible)) errors.push(`${where}: Element ${k.visible} fehlt`);
    if ('stat' in k) {
      const m = /^(made|spent|worn):(.+)$/.exec(k.stat);
      if (m && !res.has(m[2]) && !resGroups.has(m[2])) errors.push(`${where}: Rohstoff ${m[2]} in ${k.stat} fehlt`);
    }
  };
  const eff = (where: string, e: Effect) => {
    if (e.type === 'produce' && !res.has(e.res)) errors.push(`${where}: Rohstoff ${e.res} fehlt`);
    if (e.type === 'convert')
      for (const r of [...Object.keys(allInputs(e)), ...Object.keys(e.output)])
        if (!res.has(r)) errors.push(`${where}: Rohstoff ${r} fehlt`);
    if (e.type === 'storage' && !groups.has(e.group)) errors.push(`${where}: Lagergruppe ${e.group} fehlt`);
    if (e.type === 'stat') cond(where, e.when);
    if ((e.type === 'produce' || e.type === 'convert') && e.wear)
      for (const o of wearOptions(e.wear)) if (!res.has(o.res)) errors.push(`${where}: Betriebsstoff ${o.res} fehlt`);
    if (e.type === 'stat' && e.key.startsWith('node%:') && !nodes.has(e.key.slice(6))) errors.push(`${where}: Querverbindung auf fehlenden Knoten ${e.key.slice(6)}`);
  };
  for (const r of c.realms) { cond(r.id, r.unlock); cond(r.id, r.tease); }
  for (const x of c.categories) { cond(x.id, x.unlock); cond(x.id, x.tease); }
  for (const n of c.nodes) {
    dup(n.id);
    if (!cats.has(n.category)) errors.push(`Knoten ${n.id}: Kategorie ${n.category} fehlt`);
    cond(n.id, n.unlock);
    cond(n.id, n.tease);
    n.effects.forEach((e) => eff(n.id, e));
    for (const t of n.cost.tiers) for (const r of Object.keys(t)) if (!res.has(r)) errors.push(`${n.id}: Kostenrohstoff ${r} fehlt`);
    if (n.cost.extras)
      for (const step of Object.values(n.cost.extras)) for (const r of Object.keys(step)) if (!res.has(r)) errors.push(`${n.id}: Zusatzrohstoff ${r} fehlt`);
    for (const l of n.cost.levels ?? []) for (const [r] of l) if (!res.has(r)) errors.push(`${n.id}: Level-Rohstoff ${r} fehlt`);
    for (const g of [...Object.values(n.gates?.level ?? {}), ...Object.values(n.gates?.tier ?? {})]) cond(n.id + ' (Hürde)', g);
    // Rezeptwahl (Phase 4c): alle Umwandlungen eines Glieds laufen mit derselben Rate, sonst stimmt die Anzeige nicht
    const convs = n.effects.filter((e) => e.type === 'convert');
    if (convs.length > 1 && convs.some((e) => e.type === 'convert' && convs[0].type === 'convert' && e.perMin !== convs[0].perMin))
      errors.push(`${n.id}: Rezepte mit unterschiedlicher Rate`);
  }
  for (const ch of c.choices) {
    dup(ch.id);
    if (!cats.has(ch.category)) errors.push(`Wahl ${ch.id}: Kategorie ${ch.category} fehlt`);
    cond(ch.id, ch.unlock);
    for (const o of ch.options) o.effects.forEach((e) => eff(`${ch.id}/${o.id}`, e));
  }
  for (const r of c.research) {
    dup(r.id);
    if (!cats.has(r.category)) errors.push(`Forschung ${r.id}: Kategorie ${r.category} fehlt`);
    for (const q of r.requires ?? []) if (!researchIds.has(q)) errors.push(`Forschung ${r.id}: Voraussetzung ${q} fehlt`);
    for (const q of r.requires ?? []) {
      const req = c.research.find((x) => x.id === q);
      if (req && req.ring > r.ring) errors.push(`Forschung ${r.id}: Voraussetzung ${q} kommt erst in Zeitalter ${req.ring}`);
    }
    cond(r.id, r.eureka?.cond);
    r.effects.forEach((e) => eff(r.id, e));
  }
  // Runde 3, Phase 2.6: Jedes Gut der Leiste (außer Nahrungs-Sorten) in genau einer Gruppe der Rohstoff-Leiste
  const inBar = new Map<string, string>();
  for (const bg of c.barGroups ?? []) {
    dup('bar:' + bg.id);
    for (const r of bg.res) {
      if (!res.has(r)) errors.push(`Leisten-Gruppe ${bg.id}: Rohstoff ${r} fehlt`);
      if (inBar.has(r)) errors.push(`Rohstoff ${r} in zwei Leisten-Gruppen (${inBar.get(r)}, ${bg.id})`);
      inBar.set(r, bg.id);
    }
  }
  // Runde 3, Phase 2.8: Jeder Stufen-Knoten hat seinen Vorgänger (Stufe − 1, gleiche Grundkennung) und steht genau eine
  // Epoche nach ihm – keine Lücke in den Epochen
  {
    const byId = new Map(c.nodes.map((n) => [n.id, n]));
    const catRing = new Map(c.categories.map((x) => [x.id, x.ring]));
    const ep = (n: (typeof c.nodes)[number]) => Math.max(n.ring ?? 0, catRing.get(n.category) ?? 1);
    for (const n of c.nodes) {
      if ((n.stage ?? 1) <= 1) continue;
      const p = n.after ? byId.get(n.after) : undefined;
      if (!p) errors.push(`Stufen-Knoten ${n.id} ohne Vorgänger`);
      else if ((p.base ?? p.id) !== n.base || (p.stage ?? 1) !== n.stage! - 1) errors.push(`Stufen-Knoten ${n.id}: Vorgänger ${p.id} ist nicht Stufe ${n.stage! - 1} derselben Linie`);
      else if (ep(n) !== ep(p) + 1) errors.push(`Stufen-Knoten ${n.id}: Epoche ${ep(n)} folgt nicht direkt auf ${p.id} (Epoche ${ep(p)})`);
    }
  }
  // Runde 3, Phase 2.9: Stufe II+ kostet schon auf Level 1 mehr als ein Gut (Spieltest 0.8.0, Bild 14/15)
  if ((c.balance.stageExtraGoods ?? 0) > 0)
    for (const n of c.nodes) {
      if ((n.stage ?? 1) < 2 || !n.cost.levels?.length) continue;
      const list = n.cost.levels[Math.min(n.stage!, n.cost.levels.length) - 1] ?? [];
      if (list.length >= 2 && new Set(list.slice(0, 1 + (n.stage! - 1) * c.balance.stageExtraGoods!).map(([r]) => r)).size < 2)
        errors.push(`Stufen-Knoten ${n.id}: Level 1 kostet nur ein Gut`);
    }
  if (c.barGroups?.length) for (const r of c.resources) if (r.bar !== false && !r.pool && !inBar.has(r.id)) errors.push(`Rohstoff ${r.id} in keiner Leisten-Gruppe`);

  // Runde 3, Phase 2.5: Waffen nur für Kampf – Truppen, Held, Türme, Miliz und Militärgebäude (UMBAU-PLAN 2.8)
  const weapons = new Set(c.resources.filter((r) => r.weapon).map((r) => r.id));
  const combatRealms = new Set(c.realms.filter((r) => r.combat).map((r) => r.id));
  const combatCats = new Set(c.categories.filter((x) => x.combat || combatRealms.has(x.realm)).map((x) => x.id));
  const weaponIn = (rs: Iterable<string>) => [...rs].filter((r) => weapons.has(r));
  for (const n of c.nodes) {
    if (combatCats.has(n.category)) continue;
    // Wer Waffen herstellt, darf Waffen weiterverarbeiten (z. B. später Aufrüsten); sonst nie
    const makesWeapon = n.effects.some((e) => (e.type === 'produce' && weapons.has(e.res)) || (e.type === 'convert' && weaponIn(Object.keys(e.output)).length > 0));
    const costRes = [
      ...n.cost.tiers.flatMap((t) => Object.keys(t)),
      ...Object.values(n.cost.extras ?? {}).flatMap((s) => Object.keys(s)),
      ...(n.cost.levels ?? []).flatMap((l) => l.map(([r]) => r)),
    ];
    for (const r of weaponIn(costRes)) errors.push(`Waffe ${r} als Kosten bei ${n.id} (kein Kampf-Knoten)`);
    for (const e of n.effects) {
      if ((e.type === 'produce' || e.type === 'convert') && e.wear)
        for (const r of weaponIn(wearOptions(e.wear).map((o) => o.res))) errors.push(`Waffe ${r} als Verschleiß bei ${n.id} (kein Kampf-Knoten)`);
      if (e.type === 'convert' && !makesWeapon) for (const r of weaponIn(Object.keys(allInputs(e)))) errors.push(`Waffe ${r} als Zutat bei ${n.id} (kein Kampf-Knoten)`);
    }
  }
  for (const a of c.ages) for (const r of weaponIn(Object.keys(a.cost))) errors.push(`Waffe ${r} im Aufstiegs-Tribut zu Epoche ${a.n}`);
  for (const [age, list] of Object.entries(c.balance.levelFill.perAge)) for (const r of weaponIn(list)) errors.push(`Waffe ${r} als Füllgut der Epoche ${age} (balance.levelFill)`);

  for (const a of c.ages) {
    for (const r of Object.keys(a.cost)) if (!res.has(r)) errors.push(`Zeitalter ${a.n}: Rohstoff ${r} fehlt`);
    // Runde 3, Phase 4: Meilenstein-Bedingungen prüfen wie jede andere Bedingung
    for (const q of a.milestone ?? []) cond(`Zeitalter ${a.n}`, q);
    for (const d of a.doctrines) d.effects.forEach((e) => eff('Doktrin ' + d.id, e));
  }
  errors.push(...sourceErrors(c, 4));
  // Runde 3, Phase 7: Kampf-Verweise (Schadensarten, Rüstungen, Klassen, Eigenschaften)
  const cb = c.combat;
  if (cb?.dmgTypes) {
    const dmg = (where: string, d: string | undefined) => {
      if (d && !cb.dmgTypes[d]) errors.push(`${where}: Schadensart ${d} fehlt`);
    };
    const cls = (where: string, k: string | undefined) => {
      if (k && !cb.classes[k]) errors.push(`${where}: Klasse ${k} fehlt`);
    };
    for (const [id, a] of Object.entries(cb.armors)) for (const d of Object.keys(a.vs)) dmg(`Rüstung ${id}`, d);
    for (const [k, m] of Object.entries(cb.bonus)) {
      cls('Bonus', k);
      for (const t of Object.keys(m)) cls(`Bonus ${k}`, t);
    }
    for (const [id, t] of Object.entries(cb.traits)) for (const d of [...(t.immune ?? []), ...(t.shieldPass ?? [])]) dmg(`Eigenschaft ${id}`, d);
    for (const t of cb.towers) {
      dmg(`Turm ${t.id}`, t.dmg);
      dmg(`Turm ${t.id}`, t.auraDmg);
      for (const k of Object.keys(t.bonus ?? {})) cls(`Turm ${t.id}`, k);
    }
    for (const u of cb.units) {
      dmg(`Einheit ${u.id}`, u.dmg);
      cls(`Einheit ${u.id}`, u.cls);
    }
    if (cb.militia) {
      dmg('Miliz', cb.militia.dmg);
      cls('Miliz', cb.militia.cls);
    }
    dmg('Held', cb.hero.dmgMelee);
    dmg('Held', cb.hero.dmgRanged);
    dmg('Fallen', cb.waves.trapDmg);
    for (const e of cb.enemies) {
      cls(`Gegner ${e.id}`, e.cls);
      for (const a of Array.isArray(e.armor) ? e.armor : [e.armor]) if (!cb.armors[a]) errors.push(`Gegner ${e.id}: Rüstung ${a} fehlt`);
      for (const t of e.traits ?? []) if (!cb.traits[t]) errors.push(`Gegner ${e.id}: Eigenschaft ${t} fehlt`);
    }
    for (const t of cb.waves.trials.list) {
      cls(`Prüfung ${t.name}`, t.cls);
      if (t.trait && !cb.traits[t.trait]) errors.push(`Prüfung ${t.name}: Eigenschaft ${t.trait} fehlt`);
    }
  }
  return errors;
}

/**
 * Runde 3, Phase 3.5: Jeder Rohstoff, der bis Epoche `upTo` bekannt werden kann (als Ertrag, Eingang oder Kosten eines
 * Knotens dieser Epochen oder als Tribut eines Aufstiegs), hat mindestens eine Quelle – Rezept, Nebenprodukt, Sorte,
 * Beute, Ruhm, Prestige, Startbestand oder einen Text `source` (wie `Game.sourcesOf`).
 */
export function sourceErrors(c: Content, upTo: number): string[] {
  const catRing = new Map(c.categories.map((x) => [x.id, x.ring]));
  const epoch = (n: Content['nodes'][number]) => Math.max(n.ring ?? 0, catRing.get(n.category) ?? 1);
  const known = new Set<string>();
  for (const n of c.nodes) {
    if (epoch(n) > upTo) continue;
    for (const e of n.effects) {
      if (e.type === 'produce') known.add(e.res);
      if (e.type === 'convert') [...Object.keys(e.input), ...Object.keys(e.output)].forEach((r) => known.add(r));
    }
    costResources(n.cost).forEach((r) => known.add(r));
  }
  for (const a of c.ages) if (a.n <= upTo) Object.keys(a.cost).forEach((r) => known.add(r));
  const has = new Set<string>();
  for (const r of contentRecipes(c)) [...Object.keys(r.output), ...Object.keys(r.byproducts)].forEach((x) => has.add(x));
  for (const r of c.resources) {
    if (r.pool) has.add(r.pool);
    if (r.source) has.add(r.id);
  }
  Object.keys(c.combat.waves.reward.loot).forEach((r) => has.add(r));
  Object.keys(c.start.resources ?? {}).forEach((r) => has.add(r));
  has.add('fame');
  has.add(c.balance.prestige.resource);
  return [...known].filter((r) => c.resources.some((x) => x.id === r) && !has.has(r)).map((r) => `Rohstoff ${r}: keine Quelle (Epoche 1–${upTo})`);
}
