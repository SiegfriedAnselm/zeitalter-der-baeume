// Spielzustand und öffentliche Schnittstelle der Engine (Klasse Game). Die Logik liegt thematisch in game/ (Landkarte in CLAUDE.md).
import { Decimal, ZERO, dmin, roman } from './num';
import { chainSteps, stageId } from './formulas';
import type {
  ResearchDef,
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
  RealmDef,
  RecipeDef,
  ResourceDef,
} from './types';
import { contentRecipes } from './recipes';
import { newState } from './state';
import { newResidents, teamsAtWork } from './residents';

/** `stocked`: Rezeptwahl-Automatik – alle Erzeugnisse liegen über dem Bedarf, das Glied wartet. */
/** Runde 3, Phase 6: 'byproduct' = ein Nebenprodukt passt nicht mehr ins Lager (ab Epoche 4 blockiert es). */
export type Limit = 'ok' | 'idle' | 'input' | 'output' | 'byproduct' | 'paused' | 'stocked';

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
  | { kind: 'hidden' }
  /** Runde 3, Phase 3.6: wird gerade gebaut bzw. die Bauschlange ist voll. */
  | { kind: 'building' }
  | { kind: 'queue' };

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

import { isMachine } from './game/machine';
import * as conditions from './game/conditions';
import * as effects from './game/effects';
import * as production from './game/production';
import * as shop from './game/shop';
import * as waves from './game/waves';
import * as prestige from './game/prestige';
import * as research from './game/research';
import * as age from './game/age';
import * as sources from './game/sources';
import * as flowsMod from './game/flows';
import * as build from './game/build';
import * as energy from './game/energy';
import * as logistics from './game/logistics';
import * as fort from './game/fort';
import * as scout from './game/scout';
import * as hero from './game/hero';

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
  /** Runde 3, Phase 2.8: Stufen-Knoten je Grundkennung (aufsteigend) und Nachfolger je Stufen-Knoten. */
  readonly stagesOf = new Map<Id, NodeDef[]>();
  readonly nextStage = new Map<Id, Id>();
  /** Aktive Knoten (gebaut, nicht abgelöst), bei jedem recompute neu. */
  activeNodes: NodeDef[] = [];
  /** Position in der Kette (Verarbeitungsschritte) je Knoten – bestimmt den Kostenfaktor. */
  readonly chainStep: Map<Id, number>;
  /** Rezepte (Runde 3, Phase 1): alle und je Knoten. */
  readonly recipes: RecipeDef[];
  readonly recipesByNode = new Map<Id, RecipeDef[]>();
  /** Nahrung als Mischform (Runde 3, Phase 2): Sammel-Vorrat → seine Sorten (mit Nährwert). */
  readonly poolSorts = new Map<Id, ResourceDef[]>();

  /** intern (für die Module in game/) */ dirty = true;
  /** intern (für die Module in game/) */ visCache = new Map<Id, boolean>();
  /** intern (für die Module in game/) */ flowIn: Record<Id, Decimal> = {};
  /** intern (für die Module in game/) */ flowOut: Record<Id, Decimal> = {};
  /** intern (für die Module in game/) */ fullWarned = new Set<Id>();
  /** intern (für die Module in game/) */ learnRefreshedAt = 0;
  /**
   * Runde 3, Phase 6.1: Entdeckungen nur alle `discoverEvery` s Spielzeit prüfen (0 = jeden Takt). Die Offline-Nachrechnung
   * setzt das hoch – die Prüfung ist der teuerste Teil des Takts und ändert an der Produktion nichts.
   */
  discoverEvery = 0;
  /**
   * Runde 3, Phase 6.1: Mindestabstand (s Spielzeit) für die teuren Auffrischungen im Takt – Bedarf der Rezept-Automatik
   * (sonst 10 s) und Übernahme des Gelernten (sonst `learnRefreshSec`). 0 = normal; die Offline-Nachrechnung setzt ihn hoch.
   */
  refreshEvery = 0;
  /** intern */ discoverAt = -Infinity;
  /** intern: Runde 3, Phase 5 – gedeckter Anteil des Energie-Unterhalts je Art (zuletzt im Tick) und Merker für recompute. */
  energyFed: Record<Id, number> = {};
  /** intern */ energySeen: Record<Id, string> = {};
  /** Runde 3, Phase 6: Stand der Logistik (Träger, Karren, Straßen), beim Neuberechnen erneuert. */
  logi: logistics.LogisticsInfo = { demand: 0, carriers: 0, carts: 0, roads: 0, capacity: 0, coverage: 1, factor: 1 };
  /** intern */ logiSeen = '';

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
      const base = n.base ?? n.id;
      this.stagesOf.set(base, [...(this.stagesOf.get(base) ?? []), n]);
    }
    for (const list of this.stagesOf.values()) {
      list.sort((a, b) => (a.stage ?? 1) - (b.stage ?? 1));
      for (let k = 1; k < list.length; k++) this.nextStage.set(list[k - 1].id, list[k].id);
    }
    for (const n of content.nodes) {
      if (n.after !== undefined) {
        if (n.after) this.prevStep.set(n.id, n.after);
        continue;
      }
      const cat = this.catById.get(n.category);
      if (cat?.layout !== 'chain' || !isMachine(n)) continue;
      const list = this.nodesOfCat.get(n.category)!.filter((x) => isMachine(x) && (x.stage ?? 1) === 1);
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
    return this.state.nodes[id] ?? { tier: this.nodeById.get(id)?.stage ?? 1, level: 0 };
  }

  /**
   * Runde 3, Phase 2.8: Stand „Knoten `base` auf Stufe `tier`, Level `level`“ setzen (für Tests, Bot-Szenarien und den
   * Rauchtest): frühere Stufen fertig gelevelt und abgelöst, spätere entfernt. Ohne recompute.
   */
  setStage(base: Id, tier: number, level: number) {
    const list = this.stagesOf.get(base) ?? [];
    const t = Math.min(tier, list.length || 1);
    list.forEach((n, i) => {
      const k = i + 1;
      if (k < t) this.state.nodes[n.id] = { tier: k, level: n.maxLevel ?? this.balance.maxLevel, off: true };
      else if (k === t) {
        const st = { ...this.state.nodes[n.id], tier: k, level };
        delete st.off;
        this.state.nodes[n.id] = st;
      } else delete this.state.nodes[n.id];
    });
    // Bewohner wandern wie beim Kauf zur aktiven Stufe
    const active = stageId(base, t);
    const ids = new Set(list.map((n) => n.id));
    for (const r of this.state.residents.list) if (r.at && ids.has(r.at)) r.at = active;
  }

  /**
   * Runde 3, Phase 2.8: die Stufe der Linie, an der man gerade arbeitet – die aktive, oder ihr Nachfolger, wenn sie
   * ausgereizt ist und der Nachfolger schon sichtbar. Ohne Bau: Stufe I.
   */
  /**
   * Runde 3, Phase 2.9: Nachfolger auf dem Endstand – die nächste Stufe derselben Linie oder (Einheitenlinien) die
   * nächste Einheit desselben Gebäudes (Keulenkrieger → Speerträger). Sonst undefined.
   */
  successor(id: Id): Id | undefined {
    const next = this.nextStage.get(id);
    if (next) return next;
    const def = this.nodeById.get(id);
    if (!def || def.maxTier !== 1) return undefined;
    return this.content.nodes.find((n) => n.after === id && n.category === def.category && n.maxTier === 1 && (n.stage ?? 1) === 1)?.id;
  }

  /** Runde 3, Phase 6.2: Von welcher Stufe wurde dieser Knoten abgelöst (`off`)? Sonst undefined. */
  supersededBy(id: Id): Id | undefined {
    if (!this.state.nodes[id]?.off) return undefined;
    return this.content.nodes.find((n) => n.after === id && (n.stage ?? 1) > 1 && this.isBuilt(n.id))?.id ?? this.nextStage.get(id);
  }

  stageNow(id: Id): NodeDef {
    const def = this.nodeById.get(id)!;
    const list = this.stagesOf.get(def.base ?? id) ?? [def];
    let cur = list[0];
    for (const n of list) if ((this.state.nodes[n.id]?.level ?? 0) > 0) cur = n;
    const next = this.nextStage.get(cur.id);
    if (next && this.node(cur.id).level >= (cur.maxLevel ?? this.balance.maxLevel) && this.isVisible(next)) return this.nodeById.get(next)!;
    return cur;
  }

  /** Runde 3, Phase 2.8: gebaut und nicht von der nächsten Stufe abgelöst – nur aktive Knoten wirken. */
  isActive(id: Id): boolean {
    const st = this.state.nodes[id];
    return !!st && st.level > 0 && !st.off;
  }

  /** Auslastung eines Knotens (0..1). */
  load(id: Id): number {
    return this.state.nodes[id]?.load ?? 1;
  }

  /** Gesamtlevel eines Knotens (Stufen eingerechnet). */
  totalLevelsOf(id: Id): number {
    // Runde 3, Phase 2.8: alle Stufen-Knoten derselben Grundkennung zusammen (Stufe II L1 = 6 wie früher)
    const base = this.nodeById.get(id)?.base ?? id;
    let s = 0;
    for (const n of this.stagesOf.get(base) ?? []) s += this.state.nodes[n.id]?.level ?? 0;
    return s;
  }

  /** Ist der Knoten gebaut (mindestens Stufe I Level 1)? */
  isBuilt(id: Id): boolean {
    const n = this.state.nodes[id];
    return !!n && n.level > 0;
  }

  res(id: Id): Decimal {
    const sorts = this.poolSorts.get(id);
    if (sorts) {
      let sum = ZERO;
      // Runde 3, Phase 4: eine Rücklage (Saatgut) zählt nicht zum Vorrat und wird nicht gegessen
      for (const r of sorts) sum = sum.add((this.state.res[r.id] ?? ZERO).sub(r.reserve ?? 0).max(0).mul(r.nutrition ?? 1));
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
        const take = dmin(have.sub(this.resById.get(sid)?.reserve ?? 0).max(0), left.div(nut));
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

  check(c: Cond | undefined) {
    return conditions.check(this, c);
  }

  condProgress(c: Cond | undefined) {
    return conditions.condProgress(this, c);
  }

  eurekaCond(c: Cond) {
    return conditions.eurekaCond(this, c);
  }

  // ------------------------------------------------------------ Sichtbarkeit

  isVisible(id: Id) {
    return conditions.isVisible(this, id);
  }

  isTeased(id: Id) {
    return conditions.isTeased(this, id);
  }

  firstHiddenIndex<T extends { id: Id }>(list: T[]) {
    return conditions.firstHiddenIndex(this, list);
  }

  baseName(id: Id) {
    return shop.baseName(this, id);
  }

  epochOf(id: Id) {
    return conditions.epochOf(this, id);
  }

  withinReach(id: Id) {
    return conditions.withinReach(this, id);
  }

  isResourceKnown(id: Id) {
    return conditions.isResourceKnown(this, id);
  }

  // ------------------------------------------------------------ Ableitungen

  forEachEffect(fn: (e: Effect, tier: number, level: number, src: Id) => void) {
    return effects.forEachEffect(this, fn);
  }

  recompute() {
    return effects.recompute(this);
  }

  /** Querverbindungen (Push) je Ziel-Knoten: Summe der „node%:<id>“-Kennzahlen. */
  push: Record<string, number> = {};

  pushMult(id: Id) {
    return effects.pushMult(this, id);
  }

  /** Runde 3, Phase 6.2: Lagergebäude und Platz für einen Rohstoff („Gelagert in“). */
  storedIn(res: Id) {
    return effects.storedIn(this, res);
  }

  pushesOn(id: Id) {
    return effects.pushesOn(this, id);
  }

  prodMult(e: Effect) {
    return effects.prodMult(this, e);
  }

  delivery() {
    return effects.delivery(this);
  }

  // ------------------------------------------------------------ Aufklärung

  hasIntel(info: Id) {
    return effects.hasIntel(this, info);
  }

  intelSource(info: Id) {
    return effects.intelSource(this, info);
  }

  costFactor() {
    return effects.costFactor(this);
  }

  chainCostFactor(id: Id) {
    return effects.chainCostFactor(this, id);
  }

  // ------------------------------------------------------------ Tick

  tick(dt: number) {
    return production.tick(this, dt);
  }

  // ------------------------------------------------------------ Wellen

  tickWaves(dt: number) {
    return waves.tickWaves(this, dt);
  }

  setAutoWaves(on: boolean) {
    return waves.setAutoWaves(this, on);
  }

  canAutoWave() {
    return waves.canAutoWave(this);
  }

  startWave() {
    return waves.startWave(this);
  }

  /** Runde 3, Phase 7: laufende Welle sofort zu Ende rechnen. */
  resolveWave() {
    return waves.resolveWave(this);
  }

  /** Runde 3, Phase 7: Kampftempo ×1 oder ×2. */
  setWaveSpeed(speed: number) {
    return waves.setWaveSpeed(this, speed);
  }

  endBattle(won: boolean) {
    return waves.endBattle(this, won);
  }

  waveEstimate(wave?: number) {
    return waves.waveEstimate(this, wave);
  }

  /** intern (für die Module in game/) */ predictCache: { key: string; value: WavePrediction } | null = null;

  predictWave(wave?: number) {
    return waves.predictWave(this, wave);
  }

  subRes(id: Id, v: Decimal) {
    return production.subRes(this, id, v);
  }

  space(id: Id) {
    return production.space(this, id);
  }

  smooth(m: MachineInfo, perSec: number, dt: number) {
    return production.smooth(this, m, perSec, dt);
  }

  activeTool(id: Id) {
    return production.activeTool(this, id);
  }

  setTool(id: Id, tool: Id | undefined) {
    return production.setTool(this, id, tool);
  }

  setRecipe(id: Id, recipe: number | undefined) {
    return production.setRecipe(this, id, recipe);
  }

  /** Runde 3, Phase 6: Kann das Gebäude ein blockierendes Nebenprodukt auf die Halde kippen? */
  canDump(id: Id) {
    return production.canDump(this, id);
  }

  setDump(id: Id, on: boolean) {
    production.setDump(this, id, on);
    this.recompute();
  }

  // ------------------------------------------------------------ Logistik (Runde 3, Phase 6)

  needsCarriers(def: NodeDef) {
    return logistics.needsCarriers(this, def);
  }

  carryFactor(id: Id) {
    return logistics.carryFactor(this, id);
  }

  /** Träger im Einsatz (Bewohner). */
  /** Runde 3, Phase 10: voll besetzte Teamjob-Plätze (Paare aus Hauptkraft und Gehilfe, die arbeiten). */
  teamsAtWork() {
    return teamsAtWork(this);
  }

  carriersAtWork() {
    return logistics.carriersAtWork(this).length;
  }

  mainEffect(def: NodeDef) {
    return production.mainEffect(this, def);
  }

  recipesOf(def: NodeDef) {
    return production.recipesOf(this, def);
  }

  /** intern (für die Module in game/) */ stockNeedAt = -Infinity;
  /** intern (für die Module in game/) */ stockNeedCache: Record<Id, number> = {};

  stockNeed(res: Id) {
    return production.stockNeed(this, res);
  }

  activeRecipe(def: NodeDef) {
    return production.activeRecipe(this, def);
  }

  wearFactor(def: NodeDef, e: Effect, st: NodeState, amount: Decimal) {
    return production.wearFactor(this, def, e, st, amount);
  }

  consumeWear(def: NodeDef, e: Effect, st: NodeState, amount: Decimal, m: MachineInfo) {
    return production.consumeWear(this, def, e, st, amount, m);
  }

  // ------------------------------------------------------------ Verderb (Runde 3, Phase 5)

  /** Verderb je Sekunde als Anteil des Bestands (0 = verdirbt nicht). */
  spoilRate(id: Id) {
    return production.spoilRate(this, id);
  }

  spoilMult(id: Id) {
    return production.spoilMult(this, id);
  }

  /** Verderb-Verlust je Minute bei aktuellem Bestand (über der Rücklage). */
  spoilPerMin(id: Id): number {
    const rate = this.spoilRate(id);
    if (!rate) return 0;
    const above = Math.max(0, (this.state.res[id]?.toNumber() ?? 0) - (this.resById.get(id)?.reserve ?? 0));
    return above * (1 - Math.exp(-rate * 60));
  }

  /** Halbwertszeit in Sekunden (nach so langer Zeit ist die Hälfte verdorben) – oder 0. */
  spoilHalfSec(id: Id): number {
    const rate = this.spoilRate(id);
    return rate ? Math.LN2 / rate : 0;
  }

  // ------------------------------------------------------------ Energie (Runde 3, Phase 5)

  energyDef(kind: Id) {
    return energy.energyDef(this, kind);
  }

  energyKinds() {
    return energy.energyKinds(this);
  }

  energySupply(kind: Id) {
    return energy.energySupply(this, kind);
  }

  energyUsers(kind: Id) {
    return energy.energyUsers(this, kind);
  }

  energyHooks(kind: Id) {
    return energy.energyHooks(this, kind);
  }

  energyRatio(kind: Id) {
    return energy.energyRatio(this, kind);
  }
  /** Runde 3, Phase 10: Schwankung einer Art (Wind 0,5–1,5; sonst 1). */
  energySwing(kind: Id) {
    return energy.energySwing(this, kind);
  }

  energyBonus(id: Id, kind: Id) {
    return energy.energyBonus(this, id, kind);
  }

  energyFactor(id: Id) {
    return energy.energyFactor(this, id);
  }

  energizedCount(kind?: Id) {
    return energy.energizedCount(this, kind);
  }

  energyFree(kind: Id) {
    return energy.energyFree(this, kind);
  }

  energyUpkeep(kind: Id) {
    return energy.energyUpkeep(this, kind);
  }

  /** Zugeteilte Energie-Art einer Linie (oder undefined). */
  energyOf(id: Id): Id | undefined {
    return this.state.energy?.[this.nodeById.get(id)?.base ?? id];
  }

  setEnergy(id: Id, kind: Id | undefined) {
    const ok = energy.setEnergy(this, id, kind);
    if (ok) this.recompute();
    return ok;
  }

  autoEnergy(kind: Id) {
    const n = energy.autoEnergy(this, kind);
    if (n) this.recompute();
    return n;
  }

  // ------------------------------------------------------------ Lebensraum (Runde 3, Phase 2)

  habitatFill(def: NodeDef) {
    return production.habitatFill(this, def);
  }

  habitatFactor(def: NodeDef) {
    return production.habitatFactor(this, def);
  }

  // ------------------------------------------------------------ Rezepte und Puffer (Runde 3, Phase 1)

  bufferCap(res: Id, perSec?: number) {
    return production.bufferCap(this, res, perSec);
  }

  buffers(id: Id) {
    return production.buffers(this, id);
  }

  buffered(res: Id) {
    return production.buffered(this, res);
  }

  bufOf(st: NodeState) {
    return production.bufOf(this, st);
  }

  flushOut(out: Record<Id, number>) {
    return production.flushOut(this, out);
  }

  deliver(res0: Id, v0: number, out: Record<Id, number>) {
    return production.deliver(this, res0, v0, out);
  }

  runRecipe(def: NodeDef, st: NodeState, r: RecipeDef, m: MachineInfo, dt: number, maxRuns?: number) {
    return production.runRecipe(this, def, st, r, m, dt, maxRuns);
  }

  advanceProgress(m: MachineInfo, amount: Decimal, _def: NodeDef) {
    return production.advanceProgress(this, m, amount, _def);
  }

  warnFull(res: Id) {
    return production.warnFull(this, res);
  }

  // ------------------------------------------------------------ Entdecken

  checkDiscoveries(silent: boolean) {
    return conditions.checkDiscoveries(this, silent);
  }

  // ------------------------------------------------------------ Kaufen

  buyInfo(id: Id) {
    return shop.buyInfo(this, id);
  }

  gateCond(id: Id, tier: number, level: number) {
    return conditions.gateCond(this, id, tier, level);
  }

  gateItems(id: Id, tier: number, level: number) {
    return conditions.gateItems(this, id, tier, level);
  }

  buy(id: Id) {
    return shop.buy(this, id);
  }

  /** intern: Level fertigstellen (Kauf ohne Bauzeit oder fertiger Bau). */
  finishLevel(id: Id, tier: number, level: number, built: boolean) {
    return shop.finishLevel(this, id, tier, level, built);
  }

  // ------------------------------------------------------------ Bauen (Runde 3, Phase 3.6)

  hasBuildTime(id: Id) {
    return build.hasBuildTime(this, id);
  }

  buildTime(id: Id, level: number) {
    return build.buildTime(this, id, level);
  }

  buildOrder(id: Id) {
    return build.buildOrder(this, id);
  }

  buildLeft(id: Id) {
    return build.buildLeft(this, id);
  }

  buildSlots() {
    return build.buildSlots(this);
  }

  builders() {
    return build.builders(this);
  }

  slotSpeed(i: number) {
    return build.slotSpeed(this, i);
  }

  queueCap() {
    return build.queueCap(this);
  }

  cancelBuild(id: Id) {
    return build.cancelBuild(this, id);
  }

  finishBuilds() {
    return build.finishBuilds(this);
  }

  /** Läuft gerade ein Bau? (Ein laufender Bau zählt nicht als Stillstand.) */
  /** Runde 3, Phase 6.1: Sekunden bis zum nächsten fertigen Bau (Infinity = keiner). */
  nextBuildIn() {
    return build.nextBuildIn(this);
  }

  isBuilding() {
    return this.state.build.queue.length > 0;
  }

  // ------------------------------------------------------------ Festung (Runde 3, Phase 8)

  slotNodes() {
    return fort.slotNodes(this);
  }

  towerTypes() {
    return fort.towerTypes(this);
  }

  slotType(id: Id) {
    return fort.slotType(this, id);
  }

  slotPinned(id: Id) {
    return fort.slotPinned(this, id);
  }

  slotSpec(id: Id) {
    return fort.slotSpec(this, id);
  }

  setSlotType(id: Id, type: Id | undefined) {
    return fort.setSlotType(this, id, type);
  }

  specInfo(id: Id, opt: Id) {
    return fort.specInfo(this, id, opt);
  }

  buySpec(id: Id, opt: Id) {
    return fort.buySpec(this, id, opt);
  }

  waveDirs() {
    return fort.waveDirs(this);
  }

  coverMean(a: number) {
    return fort.coverMean(this, a);
  }

  dmgOf(id: Id) {
    return fort.dmgOf(this, id);
  }

  fortWalls() {
    return fort.fortWalls(this);
  }

  ammoNeed() {
    return fort.ammoNeed(this);
  }

  repairInfo(id: Id) {
    return fort.repairInfo(this, id);
  }

  repair(id: Id) {
    return fort.repair(this, id);
  }

  damaged() {
    return fort.damaged(this);
  }

  // ------------------------------------------------------------ Runde 3, Phase 9: Aufklärung und Held

  scoutStage() {
    return scout.scoutStage(this);
  }

  scoutShort(id: Id) {
    return scout.scoutShort(this, id);
  }

  staminaFactor() {
    return hero.staminaFactor(this);
  }

  staminaFloor() {
    return hero.staminaFloor(this);
  }

  rerollInfo(base: Id) {
    return hero.rerollInfo(this, base);
  }

  reroll(base: Id) {
    return hero.reroll(this, base);
  }

  socketParts() {
    return hero.socketParts(this);
  }

  socketCount(base: Id) {
    return hero.socketCount(this, base);
  }

  socketGem(base: Id, gemIdx: number) {
    return hero.socketGem(this, base, gemIdx);
  }

  unsocketGem(base: Id, idx: number) {
    return hero.unsocketGem(this, base, idx);
  }

  /** Runde 3, Phase 3.6: Offline läuft die Produktion gebremst, alle Zeitgeber voll (1 = normal). Nicht gespeichert. */
  prodScale = 1;

  nodeName(id: Id, tier?: number) {
    return shop.nodeName(this, id, tier);
  }

  consumersOf(res: Id) {
    return production.consumersOf(this, res);
  }

  setLoad(id: Id, load: number) {
    return production.setLoad(this, id, load);
  }

  togglePause(id: Id) {
    return production.togglePause(this, id);
  }

  // ------------------------------------------------------------ Benötigt / Wird gebraucht für

  reqItems(c: Cond | undefined) {
    return conditions.reqItems(this, c);
  }

  requirements(id: Id) {
    return conditions.requirements(this, id);
  }

  /** intern (für die Module in game/) */ usedForCache = new Map<Id, UsedFor>();
  /** Hersteller je Rohstoff (nur Inhalte, ändert sich nie). */
  makersCache = new Map<Id, NodeDef[]>();

  usedFor(res: Id) {
    return production.usedFor(this, res);
  }

  makersOf(res: Id) {
    return production.makersOf(this, res);
  }

  /** Runde 3, Phase 3.5: Woher bekommt man einen Rohstoff? (nächstliegende Quelle zuerst) */
  sourcesOf(res: Id) {
    return sources.sourcesOf(this, res);
  }

  /** Runde 3, Phase 3.5: fehlende Kosten mit nächstliegender Quelle. */
  missingCosts(cost: Record<Id, Decimal>) {
    return sources.missingCosts(this, cost);
  }

  /** Runde 3, Phase 3.5: Darf die Quelle genannt werden (sichtbar / nächste Epoche) oder nur „später“? */
  /** Runde 3, Phase 4: Produktionslinien (Lieferant → Abnehmer) für die Linien im Baum. */
  flows(cat?: Id) {
    return flowsMod.flows(this, cat);
  }

  recipeIngredients(id: Id) {
    return sources.recipeIngredients(this, id);
  }

  firstMissingIngredient(id: Id) {
    return sources.firstMissingIngredient(this, id);
  }

  sourceReach(s: sources.Source) {
    return sources.sourceReach(this, s);
  }

  // ------------------------------------------------------------ Wahlen

  chosen(id: Id) {
    return shop.chosen(this, id);
  }

  choose(id: Id, option: Id) {
    return shop.choose(this, id, option);
  }

  // ------------------------------------------------------------ Fähigkeiten

  isAbilityActive(id: Id) {
    return waves.isAbilityActive(this, id);
  }

  abilityCooldown(id: Id) {
    return waves.abilityCooldown(this, id);
  }

  activateAbility(id: Id) {
    return waves.activateAbility(this, id);
  }

  // ------------------------------------------------------------ Prestige

  isLegacy(id: Id) {
    return prestige.isLegacy(this, id);
  }

  prestigeGain() {
    return prestige.prestigeGain(this);
  }

  prestigeInfo() {
    return prestige.prestigeInfo(this);
  }

  prestige() {
    return prestige.prestige(this);
  }

  // ------------------------------------------------------------ Forschung

  isResearched(id: Id) {
    return research.isResearched(this, id);
  }

  researchLevel(id: Id) {
    return research.researchLevel(this, id);
  }

  researchMaxLevel(id: Id) {
    return research.researchMaxLevel(this, id);
  }

  researchLevelSum() {
    return research.researchLevelSum(this);
  }

  researchEffects(id: Id, level: number) {
    return research.researchEffects(this, id, level);
  }

  researchTime(id: Id, level?: number) {
    return research.researchTime(this, id, level);
  }

  researchSpeed() {
    return research.researchSpeed(this);
  }

  researchCost(id: Id, level?: number) {
    return research.researchCost(this, id, level);
  }

  researchInfo(id: Id) {
    return research.researchInfo(this, id);
  }

  /** Runde 3, Phase 10: Bücher für das nächste (oder ein bestimmtes) Level einer Forschung (ab der Renaissance). */
  researchBooks(id: Id, level?: number) {
    return research.researchBooks(this, id, level);
  }

  queueResearch(id: Id) {
    return research.queueResearch(this, id);
  }

  cancelResearch(id: Id) {
    return research.cancelResearch(this, id);
  }

  tickResearch(dt: number) {
    return research.tickResearch(this, dt);
  }

  // ------------------------------------------------------------ Zeitalter

  nextAge() {
    return age.nextAge(this);
  }

  ageInfo() {
    return age.ageInfo(this);
  }

  ageUp(doctrine: Id) {
    return age.ageUp(this, doctrine);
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

export { isMachine };
