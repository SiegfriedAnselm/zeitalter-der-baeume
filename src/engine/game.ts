import { D, Decimal, ZERO, dmin, roman } from './num';
import { allInputs, chainSteps, convertInput, costResources, effectValue, intelActive, levelCost, mainOutput, tierAgeRequirement, totalLevelsOf, wearActive, wearOptions } from './formulas';
import type {
  ResearchDef,
  AgeDef,
  CategoryDef,
  ChoiceDef,
  Cond,
  Content,
  Effect,
  GameEvent,
  GameState,
  Id,
  NodeDef,
  NodeState,
  WearOption,
  RealmDef,
  RecipeDef,
  ResourceDef,
} from './types';
import { contentRecipes, recipeInput } from './recipes';
import { deserialize, newState, serialize } from './state';
import { applyLosses, tickArmy } from './army';
import { estimateWave, finishBattle, startBattle, stepBattle } from './combat';
import { autoAssign, bestSkillShare, newResidents, rngSeedFrom, tickResidents, woundResidents, workInfo } from './residents';

/** `stocked`: Rezeptwahl-Automatik – alle Erzeugnisse liegen über dem Bedarf, das Glied wartet. */
export type Limit = 'ok' | 'idle' | 'input' | 'output' | 'paused' | 'stocked';

/** Ein Eintrag der „Benötigt“-Liste: eine einfache Bedingung oder eine Auswahl („eins davon“). */
export type ReqItem =
  | { kind: 'cond'; cond: Cond; ok: boolean; cur?: number; need?: number }
  | { kind: 'any'; items: ReqItem[]; ok: boolean; /** „mindestens n davon“ (fehlt = eins davon) */ need?: number };

/** Wofür ein Rohstoff gebraucht wird. */
export interface UsedFor {
  /** Kettenglieder, die ihn verarbeiten. */
  inputs: Id[];
  /** Knoten, deren Kosten ihn enthalten (irgendeine Stufe). */
  costs: Id[];
  /** Glieder, die ihn als Betriebsstoff verschleißen (ab einer Stufe). */
  wear: Id[];
  /** Zeitalter-Aufstiege, die ihn kosten. */
  ages: number[];
}

export interface MachineInfo {
  /** Mögliche Arbeitsgänge bzw. Produktion pro Sekunde (ohne Engpass). */
  max: Decimal;
  /** Tatsächlich, geglättet, pro Sekunde. */
  actual: number;
  limit: Limit;
  /** Rohstoff, der den Engpass verursacht. */
  limitRes?: Id;
  /** Fortschritt zur nächsten ganzen Einheit (0..1), für Fortschrittsbalken. */
  progress: number;
  /** Verschleiß: Betriebsstoff fehlt, das Glied arbeitet nur mit halber Leistung. */
  worn?: boolean;
  /** Werkzeug, das gerade verschlissen wird (Phase 4c). */
  tool?: Id;
  /** Rezept (Index in `effects`), das gerade läuft – bei Gliedern mit mehreren Umwandlungen. */
  recipe?: number;
  /** Lager voll: Die Ware geht gerade in den Ausgangspuffer dieses Guts (Gebäude läuft noch). */
  buffering?: Id;
}

/** Füllstand eines Puffers (Runde 3): Gut, Inhalt, Größe. */
export interface BufferSlot {
  res: Id;
  amount: number;
  cap: number;
}

export type BuyBlock =
  | { kind: 'max' }
  | { kind: 'age'; age: number }
  | { kind: 'res'; missing: Id[] }
  | { kind: 'cap'; res: Id[] }
  | { kind: 'gate'; items: ReqItem[] }
  | { kind: 'hidden' };

export interface BuyInfo {
  ok: boolean;
  /** Art des Kaufs. */
  action: 'hire' | 'level' | 'tier' | 'none';
  nextTier: number;
  nextLevel: number;
  cost: Record<Id, Decimal>;
  block?: BuyBlock;
  /** Hürden des nächsten Kaufs (erfüllt oder nicht) – für die „Benötigt“-Liste. */
  gates?: ReqItem[];
}

const MAX_LOG = 80;

export interface WavePrediction {
  won: boolean;
  /** Anteil der Mauer, der übrig bleibt (0..1). */
  wallLeft: number;
  killed: number;
  total: number;
  t: number;
}

export class Game {
  readonly content: Content;
  state: GameState;
  events: GameEvent[] = [];

  readonly resById = new Map<Id, ResourceDef>();
  readonly realmById = new Map<Id, RealmDef>();
  readonly catById = new Map<Id, CategoryDef>();
  readonly nodeById = new Map<Id, NodeDef>();
  readonly catsOfRealm = new Map<Id, CategoryDef[]>();
  readonly nodesOfCat = new Map<Id, NodeDef[]>();
  readonly choiceById = new Map<Id, ChoiceDef>();
  readonly researchById = new Map<Id, ResearchDef>();
  readonly researchOfCat = new Map<Id, ResearchDef[]>();
  readonly choicesOfCat = new Map<Id, ChoiceDef[]>();

  /** Abgeleitete Werte (bei Änderungen neu berechnet). */
  stats: Record<string, number> = {};
  caps: Record<Id, Decimal | null> = {};
  machines: Record<Id, MachineInfo> = {};
  /** Geglättete Nettorate je Rohstoff pro Sekunde. */
  net: Record<Id, number> = {};
  /** Geglättete Herstellung und Verbrauch (durch Kettenglieder) je Rohstoff pro Sekunde. */
  made: Record<Id, number> = {};
  used: Record<Id, number> = {};
  totalLevels = 0;

  /** Nebel: Knoten → Vorgänger, der gebaut sein muss. */
  readonly prevStep = new Map<Id, Id>();
  /** Position in der Kette (Verarbeitungsschritte) je Knoten – bestimmt den Kostenfaktor. */
  readonly chainStep: Map<Id, number>;
  /** Rezepte (Runde 3, Phase 1): alle und je Knoten. */
  readonly recipes: RecipeDef[];
  readonly recipesByNode = new Map<Id, RecipeDef[]>();
  /** Nahrung als Mischform (Runde 3, Phase 2): Sammel-Vorrat → seine Sorten (mit Nährwert). */
  readonly poolSorts = new Map<Id, ResourceDef[]>();

  private dirty = true;
  private visCache = new Map<Id, boolean>();
  private flowIn: Record<Id, Decimal> = {};
  private flowOut: Record<Id, Decimal> = {};
  private fullWarned = new Set<Id>();
  private learnRefreshedAt = 0;

  constructor(content: Content, state?: GameState) {
    this.content = content;
    for (const r of content.resources) {
      this.resById.set(r.id, r);
      if (r.pool) this.poolSorts.set(r.pool, [...(this.poolSorts.get(r.pool) ?? []), r]);
    }
    for (const r of content.realms) this.realmById.set(r.id, r);
    for (const c of content.categories) {
      this.catById.set(c.id, c);
      const list = this.catsOfRealm.get(c.realm) ?? [];
      list.push(c);
      this.catsOfRealm.set(c.realm, list);
    }
    for (const n of content.nodes) {
      this.nodeById.set(n.id, n);
      const list = this.nodesOfCat.get(n.category) ?? [];
      list.push(n);
      this.nodesOfCat.set(n.category, list);
    }
    // Nebel: Vorgänger je Knoten (explizit oder voriges Glied einer Kette)
    for (const n of content.nodes) {
      if (n.after !== undefined) {
        if (n.after) this.prevStep.set(n.id, n.after);
        continue;
      }
      const cat = this.catById.get(n.category);
      if (cat?.layout !== 'chain' || !isMachine(n)) continue;
      const list = this.nodesOfCat.get(n.category)!.filter(isMachine);
      const i = list.indexOf(n);
      if (i > 0) this.prevStep.set(n.id, list[i - 1].id);
    }
    this.chainStep = chainSteps(content.nodes, (r) => !!this.resById.get(r)?.raw);
    this.recipes = contentRecipes(content);
    for (const r of this.recipes) {
      const list = this.recipesByNode.get(r.node) ?? [];
      list.push(r);
      this.recipesByNode.set(r.node, list);
    }
    for (const c of content.choices) {
      this.choiceById.set(c.id, c);
      const list = this.choicesOfCat.get(c.category) ?? [];
      list.push(c);
      this.choicesOfCat.set(c.category, list);
    }
    for (const r of content.research) {
      this.researchById.set(r.id, r);
      const list = this.researchOfCat.get(r.category) ?? [];
      list.push(r);
      this.researchOfCat.set(r.category, list);
    }
    this.state = state ?? newState(content);
    if (!this.state.residents) this.state.residents = newResidents(content);
    this.learnRefreshedAt = this.state.time;
    this.recompute();
    this.checkDiscoveries(true);
    this.events = [];
  }

  get balance() {
    return this.content.balance;
  }

  // ------------------------------------------------------------ Zustand-Helfer

  node(id: Id): NodeState {
    return this.state.nodes[id] ?? { tier: 1, level: 0 };
  }

  /** Auslastung eines Knotens (0..1). */
  load(id: Id): number {
    return this.state.nodes[id]?.load ?? 1;
  }

  /** Gesamtlevel eines Knotens (Stufen eingerechnet). */
  totalLevelsOf(id: Id): number {
    const st = this.node(id);
    return totalLevelsOf(st.tier, st.level, this.nodeById.get(id)?.maxLevel ?? this.balance.maxLevel);
  }

  /** Ist der Knoten gebaut (mindestens Stufe I Level 1)? */
  isBuilt(id: Id): boolean {
    const n = this.state.nodes[id];
    return !!n && (n.level > 0 || n.tier > 1);
  }

  res(id: Id): Decimal {
    const sorts = this.poolSorts.get(id);
    if (sorts) {
      let sum = ZERO;
      for (const r of sorts) sum = sum.add((this.state.res[r.id] ?? ZERO).mul(r.nutrition ?? 1));
      return sum;
    }
    return this.state.res[id] ?? ZERO;
  }

  /** Ist das ein Sammel-Vorrat (z. B. „Nahrung“ = Summe der Sorten × Nährwert)? */
  isPool(id: Id): boolean {
    return this.poolSorts.has(id);
  }

  /**
   * Reihenfolge beim Essen eines Sammel-Vorrats: die gewählte (`state.eatOrder`), fehlende Sorten dahinter; ohne Wahl
   * zuerst, was am schnellsten verdirbt (Verderb-Rang), bei Gleichstand die Sorte mit dem kleineren Nährwert.
   */
  eatOrder(pool: Id): Id[] {
    const sorts = this.poolSorts.get(pool) ?? [];
    const auto = [...sorts].sort((a, b) => (a.spoil ?? 9) - (b.spoil ?? 9) || (a.nutrition ?? 1) - (b.nutrition ?? 1)).map((r) => r.id);
    const chosen = (this.state.eatOrder?.[pool] ?? []).filter((id) => auto.includes(id));
    return [...chosen, ...auto.filter((id) => !chosen.includes(id))];
  }

  /** Reihenfolge beim Essen setzen (undefined = Voreinstellung: was am schnellsten verdirbt). */
  setEatOrder(pool: Id, order: Id[] | undefined) {
    const eo = (this.state.eatOrder ??= {});
    if (order) eo[pool] = order.filter((id) => this.resById.get(id)?.pool === pool);
    else delete eo[pool];
  }

  /**
   * Bestand ausgeben (Kosten, Ausbildung, Aufstieg): Ein Sammel-Vorrat zieht aus seinen Sorten in der Reihenfolge
   * beim Essen (je Sorte Menge / Nährwert). Liefert die tatsächlich abgezogene Menge.
   */
  spend(id: Id, v: Decimal): Decimal {
    if (this.isPool(id)) {
      let left = v;
      for (const sid of this.eatOrder(id)) {
        if (left.lte(1e-9)) break;
        const nut = this.resById.get(sid)?.nutrition ?? 1;
        const have = this.state.res[sid] ?? ZERO;
        const take = dmin(have, left.div(nut));
        if (take.lte(0)) continue;
        this.state.res[sid] = have.sub(take);
        this.flowOut[sid] = (this.flowOut[sid] ?? ZERO).add(take);
        left = left.sub(take.mul(nut));
      }
      return v.sub(left.max(0));
    }
    const have = this.res(id);
    this.state.res[id] = have.sub(v);
    return v;
  }

  /** Bestand setzen (Tests, Startboni): Ein Sammel-Vorrat leert seine Sorten und legt alles in die Ausweich-Sorte. */
  setRes(id: Id, v: Decimal) {
    const sorts = this.poolSorts.get(id);
    if (!sorts) {
      this.state.res[id] = v;
      return;
    }
    for (const r of sorts) delete this.state.res[r.id];
    this.gain(id, v);
  }

  /** Bestand gutschreiben (Erstattung, Beute): Ein Sammel-Vorrat geht in seine Ausweich-Sorte. */
  gain(id: Id, v: Decimal) {
    const [rid, amount] = this.route(id, v.toNumber());
    this.state.res[rid] = (this.state.res[rid] ?? ZERO).add(amount);
  }

  /** Ertrag auf einen Sammel-Vorrat in seine Ausweich-Sorte umleiten (Menge / Nährwert). */
  route(id: Id, amount: number): [Id, number] {
    const p = this.resById.get(id)?.poolOf;
    if (!p) return [id, amount];
    return [p.fallback, amount / (this.resById.get(p.fallback)?.nutrition ?? 1)];
  }

  stat(key: string): Decimal {
    return this.state.stats[key] ?? ZERO;
  }

  addStat(key: string, v: Decimal) {
    this.state.stats[key] = this.stat(key).add(v);
  }

  cap(id: Id): Decimal | null {
    return this.caps[id] ?? null;
  }

  log(text: string, kind: GameEvent['type'] | 'info' | 'warn' = 'info') {
    const k = (['discover', 'level', 'age', 'info', 'warn'] as const).find((x) => x === kind) ?? 'info';
    this.state.log.unshift({ t: this.state.time, text, kind: k });
    if (this.state.log.length > MAX_LOG) this.state.log.length = MAX_LOG;
  }

  markDirty() {
    this.dirty = true;
  }

  // ------------------------------------------------------------ Bedingungen

  check(c: Cond | undefined): boolean {
    if (c === undefined || c === true) return true;
    if ('all' in c) return c.all.every((x) => this.check(x));
    if ('any' in c) return c.any.some((x) => this.check(x));
    if ('not' in c) return !this.check(c.not);
    if ('stat' in c) return this.stat(c.stat).gte(c.gte);
    if ('res' in c) return this.res(c.res).gte(c.gte);
    if ('node' in c) {
      const n = this.node(c.node);
      const tier = c.tier ?? 1;
      const level = c.level ?? 1;
      return n.tier > tier || (n.tier === tier && n.level >= level);
    }
    if ('levels' in c) return this.totalLevels >= c.levels;
    if ('age' in c) return this.state.age >= c.age;
    if ('flag' in c) {
      const f = this.state.flags[c.flag];
      return c.eq === undefined ? f !== undefined : f === c.eq;
    }
    if ('visible' in c) return this.isVisible(c.visible);
    if ('skill' in c) return bestSkillShare(this, c.skill) >= c.gte - 1e-9;
    if ('residents' in c) return this.state.residents.list.length >= c.residents;
    if ('wave' in c) return this.state.waves.best >= c.wave;
    if ('atLeast' in c) return c.of.filter((x) => this.check(x)).length >= c.atLeast;
    return false;
  }

  /**
   * Fortschritt zu einer Bedingung (für Hinweise wie „14 / 20 Bäume gepflanzt“).
   * Liefert den am wenigsten erfüllten Teil einer einfachen Bedingung.
   */
  condProgress(c: Cond | undefined): { cur: number; need: number; cond: Cond } | null {
    if (c === undefined || c === true) return null;
    if ('all' in c) {
      let worst: { cur: number; need: number; cond: Cond } | null = null;
      for (const x of c.all) {
        if (this.check(x)) continue;
        const p = this.condProgress(x);
        if (p && (!worst || p.cur / p.need < worst.cur / worst.need)) worst = p;
      }
      return worst;
    }
    if ('stat' in c) return { cur: this.stat(c.stat).toNumber(), need: c.gte, cond: c };
    if ('res' in c) return { cur: this.res(c.res).toNumber(), need: c.gte, cond: c };
    if ('levels' in c) return { cur: this.totalLevels, need: c.levels, cond: c };
    if ('residents' in c) return { cur: this.state.residents.list.length, need: c.residents, cond: c };
    if ('wave' in c) return { cur: this.state.waves.best, need: c.wave, cond: c };
    if ('skill' in c) return { cur: Math.round(bestSkillShare(this, c.skill) * 100), need: Math.round(c.gte * 100), cond: c };
    if ('atLeast' in c) return { cur: c.of.filter((x) => this.check(x)).length, need: c.atLeast, cond: c };
    if ('node' in c) {
      const n = this.node(c.node);
      const want = c.level ?? 1;
      return { cur: (c.tier ?? 1) < n.tier ? want : n.level, need: want, cond: c };
    }
    return null;
  }

  /** Heureka-Ziel mit Bibliotheks-Bonus: Mengen-Ziele (Zähler, Bestand) sinken um `eureka%` (höchstens −50 %). */
  eurekaCond(c: Cond): Cond {
    const f = Math.max(0.5, 1 + (this.stats['eureka%'] ?? 0));
    if (f === 1 || c === true) return c;
    if ('stat' in c) return { stat: c.stat, gte: Math.ceil(c.gte * f) };
    if ('res' in c) return { res: c.res, gte: Math.ceil(c.gte * f) };
    if ('all' in c) return { all: c.all.map((x) => this.eurekaCond(x)) };
    if ('any' in c) return { any: c.any.map((x) => this.eurekaCond(x)) };
    return c;
  }

  // ------------------------------------------------------------ Sichtbarkeit

  /** Sichtbar = Bedingung erfüllt und Elternteil sichtbar. Einmal sichtbar bleibt sichtbar. */
  isVisible(id: Id): boolean {
    if (this.state.discovered[id] !== undefined) return true;
    const cached = this.visCache.get(id);
    if (cached !== undefined) return cached;
    this.visCache.set(id, false); // Schutz gegen Zyklen
    let v = false;
    const realm = this.realmById.get(id);
    const cat = this.catById.get(id);
    const node = this.nodeById.get(id);
    const choice = this.choiceById.get(id);
    const research = this.researchById.get(id);
    if (research)
      v = this.isVisible(research.category) && this.state.age >= research.ring && (research.requires ?? []).every((r) => this.isResearched(r));
    if (choice) v = this.isVisible(choice.category) && this.check(choice.unlock);
    if (realm) v = this.check(realm.unlock);
    else if (cat) v = this.isVisible(cat.realm) && this.state.age >= cat.ring && this.check(cat.unlock);
    else if (node) {
      const prev = this.prevStep.get(node.id);
      // Gebautes bleibt sichtbar (z. B. wenn sich Freischaltbedingungen durch ein Update ändern).
      // Runde 3: Ein Knoten mit eigener Epoche (`ring`) erscheint erst in dieser Epoche – auch in einer früheren Kategorie
      const ageOk = this.state.age >= (node.ring ?? 0);
      v = (this.isBuilt(node.id) && this.isVisible(node.category)) || (this.isVisible(node.category) && ageOk && (!prev || this.isBuilt(prev)) && this.check(node.unlock));
    }
    this.visCache.set(id, v);
    return v;
  }

  /**
   * Als „???“ angedeutet: noch nicht sichtbar, aber ein direkter Nachbar
   * (Vorgänger in der Reihenfolge) ist sichtbar – oder eigene tease-Bedingung.
   */
  isTeased(id: Id): boolean {
    if (this.isVisible(id)) return false;
    const realm = this.realmById.get(id);
    if (realm) {
      if (realm.tease) return this.check(realm.tease);
      // Nebel: Äste eines späteren Zeitalter-Rings bleiben ganz verborgen
      if (realm.ring > this.state.age) return false;
      const list = this.content.realms;
      const i = list.indexOf(realm);
      return i > 0 && this.isVisible(list[i - 1].id) && this.firstHiddenIndex(list) === i;
    }
    const cat = this.catById.get(id);
    if (cat) {
      if (!this.isVisible(cat.realm)) return false;
      if (cat.tease) return this.check(cat.tease);
      // Nebel: Ein Zeitalter-Ring ist erst sichtbar, wenn man in diesem Zeitalter ist.
      if (cat.ring > this.state.age) return false;
      const list = this.catsOfRealm.get(cat.realm)!;
      const i = list.indexOf(cat);
      return i > 0 && this.isVisible(list[i - 1].id);
    }
    const research = this.researchById.get(id);
    if (research) {
      if (!this.isVisible(research.category) || research.ring > this.state.age) return false;
      const req = research.requires ?? [];
      // „???“, sobald alle Voraussetzungen sichtbar sind – also genau einen Schritt entfernt
      return req.every((r) => this.isVisible(r));
    }
    const node = this.nodeById.get(id);
    if (node) {
      if (!this.isVisible(node.category)) return false;
      if (node.tease) return this.check(node.tease);
      const prev = this.prevStep.get(node.id);
      if (prev) return this.isVisible(prev);
      const list = this.nodesOfCat.get(node.category)!;
      const i = list.indexOf(node);
      return i > 0 && this.isVisible(list[i - 1].id);
    }
    return false;
  }

  private firstHiddenIndex<T extends { id: Id }>(list: T[]): number {
    return list.findIndex((x) => !this.isVisible(x.id));
  }

  isResourceKnown(id: Id): boolean {
    return this.state.discovered['res:' + id] !== undefined;
  }

  // ------------------------------------------------------------ Ableitungen

  /** Alle aktiven Effekte (Knoten, Wahlen, Doktrinen) durchlaufen. */
  private forEachEffect(fn: (e: Effect, tier: number, level: number, src: Id) => void) {
    for (const def of this.content.nodes) {
      const st = this.state.nodes[def.id];
      if (!st || st.level <= 0) continue;
      if (def.ability && !this.isAbilityActive(def.id)) continue;
      for (const e of def.effects) fn(e, st.tier, st.level, def.id);
    }
    for (const ch of this.content.choices) {
      const opt = this.chosen(ch.id);
      const o = ch.options.find((x) => x.id === opt);
      if (o) for (const e of o.effects) fn(e, 1, 1, 'choice:' + ch.id);
    }
    for (const id of Object.keys(this.state.research.done)) {
      const r = this.researchById.get(id);
      if (r) for (const e of r.effects) fn(e, 1, 1, 'research:' + id);
    }
    for (const [age, docId] of Object.entries(this.state.doctrines)) {
      const ageDef = this.content.ages.find((a) => a.n === Number(age));
      const doc = ageDef?.doctrines.find((d) => d.id === docId);
      if (doc) for (const e of doc.effects) fn(e, 1, 1, 'doctrine:' + doc.id);
    }
  }

  recompute() {
    this.visCache.clear();
    const b = this.balance;
    const stats: Record<string, number> = {};
    const storage: Record<Id, Decimal> = {};
    let levels = 0;
    for (const def of this.content.nodes) {
      const st = this.state.nodes[def.id];
      if (st) levels += totalLevelsOf(st.tier, st.level, def.maxLevel ?? b.maxLevel);
    }
    this.totalLevels = levels;
    // Querverbindungen zuerst: „node%:<id>“ verstärkt alle Effekte genau eines Knotens (z. B. Förster → Jäger).
    const push: Record<string, number> = {};
    this.forEachEffect((e, tier, level) => {
      if (e.type === 'stat' && e.key.startsWith('node%:') && (!e.when || this.check(e.when)))
        push[e.key] = (push[e.key] ?? 0) + effectValue(e, tier, level, b).toNumber();
    });
    this.push = push;
    // Erst Stat-Effekte (ohne when), dann bedingte – damit Bedingungen auf Stats verweisen könnten.
    this.forEachEffect((e, tier, level, src) => {
      const pm = e.type === 'stat' && e.key.startsWith('node%:') ? 1 : this.pushMult(src);
      if (e.type === 'stat' && (!e.when || this.check(e.when))) {
        const v = effectValue(e, tier, level, b).toNumber() * pm;
        // „x:“-Kennzahlen wirken multiplikativ (z. B. Lieferung 100 % × 1,1 × 1,2 …)
        if (e.key.startsWith('x:')) stats[e.key] = (stats[e.key] ?? 1) * (1 + v);
        else stats[e.key] = (stats[e.key] ?? 0) + v;
      } else if (e.type === 'storage') {
        storage[e.group] = (storage[e.group] ?? ZERO).add(effectValue(e, tier, level, b).mul(pm));
      }
    });
    this.stats = stats;
    const caps: Record<Id, Decimal | null> = {};
    for (const r of this.content.resources) {
      if (r.baseCap === undefined) {
        caps[r.id] = null;
        continue;
      }
      let c = D(r.baseCap);
      if (r.storage) {
        c = c.add(storage[r.storage] ?? ZERO);
        c = c.mul(1 + (stats['storage%:' + r.storage] ?? 0) + (stats['storage%:*'] ?? 0));
      }
      caps[r.id] = c.floor();
    }
    // Sammel-Vorrat: Grenze = Summe der Grenzen seiner Sorten × Nährwert
    for (const [pool, sorts] of this.poolSorts) {
      let sum: Decimal | null = ZERO;
      for (const r of sorts) {
        const c = caps[r.id];
        sum = c && sum ? sum.add(c.mul(r.nutrition ?? 1)) : null;
      }
      caps[pool] = sum;
    }
    this.caps = caps;
    // Maschinenleistung
    for (const def of this.content.nodes) {
      const st = this.state.nodes[def.id];
      const prod = def.effects.find((e) => e.type === 'produce' || e.type === 'convert');
      if (!prod) continue;
      // Gilden: Grundrate × Beruf × Bewohner (leere Arbeitsplätze leisten nur einen kleinen Teil); gilt auch für Nebenprodukte
      const work = def.job && st ? workInfo(this, def.id).factor : 1;
      const pm = this.pushMult(def.id);
      let max = st ? effectValue(prod, st.tier, st.level, b).div(60) : ZERO;
      max = max.mul(this.prodMult(prod)).mul(work).mul(pm);
      const prev = this.machines[def.id];
      this.machines[def.id] = {
        max,
        actual: prev?.actual ?? 0,
        limit: prev?.limit ?? 'idle',
        limitRes: prev?.limitRes,
        progress: prev?.progress ?? 0,
        worn: prev?.worn,
      };
    }
    this.dirty = false;
  }

  /** Querverbindungen (Push) je Ziel-Knoten: Summe der „node%:<id>“-Kennzahlen. */
  push: Record<string, number> = {};

  /** Faktor aus Querverbindungen für einen Knoten (1 = keine). */
  pushMult(id: Id): number {
    return 1 + (this.push['node%:' + id] ?? 0);
  }

  /** Wer verstärkt diesen Knoten (für die Vorschau „+15 % durch Förster L5“)? */
  pushesOn(id: Id): Array<{ src: Id; value: number }> {
    const out: Array<{ src: Id; value: number }> = [];
    const key = 'node%:' + id;
    for (const def of this.content.nodes) {
      const st = this.state.nodes[def.id];
      for (const e of def.effects) {
        if (e.type !== 'stat' || e.key !== key) continue;
        const v = st && st.level > 0 ? effectValue(e, st.tier, st.level, this.balance).toNumber() : 0;
        out.push({ src: def.id, value: v });
      }
    }
    return out;
  }

  /** Produktionsmultiplikator für einen Effekt aus Kennzahlen. */
  prodMult(e: Effect): number {
    const all = this.stats['prod%:*'] ?? 0;
    // Nahrungssorten: auch Boni auf den Sammel-Vorrat („prod%:food“) wirken
    const own1 = (r: Id) => (this.stats['prod%:' + r] ?? 0) + (this.resById.get(r)?.pool ? this.stats['prod%:' + this.resById.get(r)!.pool] ?? 0 : 0);
    if (e.type === 'produce') return (1 + all) * (1 + own1(e.res)) * (this.resById.get(e.res)?.raw ? this.delivery() : 1);
    if (e.type === 'convert') {
      const outs = Object.keys(e.output);
      const own = outs.reduce((s, r) => Math.max(s, own1(r)), 0);
      const raw = outs.some((r) => this.resById.get(r)?.raw);
      return (1 + all) * (1 + own) * (raw ? this.delivery() : 1);
    }
    return 1;
  }

  /** Lieferung aus den Abbauzonen in die Stadt: startet bei 100 %, Logistik steigert sie multiplikativ. */
  delivery(): number {
    return this.stats['x:delivery'] ?? 1;
  }

  // ------------------------------------------------------------ Aufklärung

  /** Ist dieses Gegner-Wissen (Kennung aus `combat.intel`) durch einen Aufklärungs-Knoten freigeschaltet? */
  hasIntel(info: Id): boolean {
    for (const n of this.content.nodes) {
      const st = this.state.nodes[n.id];
      if (!st || st.level <= 0) continue;
      for (const e of n.effects) if (e.type === 'intel' && e.info === info && intelActive(e, st.tier, st.level)) return true;
    }
    return false;
  }

  /** Welcher Knoten (ab welchem Level) dieses Wissen freischaltet – für den „???“-Hinweis. */
  intelSource(info: Id): { node: Id; level: number } | null {
    for (const n of this.content.nodes)
      for (const e of n.effects) if (e.type === 'intel' && e.info === info) return { node: n.id, level: e.level ?? 1 };
    return null;
  }

  costFactor(): number {
    return Math.max(0.05, 1 + (this.stats['cost%:*'] ?? 0));
  }

  /** Kostenfaktor nach Position in der Kette: costPerChainStep ^ Kettenschritte. */
  chainCostFactor(id: Id): number {
    return Math.pow(this.balance.costPerChainStep, this.chainStep.get(id) ?? 0);
  }

  // ------------------------------------------------------------ Tick

  tick(dt: number) {
    if (dt <= 0) return;
    if (this.dirty) this.recompute();
    const before = this.state.time;
    this.state.time += dt;
    for (const a of Object.values(this.state.abilities)) if (a.until > before && a.until <= this.state.time) this.dirty = true;
    if (this.dirty) this.recompute();
    this.flowIn = {};
    this.flowOut = {};
    for (const def of this.content.nodes) {
      const m = this.machines[def.id];
      if (!m) continue;
      const st = this.state.nodes[def.id];
      if (!st || st.level <= 0) {
        m.limit = 'idle';
        continue;
      }
      const recipe = this.activeRecipe(def);
      const multi = this.recipesOf(def).length > 1;
      m.recipe = multi ? recipe : undefined;
      if (multi && recipe < 0) {
        m.limit = this.load(def.id) <= 0 ? 'paused' : 'stocked';
        m.limitRes = undefined;
        m.worn = undefined;
        this.smooth(m, 0, dt);
        continue;
      }
      const list = this.recipesByNode.get(def.id) ?? [];
      const r = multi ? list.find((x) => x.effect === recipe) : list[0];
      if (r) this.runRecipe(def, st, r, m, dt);
    }
    // Sammel-Vorrat: Fluss = Summe der Sorten × Nährwert (für Raten und die Leiste)
    for (const [pool, sorts] of this.poolSorts) {
      let inn = ZERO;
      let out = ZERO;
      for (const r of sorts) {
        inn = inn.add((this.flowIn[r.id] ?? ZERO).mul(r.nutrition ?? 1));
        out = out.add((this.flowOut[r.id] ?? ZERO).mul(r.nutrition ?? 1));
      }
      if (inn.gt(0)) this.flowIn[pool] = inn;
      if (out.gt(0)) this.flowOut[pool] = out;
    }
    // Geglättete Nettoraten
    const alpha = 1 - Math.exp(-dt / this.balance.rateSmoothingSec);
    const touched = new Set([...Object.keys(this.flowIn), ...Object.keys(this.flowOut), ...Object.keys(this.net)]);
    const fin = (v: number) => (Number.isFinite(v) ? v : 0);
    for (const r of touched) {
      const inn = fin((this.flowIn[r] ?? ZERO).toNumber() / dt);
      const out = fin((this.flowOut[r] ?? ZERO).toNumber() / dt);
      this.net[r] = (this.net[r] ?? 0) + (inn - out - (this.net[r] ?? 0)) * alpha;
      this.made[r] = (this.made[r] ?? 0) + (inn - (this.made[r] ?? 0)) * alpha;
      this.used[r] = (this.used[r] ?? 0) + (out - (this.used[r] ?? 0)) * alpha;
    }
    if (tickResidents(this, dt)) {
      if (this.state.residents.auto) autoAssign(this);
      this.dirty = true;
    }
    if (tickArmy(this, dt)) this.dirty = true;
    // Lernen durch Tun: die Produktion übernimmt die neue Fähigkeit in festen Abständen
    if (this.state.time - this.learnRefreshedAt >= this.balance.residents.learnRefreshSec) {
      this.learnRefreshedAt = this.state.time;
      this.dirty = true;
    }
    this.tickResearch(dt);
    this.tickWaves(dt);
    this.checkDiscoveries(false);
  }

  // ------------------------------------------------------------ Wellen

  private tickWaves(dt: number) {
    const w = this.state.waves;
    const cfg = this.content.combat.waves;
    const t = this.state.time;
    if (!this.state.flags.waveSeen && this.check(cfg.firstWave.cond)) {
      this.state.flags.waveSeen = '1';
      this.events.push({ type: 'waveAnnounced', wave: w.next });
      this.log(cfg.firstWave.text, 'warn');
      this.markDirty();
    }
    if (w.battle) {
      let left = dt;
      while (left > 1e-9 && w.battle) {
        const step = Math.min(0.1, left);
        left -= step;
        const r = stepBattle(this, w.battle, step);
        if (r) this.endBattle(r === 'win');
      }
      return;
    }
    // Wellen starten nie von selbst – nur die selbst eingeschaltete Automatik (Wachglocke) startet sie.
    if (w.auto && this.canAutoWave() && t >= w.restUntil) {
      this.startWave();
    }
  }

  setAutoWaves(on: boolean) {
    this.state.waves.auto = on && this.canAutoWave();
  }

  canAutoWave(): boolean {
    return (this.stats['waves.auto'] ?? 0) > 0;
  }

  startWave(): boolean {
    const w = this.state.waves;
    if (w.battle || !this.state.flags.waveSeen) return false;
    w.battle = startBattle(this, w.next);
    this.events.push({ type: 'waveStart', wave: w.next });
    return true;
  }

  private endBattle(won: boolean) {
    const w = this.state.waves;
    const b = w.battle!;
    const result = finishBattle(this, b, won);
    w.battle = null;
    w.last = result;
    w.restUntil = this.state.time + this.content.combat.waves.restSec;
    // Gilden: Wellen-Schaden verwundet Bewohner (sie sterben nicht, fallen aber eine Zeit aus)
    const rb = this.balance.residents;
    const healthy = this.state.residents.list.filter((r) => !(r.woundedUntil! > this.state.time)).length;
    const wounded = !won ? Math.max(1, Math.round(healthy * rb.woundShareLose)) : b.wallHp / b.wallMax < rb.woundWallBelow ? 1 : 0;
    if (wounded > 0) woundResidents(this, wounded);
    // Militär (Phase 5): Soldaten können fallen, die Miliz wird verwundet und lernt
    const lossFrac = b.armyMax ? 1 - (b.armyHp ?? 0) / b.armyMax : 0;
    if (b.armyMax) applyLosses(this, lossFrac, true);
    if (won) {
      w.best = Math.max(w.best, b.wave);
      w.next = b.wave + 1;
      this.log(`Welle ${b.wave} abgewehrt${result.boss ? ' – Boss besiegt!' : ''}. +${Math.round(result.fame)} Ruhm.`, 'level');
    } else {
      w.auto = false;
      this.log(`Welle ${b.wave} hat die Mauer durchbrochen. Ein Teil der Vorräte ist verloren.`, 'warn');
    }
    this.events.push({ type: 'waveEnd', result });
    this.markDirty();
  }

  waveEstimate(wave = this.state.waves.next) {
    return estimateWave(this, wave);
  }

  private predictCache: { key: string; value: WavePrediction } | null = null;

  /** Probelauf der Welle auf einer Kopie des Spiels (ohne Fähigkeiten). Wird zwischengespeichert. */
  predictWave(wave = this.state.waves.next): WavePrediction {
    const army = Object.values(this.state.army.units).reduce((n, t) => n + t.plain * 1 + t.geared * 1000, 0);
    const militia = this.state.residents.list.filter((r) => r.at === this.content.combat.militia?.node && !(r.woundedUntil! > this.state.time)).length;
    // Runde 3, Phase 2: höchstens 30 s alt – Munition, Ausrüstung und Verwundete ändern sich auch ohne neue Level
    const key = `${wave}|${this.totalLevels}|${this.state.age}|${Object.keys(this.state.flags).length}|${army}|${militia}|${Math.floor(this.state.time / 30)}`;
    if (this.predictCache?.key === key) return this.predictCache.value;
    const copy = { ...this.state, waves: { ...this.state.waves, battle: null }, abilities: {} };
    const clone = new Game(this.content, deserialize(serialize(copy), this.content));
    const b = startBattle(clone, wave);
    let r: 'win' | 'lose' | null = null;
    while (!r) r = stepBattle(clone, b, 0.2);
    const value: WavePrediction = { won: r === 'win', wallLeft: b.wallHp / b.wallMax, killed: b.killed, total: b.total, t: b.t };
    this.predictCache = { key, value };
    return value;
  }

  private subRes(id: Id, v: Decimal) {
    if (this.isPool(id)) {
      this.spend(id, v);
      return;
    }
    const next = this.res(id).sub(v);
    this.state.res[id] = next.lt(0) ? ZERO : next;
    this.flowOut[id] = (this.flowOut[id] ?? ZERO).add(v);
  }

  private space(id: Id): Decimal | null {
    const c = this.cap(id);
    if (!c) return null;
    const s = c.sub(this.res(id));
    return s.lt(0) ? ZERO : s;
  }

  private smooth(m: MachineInfo, perSec: number, dt: number) {
    const alpha = 1 - Math.exp(-dt / this.balance.rateSmoothingSec);
    m.actual += (perSec - m.actual) * alpha;
  }

  /**
   * Welches Werkzeug ein Glied gerade nutzt (Phase 4c): das gewählte (`NodeState.tool`), sonst das beste vorhandene
   * (Liste von hinten), sonst das Grundwerkzeug. Undefined, wenn kein Verschleiß aktiv ist.
   */
  activeTool(id: Id): WearOption | undefined {
    const def = this.nodeById.get(id);
    const st = this.state.nodes[id];
    if (!def || !st) return undefined;
    const e = this.mainEffect(def);
    if (!e || !wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) return undefined;
    const opts = wearOptions(e.wear);
    const chosen = st.tool ? opts.find((o) => o.res === st.tool) : undefined;
    if (chosen) return chosen;
    // Automatik: erst ab einem ganzen Stück – ein Rest (0,3 Sägen) reicht nicht und machte das Glied stumpf
    for (let i = opts.length - 1; i >= 0; i--) if (this.res(opts[i].res).gte(1)) return opts[i];
    for (let i = opts.length - 1; i >= 0; i--) if (this.res(opts[i].res).gt(0)) return opts[i];
    return opts[0];
  }

  /** Werkzeug für ein Glied wählen (undefined = Automatik). */
  setTool(id: Id, tool: Id | undefined) {
    const st = this.state.nodes[id];
    if (!st) return;
    if (tool) st.tool = tool;
    else delete st.tool;
  }

  /** Rezept für ein Glied mit mehreren Umwandlungen wählen (Index in `effects`, undefined = Automatik). */
  setRecipe(id: Id, recipe: number | undefined) {
    const st = this.state.nodes[id];
    if (!st) return;
    if (recipe === undefined) delete st.recipe;
    else st.recipe = recipe;
  }

  /** Haupt-Effekt eines Knotens: erste Herstellung bzw. Umwandlung (bei mehreren Rezepten das erste). */
  mainEffect(def: NodeDef): Effect | undefined {
    return def.effects.find((e) => e.type === 'produce' || e.type === 'convert');
  }

  /** Indizes der Umwandlungen eines Knotens (mehr als eine = Rezeptwahl). */
  recipesOf(def: NodeDef): number[] {
    const out: number[] = [];
    def.effects.forEach((e, i) => e.type === 'convert' && out.push(i));
    return out;
  }

  private stockNeedAt = -Infinity;
  private stockNeedCache: Record<Id, number> = {};

  /**
   * Bedarf eines Erzeugnisses der Rezeptwahl-Automatik: max(recipeStock, größte nächste Kosten sichtbarer Knoten) +
   * Verschleiß aller Glieder, die es gerade nutzen, für `recipeWearMin` Minuten. Alle 10 s neu berechnet.
   */
  stockNeed(res: Id): number {
    if (this.state.time - this.stockNeedAt >= 10 || this.state.time < this.stockNeedAt) {
      this.stockNeedAt = this.state.time;
      const outs = new Set<Id>();
      for (const def of this.content.nodes)
        if (this.recipesOf(def).length > 1) for (const e of def.effects) if (e.type === 'convert') Object.keys(e.output).forEach((r) => outs.add(r));
      const need: Record<Id, number> = {};
      for (const r of outs) need[r] = this.balance.recipeStock;
      for (const def of this.content.nodes) {
        if (!this.isVisible(def.id) || this.isLegacy(def.id)) continue;
        const info = this.buyInfo(def.id);
        if (info.block?.kind === 'max' || info.block?.kind === 'age') continue;
        for (const [r, v] of Object.entries(info.cost)) if (outs.has(r)) need[r] = Math.max(need[r], v.toNumber());
        const tool = this.activeTool(def.id);
        const m = this.machines[def.id];
        const e = this.mainEffect(def);
        if (tool && m && e && outs.has(tool.res)) {
          const perMin = m.max.toNumber() * 60 * (mainOutput(e)?.amount ?? 1) / (tool.per * this.balance.wearPerMult);
          need[tool.res] += perMin * this.balance.recipeWearMin;
        }
      }
      this.stockNeedCache = need;
    }
    return this.stockNeedCache[res] ?? this.balance.recipeStock;
  }

  /**
   * Laufendes Rezept: das gewählte, sonst (Automatik) das Erzeugnis, das am weitesten unter seinem Bedarf liegt und dessen
   * Zutaten da sind. Liegt alles über dem Bedarf, -1 (das Glied wartet: „Vorrat reicht“).
   */
  activeRecipe(def: NodeDef): number {
    const list = this.recipesOf(def);
    if (list.length <= 1) return list[0] ?? -1;
    const st = this.state.nodes[def.id];
    if (st?.recipe !== undefined && list.includes(st.recipe)) return st.recipe;
    let best = -1;
    let bestScore = Infinity;
    for (const i of list) {
      const e = def.effects[i] as Extract<Effect, { type: 'convert' }>;
      const out = mainOutput(e)!;
      const fill = this.res(out.res).toNumber() / Math.max(1, this.stockNeed(out.res));
      const cap = this.cap(out.res);
      if (fill >= 1 || (cap && this.res(out.res).gte(cap))) continue;
      const inputs = Object.entries(convertInput(e, st?.tier ?? 1));
      const ready = inputs.every(([r, a]) => this.res(r).sub(this.resById.get(r)?.reserve ?? 0).gte(a));
      // Runde 3, Phase 2: Gleiches Erzeugnis aus verschiedenen Zutaten (Seil aus Fasern oder aus Schilf + Faser):
      // das Rezept, das seine Zutaten am wenigsten belastet (Menge je Gang im Verhältnis zum Vorrat) – so schont die
      // Automatik den Engpass
      const strain = Math.max(0, ...inputs.map(([r, a]) => a / (this.res(r).toNumber() + 1)));
      // Läuft eine Zutat über (Lager voll), wird sie lieber verarbeitet, als dass sie verfällt
      const spills = inputs.some(([r]) => {
        const c = this.cap(r);
        return !!c && c.gt(0) && this.res(r).gte(c.mul(0.95));
      });
      const score = (ready ? 0 : 10) + fill + Math.min(1, strain) * 0.01 - (spills ? 0.5 : 0);
      if (score < bestScore) {
        bestScore = score;
        best = i;
      }
    }
    return best;
  }

  /**
   * Verschleiß: Faktor auf die Leistung – mit Werkzeug 1 + Bonus, ohne `wearMissing` (50 %). `amount` = geplanter
   * Hauptertrag (produce: Stück, convert: Arbeitsgänge). Reicht der Vorrat nicht für die volle Menge, läuft das Glied mit 50 %.
   */
  private wearFactor(def: NodeDef, e: Effect, st: NodeState, amount: Decimal): number {
    if (!wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) return 1;
    const tool = this.activeTool(def.id)!;
    const out = mainOutput(e)!;
    const need = amount.mul(out.amount).div(tool.per * this.balance.wearPerMult);
    const have = this.res(tool.res);
    return have.gte(need) && have.gt(0) ? 1 + (tool.bonus ?? 0) : this.balance.wearMissing;
  }

  /** Betriebsstoff für den tatsächlichen Ertrag abziehen (so viel da ist) und den Zustand merken. */
  private consumeWear(def: NodeDef, e: Effect, st: NodeState, amount: Decimal, m: MachineInfo) {
    if (!wearActive(e, st.tier, st.level) || (e.type !== 'produce' && e.type !== 'convert') || !e.wear) {
      m.worn = undefined;
      m.tool = undefined;
      return;
    }
    const tool = this.activeTool(def.id)!;
    const out = mainOutput(e)!;
    const need = amount.mul(out.amount).div(tool.per * this.balance.wearPerMult);
    const have = this.res(tool.res);
    m.worn = have.lt(need) || have.lte(0);
    m.tool = tool.res;
    const take = dmin(need, have);
    if (take.gt(0)) {
      this.subRes(tool.res, take);
      this.addStat('worn:' + tool.res, take);
      const grp = this.resById.get(tool.res)?.group;
      if (grp) this.addStat('worn:' + grp, take);
    }
  }

  // ------------------------------------------------------------ Lebensraum (Runde 3, Phase 2)

  /** Füllstand des Lebensraums eines Knotens (0..1), z. B. Bäume / Waldgrenze; 1 ohne Lebensraum. */
  habitatFill(def: NodeDef): number {
    if (!def.habitat) return 1;
    const c = this.cap(def.habitat);
    if (!c || c.lte(0)) return 1;
    return Math.max(0, Math.min(1, this.res(def.habitat).div(c).toNumber()));
  }

  /** Bremse durch den Lebensraum: 1 − Bremse(Epoche) × (1 − Füllstand). In der Urzeit höchstens −25 %, ab Epoche 2 voll. */
  habitatFactor(def: NodeDef): number {
    if (!def.habitat) return 1;
    const t = this.balance.habitatBrake;
    const brake = t[Math.min(this.state.age, t.length) - 1] ?? 0;
    return 1 - brake * (1 - this.habitatFill(def));
  }

  // ------------------------------------------------------------ Rezepte und Puffer (Runde 3, Phase 1)

  /**
   * Puffergröße eines Guts je Gebäude: `bufferShare` (15 %) der Lagergrenze; Güter ohne Grenze den Bedarf für
   * `bufferUncappedSec` Sekunden (`perSec` = Bedarf pro Sekunde).
   */
  bufferCap(res: Id, perSec = 0): number {
    const c = this.cap(res);
    if (c) return c.toNumber() * this.balance.bufferShare;
    return perSec * this.balance.bufferUncappedSec;
  }

  /** Füllstand der Puffer eines Gebäudes (Eingang je Input, Ausgang je Output und Nebenprodukt) – für die Anzeige. */
  buffers(id: Id): { in: BufferSlot[]; out: BufferSlot[] } {
    const st = this.state.nodes[id];
    const list = this.recipesByNode.get(id);
    if (!st || !list?.length) return { in: [], out: [] };
    const def = this.nodeById.get(id)!;
    const multi = this.recipesOf(def).length > 1;
    const active = multi ? this.activeRecipe(def) : -1;
    const shown = multi ? list.filter((r) => r.effect === active || Object.keys(recipeInput(r, st.tier)).some((x) => (st.buf?.in?.[x] ?? 0) > 0)) : list;
    const perSec = this.machines[id]?.max.toNumber() ?? 0;
    const ins = new Map<Id, number>();
    const outs = new Set<Id>();
    for (const r of shown.length ? shown : list.slice(0, 1)) {
      for (const [res, amt] of Object.entries(recipeInput(r, st.tier))) ins.set(res, Math.max(ins.get(res) ?? 0, amt));
      for (const res of [...Object.keys(r.output), ...Object.keys(r.byproducts)]) outs.add(this.route(res, 1)[0]);
    }
    return {
      in: [...ins].map(([res, amt]) => ({ res, amount: st.buf?.in?.[res] ?? 0, cap: this.bufferCap(res, perSec * amt) })),
      out: [...outs].filter((res) => this.cap(res)).map((res) => ({ res, amount: st.buf?.out?.[res] ?? 0, cap: this.bufferCap(res) })),
    };
  }

  /** Menge eines Guts, die gerade in Puffern aller Gebäude liegt (Eingang und Ausgang); zählt nicht zum Lager. */
  buffered(res: Id): number {
    let sum = 0;
    for (const st of Object.values(this.state.nodes)) sum += (st.buf?.in?.[res] ?? 0) + (st.buf?.out?.[res] ?? 0);
    return sum;
  }

  private bufOf(st: NodeState): { inn: Record<Id, number>; out: Record<Id, number> } {
    st.buf ??= {};
    return { inn: (st.buf.in ??= {}), out: (st.buf.out ??= {}) };
  }

  /** Ausgangspuffer ins Lager leeren, so weit Platz ist. */
  private flushOut(out: Record<Id, number>) {
    for (const [r, v] of Object.entries(out)) {
      const sp = this.space(r);
      const move = sp ? Math.min(v, sp.toNumber()) : v;
      if (move > 0) this.state.res[r] = this.res(r).add(move);
      const left = v - Math.max(0, move);
      if (left > 1e-9) out[r] = left;
      else delete out[r];
    }
  }

  /**
   * Ware ablegen: zuerst ins Lager, was nicht passt in den Ausgangspuffer (bis zu seiner Größe). Ein Rest (nur bei
   * Nebenprodukten möglich) verfällt. Zählt nur, was bleibt.
   */
  private deliver(res0: Id, v0: number, out: Record<Id, number>): { kept: number; buffered: number } {
    const [res, v] = this.route(res0, v0);
    if (!(v > 0)) return { kept: 0, buffered: 0 };
    const sp = this.space(res);
    const toStore = sp ? Math.min(v, sp.toNumber()) : v;
    if (toStore > 0) this.state.res[res] = this.res(res).add(toStore);
    let buffered = 0;
    if (v - toStore > 1e-12) {
      buffered = Math.min(v - toStore, Math.max(0, this.bufferCap(res) - (out[res] ?? 0)));
      if (buffered > 0) out[res] = (out[res] ?? 0) + buffered;
    }
    const kept = toStore + buffered;
    if (kept > 0) {
      const d = D(kept);
      this.flowIn[res] = (this.flowIn[res] ?? ZERO).add(d);
      this.addStat('made:' + res, d);
      const def = this.resById.get(res);
      if (def?.group) this.addStat('made:' + def.group, d);
      // Nahrung als Mischform: jede Sorte zählt mit ihrem Nährwert auch zum Sammel-Vorrat („made:food“)
      if (def?.pool) this.addStat('made:' + def.pool, d.mul(def.nutrition ?? 1));
    }
    return { kept, buffered };
  }

  /**
   * Ein Rezept einen Schritt laufen lassen (Runde 3, Phase 1):
   * 1. Ausgangspuffer ins Lager leeren.
   * 2. Eingangspuffer aus dem Lager füllen (laufender Bedarf + langsames Auffüllen bis zur Puffergröße, nur über der Reserve).
   * 3. Arbeitsgänge = Leistung × Zeit × Auslastung × Verschleiß, begrenzt durch den knappsten Input im Puffer (ohne
   *    vollständige Inputs steht das Gebäude) und durch Platz in Lager + Ausgangspuffer des Hauptertrags.
   * 4. Inputs aus dem Puffer nehmen, Hauptertrag und Nebenprodukte abliefern (Nebenprodukte bis Phase 6 nur Zusatz).
   */
  private runRecipe(def: NodeDef, st: NodeState, r: RecipeDef, m: MachineInfo, dt: number) {
    const e = def.effects[r.effect];
    const { inn, out } = this.bufOf(st);
    this.flushOut(out);
    m.buffering = undefined;
    const load = st.load ?? 1;
    if (load <= 0) {
      m.limit = 'paused';
      m.limitRes = undefined;
      this.smooth(m, 0, dt);
      return;
    }
    const perSec = m.max.toNumber() * load * this.habitatFactor(def);
    let want = perSec * dt;
    want *= this.wearFactor(def, e, st, D(want));
    let limit: Limit = 'ok';
    let limitRes: Id | undefined;
    const input = recipeInput(r, st.tier);
    const fill = 1 - Math.exp(-dt / this.balance.bufferFillSec);
    for (const [res, amt] of Object.entries(input)) {
      const have = inn[res] ?? 0;
      const cap = this.bufferCap(res, perSec * amt);
      const avail = this.res(res).sub(this.resById.get(res)?.reserve ?? 0).toNumber();
      const pull = Math.min(Math.max(0, avail), Math.max(0, want * amt - have) + Math.max(0, cap - have) * fill);
      if (pull > 0) {
        this.subRes(res, D(pull));
        inn[res] = have + pull;
      }
    }
    for (const [res, amt] of Object.entries(input)) {
      const possible = (inn[res] ?? 0) / amt;
      if (possible < want * 0.999) {
        want = possible;
        limit = 'input';
        limitRes = res;
      }
    }
    for (const [res0, amt0] of Object.entries(r.output)) {
      const [res, amt] = this.route(res0, amt0);
      const sp = this.space(res);
      if (!sp) continue;
      const possible = (sp.toNumber() + Math.max(0, this.bufferCap(res) - (out[res] ?? 0))) / amt;
      if (possible < want * 0.999) {
        want = possible;
        limit = 'output';
        limitRes = res;
        this.warnFull(res);
      }
    }
    if (!(want > 0)) want = 0;
    if (want > 0) {
      for (const [res, amt] of Object.entries(input)) {
        const left = (inn[res] ?? 0) - want * amt;
        if (left > 1e-12) inn[res] = left;
        else delete inn[res];
      }
      for (const [res, amt] of Object.entries(r.output)) {
        const d = this.deliver(res, want * amt, out);
        if (d.buffered > 0) {
          m.buffering = this.route(res, 1)[0];
          this.warnFull(m.buffering);
        }
      }
      for (const [res, bp] of Object.entries(r.byproducts)) this.deliver(res, want * bp.amount, out);
    }
    const done = D(want);
    this.consumeWear(def, e, st, done, m);
    m.limit = limit;
    m.limitRes = limitRes;
    this.smooth(m, want / dt, dt);
    this.advanceProgress(m, done, def);
  }

  private advanceProgress(m: MachineInfo, amount: Decimal, _def: NodeDef) {
    const a = amount.toNumber();
    if (!Number.isFinite(a) || a > 1) {
      m.progress = 1;
      return;
    }
    m.progress = (m.progress + a) % 1;
  }

  private warnFull(res: Id) {
    if (this.fullWarned.has(res) || this.resById.get(res)?.quietFull) return;
    this.fullWarned.add(res);
    if (!this.state.flags['full:' + res]) {
      this.state.flags['full:' + res] = '1';
      this.events.push({ type: 'full', res });
      const r = this.resById.get(res);
      const grp = this.content.storageGroups.find((x) => x.id === r?.storage);
      if (r) this.log(`${grp?.name ?? 'Lager'} voll: ${r.name}. Weiterverarbeiten oder mehr Platz schaffen.`, 'warn');
    }
  }

  // ------------------------------------------------------------ Entdecken

  checkDiscoveries(silent: boolean) {
    this.visCache.clear();
    const disc = this.state.discovered;
    const t = this.state.time;
    const found = (id: Id, kind: 'realm' | 'category' | 'node', name: string, text?: string) => {
      disc[id] = t;
      if (!silent) {
        this.events.push({ type: 'discover', id, kind, name });
        this.log(text ?? `Neu entdeckt: ${name}`, 'discover');
      }
    };
    for (const r of this.content.realms)
      if (disc[r.id] === undefined && this.isVisible(r.id)) found(r.id, 'realm', r.name, r.discoverText ?? `Neues Reich: ${r.name}`);
    for (const c of this.content.categories)
      if (disc[c.id] === undefined && this.isVisible(c.id)) found(c.id, 'category', c.name, c.discoverText);
    for (const n of this.content.nodes)
      if (disc[n.id] === undefined && this.isVisible(n.id)) found(n.id, 'node', n.name, n.discoverText);
    for (const c of this.content.choices)
      if (disc[c.id] === undefined && this.isVisible(c.id)) found(c.id, 'node', c.name, c.discoverText);
    for (const r of this.content.research) {
      if (disc[r.id] === undefined && this.isVisible(r.id)) {
        disc[r.id] = t;
        if (!silent) this.events.push({ type: 'discover', id: r.id, kind: 'research', name: r.name });
      }
      const rs = this.state.research;
      if (r.eureka && rs.eureka[r.id] === undefined && rs.done[r.id] === undefined && this.check(this.eurekaCond(r.eureka.cond))) {
        rs.eureka[r.id] = t;
        if (!silent) {
          this.events.push({ type: 'eureka', id: r.id, name: r.name, text: r.eureka.text });
          this.log(`Heureka! ${r.eureka.text} – „${r.name}“ braucht nur noch die halbe Zeit.`, 'discover');
        }
      }
    }
    for (const r of this.content.resources) {
      const key = 'res:' + r.id;
      if (disc[key] === undefined && this.res(r.id).gt(0)) {
        disc[key] = t;
        if (!silent) this.events.push({ type: 'discover', id: r.id, kind: 'resource', name: r.name });
      }
    }
  }

  // ------------------------------------------------------------ Kaufen

  buyInfo(id: Id): BuyInfo {
    const def = this.nodeById.get(id)!;
    const b = this.balance;
    const st = this.node(id);
    const maxLevel = def.maxLevel ?? b.maxLevel;
    let nextTier = st.tier;
    let nextLevel = st.level + 1;
    let action: BuyInfo['action'] = st.level === 0 ? 'hire' : 'level';
    if (st.level >= maxLevel) {
      nextTier = st.tier + 1;
      nextLevel = 1;
      action = 'tier';
      if (def.maxTier !== undefined && nextTier > def.maxTier)
        return { ok: false, action: 'none', nextTier: st.tier, nextLevel: st.level, cost: {}, block: { kind: 'max' } };
    }
    const ring = def.ring ?? this.catById.get(def.category)?.ring ?? 1;
    const cost = levelCost(def, nextTier, nextLevel, b, this.costFactor() * this.chainCostFactor(id), ring);
    if (!this.isVisible(id)) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'hidden' } };
    const needAge = tierAgeRequirement(nextTier, b, ring);
    if (this.state.age < needAge) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'age', age: needAge } };
    const gates = this.gateItems(id, nextTier, nextLevel);
    if (gates.some((x) => !x.ok)) return { ok: false, action, nextTier, nextLevel, cost, block: { kind: 'gate', items: gates }, gates };
    const overCap = Object.keys(cost).filter((r) => {
      const c = this.cap(r);
      return c !== null && cost[r].gt(c);
    });
    const missing = Object.keys(cost).filter((r) => this.res(r).lt(cost[r]));
    if (missing.length) {
      return {
        ok: false,
        action,
        nextTier,
        nextLevel,
        cost,
        block: overCap.length ? { kind: 'cap', res: overCap } : { kind: 'res', missing },
        gates,
      };
    }
    return { ok: true, action, nextTier, nextLevel, cost, gates };
  }

  /** Hürden-Bedingung für den Kauf von Stufe/Level (Level-Hürde gilt auf jeder Stufe, Stufen-Hürde beim Wechsel). */
  gateCond(id: Id, tier: number, level: number): Cond | undefined {
    const g = this.nodeById.get(id)?.gates;
    if (!g) return undefined;
    const parts: Cond[] = [];
    if (level === 1 && tier > 1 && g.tier?.[tier]) parts.push(g.tier[tier]);
    if (g.level?.[level]) parts.push(g.level[level]);
    return parts.length === 0 ? undefined : parts.length === 1 ? parts[0] : { all: parts };
  }

  /** Einträge der Hürden für den nächsten Kauf (leer = keine Hürde). */
  gateItems(id: Id, tier: number, level: number): ReqItem[] {
    return this.reqItems(this.gateCond(id, tier, level));
  }

  buy(id: Id): boolean {
    const info = this.buyInfo(id);
    if (!info.ok) return false;
    for (const [r, v] of Object.entries(info.cost)) {
      this.spend(r, v);
      this.addStat('spent:' + r, v);
    }
    const prev = this.node(id);
    this.state.nodes[id] = { ...prev, tier: info.nextTier, level: info.nextLevel };
    this.addStat('buys', D(1));
    this.events.push({ type: 'level', id, tier: info.nextTier, level: info.nextLevel });
    const def = this.nodeById.get(id)!;
    if (info.action === 'hire') this.log(`${def.name} beginnt mit der Arbeit.`, 'level');
    else if (info.action === 'tier') this.log(`${this.nodeName(id)} erreicht eine neue Stufe.`, 'level');
    this.fullWarned.clear();
    this.recompute();
    // Gilden: neue Arbeitsplätze (neues Glied oder neue Stufe) mit freien Bewohnern besetzen
    if (def.job && info.action !== 'level' && this.state.residents.auto && autoAssign(this)) this.recompute();
    this.checkDiscoveries(false);
    return true;
  }

  /** Name inkl. Stufe, z. B. „Förster II“ oder eigener Stufenname. */
  nodeName(id: Id, tier?: number): string {
    const def = this.nodeById.get(id)!;
    const t = tier ?? this.node(id).tier;
    if (def.tierNames && def.tierNames[t - 1]) return def.tierNames[t - 1];
    return `${def.name} ${romanTier(t)}`;
  }

  /** Laufende Verarbeiter, die diesen Rohstoff verbrauchen. */
  consumersOf(res: Id): NodeDef[] {
    return this.content.nodes.filter((n) => {
      const st = this.state.nodes[n.id];
      if (!st || st.level <= 0 || (st.load ?? 1) <= 0) return false;
      return n.effects.some((e) => e.type === 'convert' && convertInput(e, st.tier)[res] !== undefined);
    });
  }

  /** Auslastung setzen (0 = Pause). Wird auf die erlaubten Stufen gerundet. */
  setLoad(id: Id, load: number) {
    const st = this.state.nodes[id];
    if (!st) return;
    const steps = this.balance.loadSteps;
    const v = steps.reduce((best, x) => (Math.abs(x - load) < Math.abs(best - load) ? x : best), steps[steps.length - 1]);
    if (v >= 1) delete st.load;
    else st.load = v;
    // Pause gibt Bewohner frei, Weiterlaufen holt welche zurück (Automatik)
    if (this.state.residents.auto && autoAssign(this)) this.recompute();
  }

  /** Pause an/aus (0 % ↔ 100 %). */
  togglePause(id: Id) {
    this.setLoad(id, this.load(id) > 0 ? 0 : 1);
  }

  // ------------------------------------------------------------ Benötigt / Wird gebraucht für

  /** Bedingung in einzelne Einträge zerlegen (für die „Benötigt“-Liste). */
  reqItems(c: Cond | undefined): ReqItem[] {
    if (c === undefined || c === true) return [];
    if ('all' in c) return c.all.flatMap((x) => this.reqItems(x));
    if ('any' in c) {
      const items = c.any.flatMap((x) => this.reqItems(x));
      return [{ kind: 'any', items, ok: items.some((i) => i.ok) }];
    }
    if ('atLeast' in c) {
      const items = c.of.flatMap((x) => this.reqItems(x));
      return [{ kind: 'any', items, ok: this.check(c), need: c.atLeast }];
    }
    const ok = this.check(c);
    const p = this.condProgress(c);
    return [{ kind: 'cond', cond: c, ok, cur: p?.cur, need: p?.need }];
  }

  /** Was fehlt, damit ein Element sichtbar wird: Vorgänger, Zeitalter-Ring, eigene Bedingung. */
  requirements(id: Id): ReqItem[] {
    const out: ReqItem[] = [];
    const node = this.nodeById.get(id);
    const cat = this.catById.get(id);
    const realm = this.realmById.get(id);
    const research = this.researchById.get(id);
    if (node) {
      const prev = this.prevStep.get(id);
      const catRing = this.catById.get(node.category)?.ring ?? 1;
      if ((node.ring ?? 0) > Math.max(1, catRing)) out.push(...this.reqItems({ age: node.ring! }));
      if (prev) out.push(...this.reqItems({ node: prev }));
      out.push(...this.reqItems(node.unlock));
    } else if (cat) {
      if (cat.ring > 1) out.push(...this.reqItems({ age: cat.ring }));
      out.push(...this.reqItems(cat.unlock));
    } else if (realm) {
      out.push(...this.reqItems(realm.unlock));
    } else if (research) {
      if (research.ring > 1) out.push(...this.reqItems({ age: research.ring }));
      for (const q of research.requires ?? []) out.push(...this.reqItems({ flag: 'research:' + q }));
    }
    return out;
  }

  private usedForCache = new Map<Id, UsedFor>();

  /** Wofür wird ein Rohstoff gebraucht? (Inhalte, unabhängig vom Spielstand.) */
  usedFor(res: Id): UsedFor {
    const hit = this.usedForCache.get(res);
    if (hit) return hit;
    const inputs: Id[] = [];
    const costs: Id[] = [];
    const wear: Id[] = [];
    for (const n of this.content.nodes) {
      if (n.effects.some((e) => e.type === 'convert' && allInputs(e)[res] !== undefined)) inputs.push(n.id);
      // Kosten aller Stufen und Level (`cost.levels`, Runde 3)
      if (costResources(n.cost).has(res)) costs.push(n.id);
      if (n.effects.some((e) => (e.type === 'produce' || e.type === 'convert') && e.wear && wearOptions(e.wear).some((o) => o.res === res))) wear.push(n.id);
    }
    const ages = this.content.ages.filter((a) => a.cost[res] !== undefined).map((a) => a.n);
    const v = { inputs, costs, ages, wear };
    this.usedForCache.set(res, v);
    return v;
  }

  /** Knoten, die einen Rohstoff herstellen (als Ertrag oder Nebenprodukt). */
  makersOf(res: Id): NodeDef[] {
    const ids = new Set(this.recipes.filter((r) => r.output[res] !== undefined || r.byproducts[res] !== undefined).map((r) => r.node));
    return this.content.nodes.filter((n) => ids.has(n.id));
  }

  // ------------------------------------------------------------ Wahlen

  /** Gewählte Option einer Wahl oder undefined. */
  chosen(id: Id): Id | undefined {
    return this.state.flags['choice:' + id];
  }

  choose(id: Id, option: Id): boolean {
    const ch = this.choiceById.get(id);
    if (!ch || this.chosen(id) || !this.isVisible(id)) return false;
    const opt = ch.options.find((o) => o.id === option);
    if (!opt) return false;
    this.state.flags['choice:' + id] = option;
    this.events.push({ type: 'choice', id, option });
    this.log(`${ch.name}: ${opt.name} gewählt.`, 'level');
    this.recompute();
    this.checkDiscoveries(false);
    return true;
  }

  // ------------------------------------------------------------ Fähigkeiten

  isAbilityActive(id: Id): boolean {
    const a = this.state.abilities[id];
    return !!a && this.state.time < a.until;
  }

  /** Sekunden bis zur Bereitschaft (0 = bereit). */
  abilityCooldown(id: Id): number {
    const a = this.state.abilities[id];
    return a ? Math.max(0, a.ready - this.state.time) : 0;
  }

  activateAbility(id: Id): boolean {
    const def = this.nodeById.get(id);
    if (!def?.ability || this.node(id).level <= 0 || this.abilityCooldown(id) > 0) return false;
    const cd = def.ability.cooldown * Math.max(0.2, 1 + (this.stats['ability.cd%'] ?? 0));
    this.state.abilities[id] = { until: this.state.time + def.ability.duration, ready: this.state.time + cd };
    this.events.push({ type: 'ability', id });
    this.recompute();
    return true;
  }

  // ------------------------------------------------------------ Prestige

  /** Gehört der Knoten / die Kategorie zum Vermächtnis (bleibt beim Prestige)? */
  isLegacy(id: Id): boolean {
    const p = this.balance.prestige;
    if (id === p.realm) return true;
    const cat = this.catById.get(id) ?? this.catById.get(this.nodeById.get(id)?.category ?? this.choiceById.get(id)?.category ?? '');
    return cat?.realm === p.realm;
  }

  prestigeGain(): number {
    const p = this.balance.prestige;
    const age = Math.max(this.state.age, 1);
    if (age < p.minAge) return 0;
    const best = Math.max(this.state.waves.best, 0);
    const gain = p.ageBase * Math.pow(age - p.minAge + 1, p.agePow) + best * p.perWave + this.totalLevels / p.perLevels;
    return Math.floor(gain * (1 + (this.stats['legacy%'] ?? 0)));
  }

  prestigeInfo(): { ok: boolean; gain: number; minAge: number } {
    const p = this.balance.prestige;
    const gain = this.prestigeGain();
    return { ok: this.state.age >= p.minAge && gain > 0, gain, minAge: p.minAge };
  }

  /**
   * „Neues Zeitalter der Menschheit“: alles zurück auf Anfang außer dem Vermächtnis
   * (dessen Knoten, Punkte und Bestwerte). Startboni des Vermächtnisses wirken sofort.
   */
  prestige(): boolean {
    const info = this.prestigeInfo();
    if (!info.ok) return false;
    const p = this.balance.prestige;
    const old = this.state;
    const ns = newState(this.content);
    for (const [id, st] of Object.entries(old.nodes)) if (this.isLegacy(id)) ns.nodes[id] = { tier: st.tier, level: st.level };
    for (const [id, t] of Object.entries(old.discovered)) if (this.isLegacy(id) || id === 'res:' + p.resource) ns.discovered[id] = t;
    for (const [id, v] of Object.entries(old.viewed)) if (this.isLegacy(id)) ns.viewed[id] = v;
    ns.res[p.resource] = this.res(p.resource).add(info.gain);
    ns.legacy = {
      runs: old.legacy.runs + 1,
      bestAge: Math.max(old.legacy.bestAge, old.age),
      bestWave: Math.max(old.legacy.bestWave, old.waves.best),
      earned: old.legacy.earned + info.gain,
    };
    ns.flags.prestiged = '1';
    ns.log = old.log.slice(0, 40);
    ns.savedAt = old.savedAt;
    // Neue Bewohner für den neuen Durchgang – anderer Startwert, damit nicht dieselben Namen kommen
    ns.residents = newResidents(this.content, rngSeedFrom(old.residents.rng, ns.legacy.runs));
    ns.time = old.time; // Spielzeit läuft weiter (Chronik, Statistik)
    this.state = ns;
    this.predictCache = null;
    this.recompute();
    // Startboni: Zeitalter und Rohstoffe
    // Runde 3: nie in eine gesperrte Epoche (Epoche 10 bis Phase 13) starten
    const startAge = Math.min(this.content.ages.filter((a) => !a.locked).length, 1 + Math.floor(this.stats['start.age'] ?? 0));
    if (startAge > 1) this.state.age = startAge;
    for (const [k, v] of Object.entries(this.stats)) {
      const m = /^start:(.+)$/.exec(k);
      if (m && this.resById.has(m[1])) this.gain(m[1], D(v));
    }
    this.recompute();
    this.log(`Ein neues Zeitalter der Menschheit beginnt (Durchgang ${ns.legacy.runs + 1}). +${info.gain} Vermächtnis.`, 'age');
    this.checkDiscoveries(true);
    this.events.push({ type: 'prestige', gain: info.gain, runs: ns.legacy.runs });
    return true;
  }

  // ------------------------------------------------------------ Forschung

  isResearched(id: Id): boolean {
    return this.state.research.done[id] !== undefined;
  }

  /** Forschungszeit in Sekunden (Heureka halbiert, Forschungstempo beschleunigt). */
  researchTime(id: Id): number {
    const r = this.researchById.get(id)!;
    const eureka = this.state.research.eureka[id] !== undefined ? 0.5 : 1;
    return r.time * eureka;
  }

  researchSpeed(): number {
    return 1 + (this.stats['research%'] ?? 0);
  }

  researchCost(id: Id): Decimal {
    return D(this.researchById.get(id)!.knowledge).mul(this.costFactor()).ceil();
  }

  researchInfo(id: Id): { ok: boolean; why?: 'done' | 'queued' | 'hidden' | 'res' | 'full'; cost: Decimal } {
    const rs = this.state.research;
    const cost = this.researchCost(id);
    if (rs.done[id] !== undefined) return { ok: false, why: 'done', cost };
    if (rs.queue.includes(id)) return { ok: false, why: 'queued', cost };
    if (!this.isVisible(id)) return { ok: false, why: 'hidden', cost };
    if (rs.queue.length >= this.content.balance.researchQueue) return { ok: false, why: 'full', cost };
    if (this.res('knowledge').lt(cost)) return { ok: false, why: 'res', cost };
    return { ok: true, cost };
  }

  /** Forschung in die Warteschlange stellen (Wissen wird sofort bezahlt). */
  queueResearch(id: Id): boolean {
    const info = this.researchInfo(id);
    if (!info.ok) return false;
    this.state.res.knowledge = this.res('knowledge').sub(info.cost);
    this.state.research.queue.push(id);
    return true;
  }

  /** Aus der Warteschlange nehmen; Wissen wird erstattet, Fortschritt geht verloren. */
  cancelResearch(id: Id): boolean {
    const rs = this.state.research;
    const i = rs.queue.indexOf(id);
    if (i < 0) return false;
    rs.queue.splice(i, 1);
    if (i === 0) rs.progress = 0;
    this.state.res.knowledge = this.res('knowledge').add(this.researchCost(id));
    return true;
  }

  private tickResearch(dt: number) {
    const rs = this.state.research;
    let left = dt * this.researchSpeed();
    while (left > 0 && rs.queue.length) {
      const id = rs.queue[0];
      const need = this.researchTime(id) - rs.progress;
      if (left < need) {
        rs.progress += left;
        return;
      }
      left -= need;
      rs.queue.shift();
      rs.progress = 0;
      rs.done[id] = this.state.time;
      this.state.flags['research:' + id] = '1';
      const r = this.researchById.get(id)!;
      this.events.push({ type: 'research', id, name: r.name });
      this.log(`Erforscht: ${r.name}.`, 'level');
      this.recompute();
      this.checkDiscoveries(false);
    }
  }

  // ------------------------------------------------------------ Zeitalter

  nextAge(): AgeDef | undefined {
    return this.content.ages.find((a) => a.n === this.state.age + 1);
  }

  ageInfo(): {
    def?: AgeDef;
    ok: boolean;
    levelsOk: boolean;
    missing: Id[];
    missingResearch: Id[];
    cost: Record<Id, Decimal>;
    /** Weitere Bedingungen des Aufstiegs (Querschnitt). */
    reqs: ReqItem[];
    reqsOk: boolean;
    /** Die nächste Epoche ist noch gesperrt („kommt später“). */
    locked?: boolean;
  } {
    const def = this.nextAge();
    if (!def) return { ok: false, levelsOk: false, missing: [], missingResearch: [], cost: {}, reqs: [], reqsOk: false };
    if (def.locked) return { def, ok: false, locked: true, levelsOk: false, missing: [], missingResearch: [], cost: {}, reqs: [], reqsOk: false };
    const missingResearch = (def.research ?? []).filter((r) => !this.isResearched(r));
    const cost: Record<Id, Decimal> = {};
    for (const [r, v] of Object.entries(def.cost)) cost[r] = D(v);
    const missing = Object.keys(cost).filter((r) => this.res(r).lt(cost[r]));
    const levelsOk = this.totalLevels >= def.levels;
    const reqs = (def.require ?? []).flatMap((c) => this.reqItems(c));
    const reqsOk = reqs.every((x) => x.ok);
    return { def, ok: levelsOk && reqsOk && missing.length === 0 && missingResearch.length === 0, levelsOk, missing, missingResearch, cost, reqs, reqsOk };
  }

  ageUp(doctrine: Id): boolean {
    const info = this.ageInfo();
    if (!info.ok || !info.def) return false;
    if (info.def.doctrines.length && !info.def.doctrines.some((d) => d.id === doctrine)) return false;
    for (const [r, v] of Object.entries(info.cost)) this.spend(r, v);
    this.state.age = info.def.n;
    if (info.def.doctrines.length) this.state.doctrines[info.def.n] = doctrine;
    this.events.push({ type: 'age', age: info.def.n });
    this.log(`Das Dorf erreicht die ${info.def.name}.`, 'age');
    this.recompute();
    this.checkDiscoveries(false);
    return true;
  }

  // ------------------------------------------------------------ Simulation

  /** Viele Sekunden am Stück simulieren (Offline, Tests, Bot). */
  simulate(seconds: number, step = 1) {
    let left = seconds;
    while (left > 1e-9) {
      const dt = Math.min(step, left);
      this.tick(dt);
      left -= dt;
    }
  }

  drainEvents(): GameEvent[] {
    const e = this.events;
    this.events = [];
    return e;
  }
}

export const romanTier = roman;

/** Kettenglied: stellt etwas her oder wandelt um. */
export function isMachine(n: NodeDef): boolean {
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}
