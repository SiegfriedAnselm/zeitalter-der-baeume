import { armyCap, armyUsed, dismiss, promoteBlock, promoteCost, promoteUnits, setRefill, soldierCost, successor, train, trainBlock, troop, troopSize } from './army';
import { Game } from './game';
import { convertInput, wearOptions } from './formulas';
import { fmt } from './num';
import { assign, assignedTo, buyResident, canRankUp, nextRank, rankUp, fillableCap, isWounded, jobLevel, mainJob, openSlots, promote, promotionsFor, residentBlock, residentCost, skillOf, slotsOf, storeNodesFor } from './residents';
import type { Cond, Content, NodeDef } from './types';
import type { ReqItem } from './game';

export interface BotReport {
  /** Rohstoffe, für die der Bot am Ende gespart hat (zur Fehlersuche). */
  saving?: string[];
  milestones: Array<{ t: number; text: string }>;
  ages: Array<{ t: number; age: number; name: string }>;
  /** Runde 3, Phase 4: je Epoche, wann Wellenziel, Tribut und Meilenstein zuerst erfüllt waren (Sekunden). */
  ageConds: Record<number, { wave?: number; tribute?: number; milestone?: number }>;
  stalls: Array<{ from: number; length: number; next: string }>;
  timeline: Array<{ t: number; age: number; levels: number; res: string }>;
  final: { age: number; levels: number; buys: number; resources: Array<[string, string]>; bestWave: number };
  /** Erstes Auftauchen je Rohstoff (Spielzeit in s). */
  firstMade: Record<string, number>;
  /** Alle Käufe mit Zeitpunkt (für Ziele wie „Förster I auf Level 5“). */
  buyLog: Array<{ t: number; id: string; tier: number; level: number }>;
  /** Alle Wartezeiten ohne Kauf über 60 s (zeitlich sortiert). */
  allStalls: Array<{ from: number; length: number; next: string }>;
  /**
   * Je Zeitalter und Rohstoff: wie lange (s) er am Lagerlimit lag und wie lange er Käufe blockierte, weil er fehlte.
   * `time` = Dauer des Zeitalters (bis zum Aufstieg bzw. Ende).
   */
  ageRes: Record<number, { time: number; cap: Record<string, number>; missing: Record<string, number>; empty: Record<string, number> }>;
  /** Gilden: Bewohner, leere Arbeitsplätze (Anteil) und durchschnittliche Fähigkeit über die Zeit. */
  residents: Array<{ t: number; count: number; working: number; emptyShare: number; avgSkill: number }>;
  /** Runde 3, Phase 2.6: jeder gekaufte Bewohner (Nummer, Zeitpunkt, Kosten). */
  residentBuys: Array<{ n: number; t: number; cost: Record<string, number> }>;
  /** Runde 3, Phase 3: Level-Aufstiege der Bewohner. */
  residentLevels: Array<{ t: number; job: string; level: number }>;
  /** Arbeitsplatz-Sekunden gesamt und davon leer (Leerlauf durch fehlende Bewohner). */
  slotTime: { total: number; empty: number };
  /**
   * Runde 3, Phase 6.3: Bewohner gegen Arbeitsplätze je Epoche (Spieltest 0.10.0: Eisenzeit 54 Bewohner bei 119 Plätzen).
   * Summen über die Denkschritte: Bewohner, alle Plätze gebauter Glieder (auch auf 0 %), besetzte Plätze; dazu der Endstand.
   */
  slotsByAge: Record<number, { samples: number; residents: number; slots: number; filled: number; last: { residents: number; slots: number; filled: number } }>;
  /** Runde 3, Phase 4: Versorgung je Gut und Epoche (Sekunden leer / voll / gesamt, Menge am Anfang/Ende der Epoche). */
  supply: Record<string, Record<number, { total: number; empty: number; full: number; start: number; end: number }>>;
  /** Hürden: wie lange (s) jede Bedingung Käufe oder den Aufstieg blockiert hat (Text → Sekunden). */
  gateBlock: Record<string, number>;
  /** Echter Stillstand: Zeiträume, in denen gar nichts bezahlbar war (unabhängig vom Sparen des Bots), über 60 s. */
  idle: Array<{ from: number; length: number }>;
  /** Zahl der Kaufoptionen über die Zeit (sinnvoll = nur Rohstoffe fehlen / sichtbar, nicht ausgereizt). */
  options: Array<{ t: number; affordable: number; open: number }>;
  /**
   * Runde 3, Phase 3.6: jeder Bauauftrag – Knoten, Level, Epoche des Knotens, Auftrag (`start`), fertig (`end`, fehlt =
   * noch im Bau), Bauzeit bei Tempo 1 (`total`).
   */
  builds: Array<{ id: string; level: number; epoch: number; start: number; end?: number; total: number }>;
  /** Runde 3, Phase 3.6: Zahl der Bauarbeiter über die Zeit. */
  builders: Array<{ t: number; n: number; slots: number }>;
  /** Das Spiel am Ende (zum Auswerten). */
  game?: Game;
}

export interface BotOptions {
  /** Vorhandenes Spiel weiterspielen (Auswertung, Rauchtest). */
  game?: Game;
  seconds: number;
  step?: number;
  /** Wie oft der Bot nachdenkt (Sekunden Spielzeit). */
  thinkEvery?: number;
  /** Abstand der Zeitleisten-Einträge in Sekunden. */
  timelineEvery?: number;
  /** Runde 3, Phase 4: Güter, deren Versorgung (leer/voll) je Epoche mitgezählt wird. */
  supply?: string[];
  /** Runde 3, Phase 5: Energie verteilen ('auto', Standard) oder nie ('off', Vergleichs-Bot). */
  energy?: 'auto' | 'off';
  /** Runde 3, Phase 6: Nebenprodukte bei vollem Lager ablassen (Standard) oder nie (Gebäude steht, bis ein Abnehmer kommt). */
  dump?: 'auto' | 'off';
  /** Prestige, sobald dieses Zeitalter erreicht ist. */
  prestigeAtAge?: number;
  /** Optional eigener Zug pro Denkschritt (z. B. Entscheidungen treffen, Wellen starten). */
  extra?: (g: Game) => void;
  /**
   * Werkzeugwahl (Phase 4c): 'auto' (Standard) nutzt das beste vorhandene Werkzeug, 'cheap' bleibt immer beim billigen
   * Grundwerkzeug (oft ersetzen statt teuer und langlebig).
   */
  tools?: 'auto' | 'cheap';
  /**
   * Militär (Phase 5): 'pro' (Standard) bildet wenige, gut ausgerüstete Berufssoldaten aus und lässt die Bürgerwehr leer;
   * 'militia' setzt auf die Miliz aus Bewohnern und viele billige, einfache Soldaten.
   */
  army?: 'pro' | 'militia';
  /**
   * Runde 3, Phase 2 (echte Wahlen): Gewichtung je Knoten (kleiner = lieber kaufen, z. B. { hunter: 0.4 }).
   */
  prefer?: Record<string, number>;
  /**
   * Runde 3, Phase 3 (Berufsbaum, echte Wahl): 'need' befördert in den Beruf, dessen Arbeitsplätze am schlechtesten
   * besetzt sind; 'line' bleibt möglichst bei der ersten Verzweigung (älteste Linie zuerst).
   */
  promote?: 'need' | 'line';
  /**
   * Runde 3, Phase 8: Welche Spezialisierung der Bot je Turm kauft (Index in der Liste des Typs; zwei Bots, zwei Wege).
   */
  fortSpec?: number;
}

/** Bewertung: wie „teuer“ ist ein Kauf gemessen am aktuellen Bestand? Kleiner = eher kaufen. */
function priceScore(g: Game, cost: Record<string, { toNumber(): number }>): number {
  let worst = 0;
  for (const [r, v] of Object.entries(cost)) {
    const have = Math.max(1, g.res(r).toNumber());
    worst = Math.max(worst, v.toNumber() / have);
  }
  return worst;
}

/** Gieriger Bot: kauft alles Bezahlbare (billigstes zuerst), steigt auf, sobald möglich. */
export function runBot(content: Content, opt: BotOptions): BotReport {
  const g = opt.game ?? new Game(content);
  const step = opt.step ?? 1;
  const think = opt.thinkEvery ?? 5;
  const report: BotReport = { milestones: [], ages: [], stalls: [], timeline: [], final: { age: 1, levels: 0, buys: 0, resources: [], bestWave: 0 }, firstMade: {}, buyLog: [], allStalls: [], ageRes: {}, residents: [], residentBuys: [], residentLevels: [], slotTime: { total: 0, empty: 0 }, slotsByAge: {}, gateBlock: {}, options: [], idle: [], builds: [], builders: [], ageConds: {}, supply: {} };
  // Runde 3, Phase 6: fortgesetzter Spielstand (opt.game) – Lücken ab seiner Uhrzeit messen, nicht ab 0
  let lastAffordable = g.state.time;
  let lastBuy = g.state.time;
  let lastSaving: string[] = [];
  let buys = 0;
  let sinceThink = think;
  let lastSample = 0;
  const stalls: BotReport['stalls'] = [];
  let goalsNow: Goals = { research: new Set(), nodes: new Set(), residents: 0 };

  for (let t = 0; t < opt.seconds; t += step) {
    g.tick(step);
    sinceThink += step;
    if (sinceThink < think) {
      drain();
      continue;
    }
    sinceThink = 0;
    // Runde 3, Phase 4: Holz und Schilf in Epoche 1–2 – wie oft leer, wie oft voll
    // Runde 3, Phase 5: dazu die neuen Güter der Bronzezeit (Bronze, Salz, Leinen)
    for (const res of opt.supply ?? ['logs', 'reed', 'bronze', 'salt', 'linen']) {
      const per = (report.supply[res] ??= {});
      const a = g.state.age;
      const v = g.res(res).toNumber();
      const cap = g.cap(res)?.toNumber();
      const e = (per[a] ??= { total: 0, empty: 0, full: 0, start: v, end: v });
      e.total += think;
      if (v < 1) e.empty += think;
      if (cap !== undefined && v >= cap * 0.98) e.full += think;
      e.end = v;
    }
    if (Math.floor(g.state.time / (opt.timelineEvery ?? 300)) !== Math.floor((g.state.time - think) / (opt.timelineEvery ?? 300))) {
      report.timeline.push({
        t: g.state.time,
        age: g.state.age,
        levels: g.totalLevels,
        res: content.resources
          .filter((r) => g.res(r.id).gt(0.5))
          .map((r) => `${r.name} ${fmt(g.res(r.id))}${g.cap(r.id) ? '/' + fmt(g.cap(r.id)!) : ''}`)
          .join(', '),
      });
    }
    opt.extra?.(g);
    if (opt.tools === 'cheap')
      for (const n of content.nodes) {
        const e = g.state.nodes[n.id] && g.mainEffect(n);
        if (e && (e.type === 'produce' || e.type === 'convert') && e.wear?.alts?.length && g.node(n.id).tool !== e.wear.res) g.setTool(n.id, e.wear.res);
      }
    // Gilden: Arbeitsplätze und Fähigkeit mitschreiben
    {
      let total = 0;
      let empty = 0;
      let skill = 0;
      let working = 0;
      for (const n of content.nodes) {
        const s = slotsOf(g, n.id);
        if (!s || g.load(n.id) <= 0) continue;
        const w = assignedTo(g, n.id).filter((r) => !isWounded(g, r));
        total += s;
        empty += Math.max(0, s - w.length);
        for (const r of w) {
          skill += skillOf(g, r, n.job!);
          working++;
        }
      }
      report.slotTime.total += total * think;
      report.slotTime.empty += empty * think;
      // Runde 3, Phase 6.3: alle Plätze (auch Glieder auf 0 %) gegen alle Bewohner, je Epoche
      if (Math.floor(g.state.time / 60) !== Math.floor((g.state.time - think) / 60)) {
        let slots = 0;
        let filled = 0;
        for (const n of g.activeNodes) {
          const s = slotsOf(g, n.id);
          if (!s) continue;
          slots += s;
          filled += Math.min(s, assignedTo(g, n.id).length);
        }
        const residents = g.state.residents.list.length;
        const a = (report.slotsByAge[g.state.age] ??= { samples: 0, residents: 0, slots: 0, filled: 0, last: { residents, slots, filled } });
        a.samples++;
        a.residents += residents;
        a.slots += slots;
        a.filled += filled;
        a.last = { residents, slots, filled };
      }
      if (Math.floor(g.state.time / 600) !== Math.floor((g.state.time - think) / 600))
        report.builders.push({ t: g.state.time, n: g.builders().length, slots: g.buildSlots() });
      if (Math.floor(g.state.time / 600) !== Math.floor((g.state.time - think) / 600))
        report.residents.push({ t: g.state.time, count: g.state.residents.list.length, working, emptyShare: total ? empty / total : 0, avgSkill: working ? skill / working : 1 });
    }
    // Lager-Limits und Mangel je Zeitalter mitschreiben
    {
      const a = (report.ageRes[g.state.age] ??= { time: 0, cap: {}, missing: {}, empty: {} });
      const dt = g.state.time - lastSample;
      lastSample = g.state.time;
      a.time += dt;
      for (const r of content.resources) {
        const cap = g.cap(r.id);
        if (!cap || !g.state.discovered['res:' + r.id]) continue;
        if (g.res(r.id).gte(cap.mul(0.98))) a.cap[r.id] = (a.cap[r.id] ?? 0) + dt;
        if (g.res(r.id).lt(cap.mul(0.05))) a.empty[r.id] = (a.empty[r.id] ?? 0) + dt;
      }
      const miss = new Set<string>();
      for (const n of content.nodes) {
        if (!g.isVisible(n.id)) continue;
        const b = g.buyInfo(n.id).block;
        if (b?.kind === 'res') for (const r of b.missing) miss.add(r);
      }
      for (const r of miss) a.missing[r] = (a.missing[r] ?? 0) + dt;
    }
    // Zeitalter zuerst
    const ai = g.ageInfo();
    // Runde 3, Phase 4: wann ist welche der drei Aufstiegs-Bedingungen zuerst erfüllt? (Sim: „welche zuletzt“)
    if (ai.def && !ai.locked) {
      const ac = (report.ageConds[ai.def.n] ??= {});
      if (ai.waveOk && ac.wave === undefined) ac.wave = g.state.time;
      if (ai.tributeOk && ac.tribute === undefined) ac.tribute = g.state.time;
      if (ai.milestoneOk && ac.milestone === undefined) ac.milestone = g.state.time;
    }
    if (ai.ok && ai.def) {
      g.ageUp(ai.def.doctrines[0]?.id ?? '');
      report.ages.push({ t: g.state.time, age: ai.def.n, name: ai.def.name });
    }
    if (opt.prestigeAtAge && g.state.age >= opt.prestigeAtAge && g.prestigeInfo().ok) {
      const gain = g.prestigeInfo().gain;
      g.prestige();
      report.milestones.push({ t: g.state.time, text: `Prestige: +${gain} Vermächtnis (Durchgang ${g.state.legacy.runs + 1})` });
      report.ages.push({ t: g.state.time, age: g.state.age, name: `Neubeginn (Durchgang ${g.state.legacy.runs + 1})` });
    }
    // Sobald Wellenziel und Meilenstein erfüllt sind, bleibt der Tribut im Lager liegen.
    const ageReady = !!ai.def && ai.reqsOk && !ai.ok;
    const keep = ageReady ? ai.def!.cost : null;
    // Sparen fürs Zeitalter: nur noch Rohstoffe fehlen → nichts kaufen, was diese Rohstoffe kostet.
    const saving = ageReady ? new Set(ai.missing) : new Set<string>();
    // Hürden: Was fehlt für den Aufstieg und für gesperrte Level? → Forschung, Knoten, Bewohner
    const goals = gateGoals(g, ai.reqs, report, think);
    goalsNow = goals;
    const fresh = (n: NodeDef) => g.state.age === 1 && isChainMachine(g, n) && g.node(n.id).level === 0;
    const bottlenecks = new Set<string>();
    // Engpass: Der Rohstoff, der die meisten Käufe blockiert, bekommt Vorrang – sein Hersteller wird gelevelt.
    {
      const blocking: Record<string, number> = {};
      for (const n of content.nodes) {
        if (!g.isVisible(n.id) || g.isLegacy(n.id)) continue;
        const b = g.buyInfo(n.id).block;
        if (b?.kind === 'res') for (const r of b.missing) blocking[r] = (blocking[r] ?? 0) + 1;
      }
      const top = Object.entries(blocking).filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).slice(0, 2);
      for (const [r] of top) {
        const maker = g
          .makersOf(r)
          .filter((n) => g.isBuilt(n.id))
          .map((n) => g.stageNow(n.id)) // Runde 3, Phase 2.8: die aktuelle Stufe der Linie
          .filter((n) => !['max', 'age', 'hidden'].includes(g.buyInfo(n.id).block?.kind ?? ''))
          .sort((a, b) => g.totalLevelsOf(a.id) - g.totalLevelsOf(b.id))[0];
        if (maker) {
          goals.nodes.add(maker.id);
          bottlenecks.add(maker.id);
        }
      }
    }
    // Fehlt für den Aufstieg ein Rohstoff, den noch niemand herstellt: Hersteller zuerst bauen.
    for (const r of [...saving]) {
      const maker = content.nodes.find(
        (n) =>
          g.isVisible(n.id) &&
          g.node(n.id).level === 0 &&
          (n.stage ?? 1) === 1 &&
          n.effects.some((e) => (e.type === 'produce' && e.res === r) || (e.type === 'convert' && e.output[r] !== undefined)),
      );
      if (maker) {
        if (g.buy(maker.id)) buys++;
        else for (const c of Object.keys(g.buyInfo(maker.id).cost)) saving.add(c);
      }
      // Lager zu klein für die Aufstiegskosten → Lager ausbauen
      const cap = g.cap(r);
      if (ai.def && cap && cap.lt(ai.def.cost[r])) {
        const grp = g.resById.get(r)?.storage;
        const store = content.nodes.find((n) => g.isVisible(n.id) && g.buyInfo(n.id).block?.kind !== 'max' && n.effects.some((e) => e.type === 'storage' && e.group === grp));
        if (store) {
          if (g.buy(store.id)) buys++;
          else for (const c of Object.keys(g.buyInfo(store.id).cost)) saving.add(c);
        }
      }
    }
    // Kein Aufstiegs-Sparen nötig? Dann für den günstigsten fehlenden Neubau sparen (öffnet neue Ketten).
    if (!saving.size) {
      const target = content.nodes
        // Runde 3, Phase 2.8: Stufe II, III … sind kein Neubau (früher Stufenaufstieg) – nur als Ziel
        .filter((n) => g.isVisible(n.id) && ((g.node(n.id).level === 0 && (n.stage ?? 1) === 1) || goals.nodes.has(n.id)) && !g.isLegacy(n.id))
        .map((n) => ({ n, info: g.buyInfo(n.id) }))
        .filter((x) => x.info.block?.kind === 'res' && Object.entries(x.info.cost).every(([r, v]) => !g.cap(r) || v.lte(g.cap(r)!)))
        // Neue Produktion zuerst (Kettenglieder), sonst der günstigste Neubau – so spielt ein zielstrebiger Spieler.
        .sort(
          (a, b) =>
            // Steinzeit: neue Kettenglieder zuerst (öffnen Inhalte, z. B. das Plattenwerk), danach Hürden-Ziele
            Number(fresh(b.n)) - Number(fresh(a.n)) ||
            Number(goals.nodes.has(b.n.id)) - Number(goals.nodes.has(a.n.id)) ||
            Number(isChainMachine(g, b.n)) - Number(isChainMachine(g, a.n)) ||
            priceScore(g, a.info.cost) - priceScore(g, b.info.cost),
        )[0];
      if (target && target.info.block?.kind === 'res') {
        for (const r of target.info.block.missing) saving.add(r);
        // Auch die Eingänge der Verarbeiter schonen, die den fehlenden Rohstoff herstellen (z. B. Bäume für Stämme).
        for (const n of content.nodes) {
          if (g.node(n.id).level <= 0) continue;
          for (const e of n.effects)
            if (e.type === 'convert' && target.info.block.missing.some((r) => e.output[r] !== undefined))
              // Runde 3, Phase 2: nur knappe Eingänge schonen – sonst legt ein Werkplatz-Rezept (Holz, Seil …) alles still
              for (const r of Object.keys(convertInput(e, g.node(n.id).tier))) if (lacking(g, r)) saving.add(r);
        }
      }
      // Bewohner-Hürde: den knappsten Rohstoff des nächsten Bewohners herstellen lassen (Hersteller leveln)
      // 0.9.10: Höchstpreis-Sperre – ein Lager der gedeckelten Güter ausbauen, wenn Arbeitsplätze leer sind
      const sb = residentBlock(g);
      if (sb?.kind === 'store' && openSlots(g).length > 0)
        for (const r of sb.res) {
          const store = storeNodesFor(g, r).find((n) => g.isBuilt(n.id)) ?? storeNodesFor(g, r)[0];
          if (store) goals.nodes.add(g.stageNow(store.id).id);
        }
      if (goals.residents > g.state.residents.list.length) {
        const rb = residentBlock(g);
        if (rb?.kind === 'res')
          for (const r of rb.missing) {
            // Kosten größer als das Lager → das Lager ist das Ziel (Runde 3, Phase 2.6: bei Nahrung nur der Platz der
            // Rohsorten, die schon jemand herstellt – sonst wartet der Bot ewig unter der Pool-Grenze)
            const cap = fillableCap(g, r);
            if (cap && cap.lt(residentCost(g)[r] ?? 0)) {
              // Runde 3, Phase 2.6: Sammel-Vorräte (Nahrung) haben keine eigene Lagergruppe – die ihrer Sorten zählt
              const grp = g.resById.get(r)?.storage ?? content.resources.find((x) => x.pool === r && x.storage)?.storage;
              const store = content.nodes.find((n) => g.isVisible(n.id) && g.buyInfo(n.id).block?.kind !== 'max' && n.effects.some((e) => e.type === 'storage' && e.group === grp));
              if (store) goals.nodes.add(store.id);
            }
            // Fehlen für den Aufstieg nur noch Bewohner: gezielt für sie sparen
            // Phase 4c: Die Bewohner-Hürde ist ein Ziel – ihr knapper Rohstoff wird nicht mehr anderswo ausgegeben
            // (sonst fraßen Gilden-Level den Stoff für Bewohner 20 auf, und der Aufstieg in Epoche 3 kam nie).
            const fits = !cap || cap.gte(residentCost(g)[r] ?? 0);
            if (fits) saving.add(r);
            const maker = g.makersOf(r).filter((n) => g.isBuilt(n.id)).map((n) => g.stageNow(n.id)).filter((n) => g.buyInfo(n.id).block?.kind !== 'max')[0];
            if (maker) goals.nodes.add(maker.id);
          }
      }
      // Runde 3, Phase 2: Hürden-Ziele des Aufstiegs (z. B. Förster L4 für die Bronzezeit) – ihr fehlender Rohstoff wird
      // nicht für Häuser und Talente ausgegeben, sonst sammeln sich die Steinblöcke nie
      for (const id of goals.nodes) {
        if (bottlenecks.has(id)) continue;
        const info = g.buyInfo(id);
        if (info.block?.kind === 'res' && Object.entries(info.cost).every(([r, v]) => !g.cap(r) || v.lte(g.cap(r)!)))
          // alle Kosten, nicht nur die fehlenden: sonst fehlen abwechselnd Holz und Steinblöcke
          // (Urzeit: nur die fehlenden – dort blockiert das Sparen sonst den ganzen frühen Aufbau)
          // und erst, wenn das Fehlende zu mindestens drei Vierteln da ist (sonst steht der Aufbau lange still)
          for (const r of g.state.age >= 2 && info.block.missing.every((m) => g.res(m).gte(info.cost[m].mul(0.75))) ? Object.keys(info.cost) : info.block.missing) saving.add(r);
      }
      // Engpass-Hersteller (Ziele): ihr fehlender Rohstoff wird nicht anderswo ausgegeben (z. B. Werkzeuge für die Schmelze).
      for (const id of bottlenecks) {
        const b = g.buyInfo(id).block;
        if (b?.kind === 'res') for (const r of b.missing) saving.add(r);
      }
    }
    lastSaving = [...saving];
    // Wellen: starten, wenn die Einschätzung gut ist; Fähigkeiten im Kampf nutzen.
    playWaves(g);
    // Forschung: Zeitalter-Forschung und Hürden-Forschung (mit Voraussetzungen) zuerst, sonst die billigste.
    doResearch(g, saving, goals.research);
    // Wahlen treffen (Klasse: Nahkampf, Türme: Schaden)
    for (const c of content.choices) {
      if (g.chosen(c.id) || !g.isVisible(c.id)) continue;
      const pref = c.options.find((o) => o.id === 'damage') ?? c.options[0];
      g.choose(c.id, pref.id);
    }
    // Runde 3, Phase 8: Festung – Schäden ab 20 % reparieren, Spezialisierungen kaufen
    manageFort(g, opt.fortSpec ?? 0, saving);
    // Kluger Spieler: Verarbeiter pausieren, die Rohstoffe für das nächste Ziel auffressen
    managePauses(g, content, saving);
    // Militär: ausbilden bis zur Platzgrenze (Strategie je Bot)
    manageArmy(g, opt.army ?? 'pro', saving);
    managePromotions(g, opt.promote ?? 'need');
    // Runde 3, Phase 5: Energie – freie Einheiten (Ochsen) automatisch verteilen
    if (opt.energy !== 'off') for (const k of g.energyKinds()) g.autoEnergy(k.id);
    // Runde 3, Phase 6: steht ein Gebäude wegen eines vollen Nebenprodukts, lässt der Bot ab; ist wieder Platz, lagert er ein
    if (opt.dump !== 'off') manageDump(g);
    manageCarriers(g);
    manageTeams(g);
    // Dann gierig kaufen
    for (let guard = 0; guard < 50; guard++) {
      const options = content.nodes
        .filter((n) => g.isVisible(n.id) && !(opt.army !== 'militia' && n.id === content.combat.militia?.node))
        .map((n) => ({ n, info: g.buyInfo(n.id) }))
        // Runde 3, Phase 2: Wer einen gesparten Rohstoff herstellt (Holzfäller fürs Holz), darf ihn trotzdem kosten
        // Runde 3, Phase 6: … ebenso ein neues Kettenglied, das selbst Ziel ist (die Eisenmine für die Eisenbarren des
        // Tributs kostet Meißel, die für genau diese Ziele gespart werden – sonst sperrt das Sparen sie aus)
        .filter((x) => x.info.ok && (!Object.keys(x.info.cost).some((r) => saving.has(r)) || makesAny(x.n, saving) || (goalsNow.nodes.has(x.n.id) && x.info.action === 'hire' && (x.n.stage ?? 1) === 1 && isChainMachine(g, x.n))))
        // Bereits Gespartes für den Aufstieg nicht wieder ausgeben
        .filter((x) => !keep || Object.entries(x.info.cost).every(([r, v]) => keep[r] === undefined || g.res(r).sub(v).gte(keep[r])))
        // Neues (Level 0) und Hürden-Ziele sind attraktiver: öffnen Inhalte
        .sort((a, b) => weight(a) - weight(b));
      // Gilden: ein Bewohner ist eine Kaufoption wie jede andere, solange Arbeitsplätze leer sind (oder eine Hürde Bewohner verlangt)
      if (guard === 0) {
        // Runde 3, Phase 3.6: Ein laufender Bau zählt nicht als Stillstand
        const any = g.isBuilding() || content.nodes.some((n) => g.isVisible(n.id) && !g.isLegacy(n.id) && g.buyInfo(n.id).ok);
        if (any) {
          const gap = g.state.time - lastAffordable;
          if (gap > 60) report.idle.push({ from: lastAffordable, length: gap });
          lastAffordable = g.state.time;
        }
      }
      if (guard === 0 && Math.floor(g.state.time / 600) !== Math.floor((g.state.time - think) / 600)) {
        // Sinnvolle Optionen: nur Rohstoffe fehlen (keine Hürde, kein Zeitalter, Lager reicht)
        const infos = content.nodes.filter((n) => g.isVisible(n.id) && !g.isLegacy(n.id)).map((n) => g.buyInfo(n.id));
        const open = infos.filter((i) => i.block?.kind !== 'max').length;
        const reachable = infos.filter((i) => i.ok || i.block?.kind === 'res').length;
        report.options.push({ t: g.state.time, affordable: reachable, open });
      }
      const hire = residentOption(g, saving, keep, goals.residents);
      if (hire !== null && (!options.length || hire < weight(options[0]))) {
        const paid = Object.fromEntries(Object.entries(residentCost(g)).map(([r, v]) => [r, v.toNumber()]));
        if (buyResident(g)) {
          report.residentBuys.push({ n: g.state.residents.list.length, t: g.state.time, cost: paid });
          buys++;
          lastBuy = g.state.time;
          continue;
        }
      }
      if (!options.length) break;
      const pick = options[0];
      // Nicht das Zeitalter-Ziel verhungern lassen: Nur kaufen, wenn es den Aufstieg nicht verhindert.
      g.buy(pick.n.id);
      buys++;
      const gap = g.state.time - lastBuy;
      const st = g.node(pick.n.id);
      if (gap > 60) stalls.push({ from: lastBuy, length: gap, next: `${g.nodeName(pick.n.id)} L${st.level}` });
      lastBuy = g.state.time;
    }
    drain();
  }

  function weight(x: { n: NodeDef; info: { action: string; cost: Record<string, { toNumber(): number }> } }): number {
    // Neue Kettenglieder (Herstellung) öffnen die meisten Inhalte – sie kommen noch vor anderen Neubauten
    // Runde 3, Phase 2.8: Stufe II, III … (eigener Knoten) wiegt wie früher der Stufenaufstieg, nicht wie ein Neubau
    const hire = x.info.action === 'hire' && (x.n.stage ?? 1) === 1 ? (isChainMachine(g, x.n) ? 0.1 : 0.3) : 1;
    return priceScore(g, x.info.cost) * hire * (goalsNow.nodes.has(x.n.id) ? 0.3 : 1) * (opt.prefer?.[x.n.id] ?? 1);
  }

  function drain() {
    for (const r of content.resources)
      if (report.firstMade[r.id] === undefined && g.stat('made:' + r.id).gt(0)) report.firstMade[r.id] = g.state.time;
    for (const e of g.drainEvents()) {
      if (e.type === 'level') report.buyLog.push({ t: g.state.time, id: e.id, tier: e.tier, level: e.level });
      // Runde 3, Phase 3.6: Bauaufträge mitschreiben
      if (e.type === 'buildStart') {
        const o = g.buildOrder(e.id);
        report.builds.push({ id: e.id, level: e.level, epoch: g.epochOf(e.id), start: g.state.time, total: o?.total ?? 0 });
      }
      if (e.type === 'level') {
        const b = report.builds.find((x) => x.id === e.id && x.level === e.level && x.end === undefined);
        if (b) b.end = g.state.time;
      }
      if (e.type === 'discover' && e.kind !== 'resource') report.milestones.push({ t: g.state.time, text: `entdeckt: ${e.name}` });
      if (e.type === 'level' && e.level === 1) report.milestones.push({ t: g.state.time, text: `gekauft: ${g.nodeName(e.id, e.tier)}` });
      if (e.type === 'waveEnd' && (e.result.wave % 5 === 0 || !e.result.won))
        report.milestones.push({ t: g.state.time, text: `Welle ${e.result.wave} ${e.result.won ? 'gewonnen' : 'verloren'}` });
      if (e.type === 'message') report.milestones.push({ t: g.state.time, text: e.text });
      // Runde 3, Phase 2.9: abgeschlossene Forschung (ein neuer Knoten im Wissen-Baum)
      if (e.type === 'research') report.milestones.push({ t: g.state.time, text: `erforscht: ${e.name}` });
      // Runde 3, Phase 3: Beförderung und erster Hauptberuf zählen als Neuigkeit
      if (e.type === 'promotion') report.milestones.push({ t: g.state.time, text: `befördert: ${g.content.professions.find((p) => p.id === e.job)?.name ?? e.job}` });
      if (e.type === 'residentLevel') {
        report.residentLevels.push({ t: g.state.time, job: e.job, level: e.level });
        if (e.level === g.balance.residents.mainLevel) report.milestones.push({ t: g.state.time, text: `Hauptberuf: ${g.content.professions.find((p) => p.id === e.job)?.name ?? e.job}` });
      }
    }
  }

  report.allStalls = [...stalls].sort((a, b) => a.from - b.from);
  report.stalls = stalls.sort((a, b) => b.length - a.length).slice(0, 8).sort((a, b) => a.from - b.from);
  report.final = {
    bestWave: 0,
    age: g.state.age,
    levels: g.totalLevels,
    buys,
    resources: content.resources.filter((r) => g.res(r.id).gt(0)).map((r) => [r.name, fmt(g.res(r.id))]),
  };
  report.final.bestWave = g.state.waves.best;
  report.game = g;
  report.saving = lastSaving;
  return report;
}

/** Stellt ein Knoten (als Haupterzeugnis) einen der Rohstoffe her? */
function makesAny(n: NodeDef, res: Set<string>): boolean {
  return n.effects.some((e) => (e.type === 'produce' && res.has(e.res)) || (e.type === 'convert' && Object.keys(e.output).some((r) => res.has(r))));
}

/** Ist ein Rohstoff knapp (unter der Hälfte des Lagers)? */
function lacking(g: Game, r: string): boolean {
  const cap = g.cap(r);
  return !cap || g.res(r).lt(cap.mul(0.5));
}

/** Pausiert Verarbeiter, die einen Rohstoff verbrauchen, der für den nächsten günstigsten Kauf fehlt. */
function managePauses(g: Game, content: Content, saving: Set<string>) {
  const wanted = content.nodes
    .filter((n) => g.isVisible(n.id))
    .map((n) => ({ n, info: g.buyInfo(n.id) }))
    .filter((x) => !x.info.ok && x.info.action === 'hire' && (x.n.stage ?? 1) === 1 && x.info.block?.kind === 'res')
    .sort((a, b) => priceScore(g, a.info.cost) - priceScore(g, b.info.cost))[0];
  const missing = new Set(saving);
  if (wanted?.info.block?.kind === 'res') for (const r of wanted.info.block.missing) missing.add(r);
  const ai = g.ageInfo();
  const ageMissing = new Set<string>(ai.def && ai.reqsOk ? ai.missing : []);
  // Runde 3, Phase 10: Hersteller von Tribut-Gütern, von denen noch nicht genug hergestellt wurde (Stahl), laufen auch vor dem Meilenstein – sonst
  // pausiert der Bot die Stahlschmiede, weil sie das knappe Eisen frisst, und die ganze Renaissance bleibt zu.
  // Erst ab Epoche 5, damit die frühen Läufe (E2–E4) unverändert bleiben.
  const tributeNew = new Set<string>(ai.def && !ai.locked && g.state.age >= 5 ? ai.missing.filter((r) => g.stat('made:' + r).lt(ai.cost[r])) : []);
  // … ab Epoche 6 auch, was den sichtbaren, noch ungebauten Gebäuden der eigenen Epoche zum Bau fehlt (Stahl für
  // Papiermühle und Kohlemine); in Epoche 5 nicht, dort ließe das die Zimmerei laufen, deren Nägel das Eisen binden
  if (g.state.age >= 6)
    for (const n of content.nodes) {
      if ((n.stage ?? 1) !== 1 || g.isBuilt(n.id) || g.epochOf(n.id) !== g.state.age || !g.isVisible(n.id)) continue;
      const b = g.buyInfo(n.id).block;
      // nur Güter, die selbst erst ab Epoche 5 (bzw. der Vorepoche) hergestellt werden – Eisen zählt nicht, sonst
      // hält die Schmiede das Eisen in ihrem Nägel-Puffer fest und die Stahlschmiede wird nie gebaut
      if (b?.kind === 'res')
        for (const x of b.missing) {
          const from = Math.min(...g.makersOf(x).map((m) => g.epochOf(m.id)));
          if (from >= Math.max(5, g.state.age - 1)) tributeNew.add(x);
        }
    }
  // Rohstoffe, die viele Käufe blockieren und leer sind, nicht weiter verarbeiten lassen (Auslastung 0 %).
  const blocking: Record<string, number> = {};
  for (const n of content.nodes) {
    if (!g.isVisible(n.id)) continue;
    const b = g.buyInfo(n.id).block;
    if (b?.kind === 'res') for (const r of b.missing) blocking[r] = (blocking[r] ?? 0) + 1;
  }
  Object.entries(blocking)
    .filter(([r, c]) => c >= 5 && (g.net[r] ?? 0) <= 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .forEach(([r]) => missing.add(r));
  // Runde 3, Phase 6: Vorstufen fehlender Güter (Roheisen → Eisenbarren, Blei → Bleirohr) zählen mit – sonst pausiert
  // der Bot den Rennofen, weil er Holzkohle frisst, und die Eisenbarren für den Aufstieg kommen nie.
  const feeds = new Set<string>();
  let frontier = new Set<string>([...missing, ...ageMissing, ...tributeNew]);
  for (let depth = 0; depth < 2 && frontier.size; depth++) {
    const next = new Set<string>();
    for (const n of content.nodes) {
      if (!g.isBuilt(n.id)) continue;
      for (const e of n.effects) {
        if (e.type !== 'convert' || !Object.keys(e.output).some((r) => frontier.has(r))) continue;
        for (const r of Object.keys(convertInput(e, 1))) if (!feeds.has(r) && !missing.has(r)) (feeds.add(r), next.add(r));
      }
    }
    frontier = next;
  }
  for (const n of content.nodes) {
    const st = g.state.nodes[n.id];
    if (!st || st.level <= 0 || st.off) continue;
    const prod = n.effects.find((e) => e.type === 'convert' || e.type === 'produce');
    if (!prod) continue;
    // Verschleiß: Wird für den Betriebsstoff gespart, laufen die Glieder, die ihn verschleißen, nur mit 25 %.
    // Wer einen Engpass-Rohstoff herstellt, wird nie gedrosselt (z. B. die Schmelze, die Brennholz verschleißt).
    // Alle Erzeugnisse, bei Rezeptwahl aller Rezepte (Phase 4c: die Zeugschmiede macht auch die fehlende Spitzhacke)
    const outs = n.effects.flatMap((e) => (e.type === 'produce' ? [e.res] : e.type === 'convert' ? Object.keys(e.output) : []));
    const makesBlocking = outs.some((r) => (blocking[r] ?? 0) > 0 || missing.has(r));
    // Phase 4c: Verschleiß zählt das Werkzeug, das das Glied gerade nutzt (gewählt oder bestes vorhandenes)
    const tool = g.activeTool(n.id)?.res;
    // Gibt es ein anderes Werkzeug im Lager, wird nicht gedrosselt (die Automatik weicht darauf aus).
    const pe = g.mainEffect(n);
    const alt = !!pe && (pe.type === 'produce' || pe.type === 'convert') && !!pe.wear && wearOptions(pe.wear).some((o) => o.res !== tool && g.res(o.res).gte(1));
    const wearSave = !!tool && !alt && (saving.has(tool) || (blocking[tool] ?? 0) >= 3) && lacking(g, tool) && !makesBlocking;
    // Volles Lager und knapper Betriebsstoff: Das Glied ruht ganz (es würde nur Werkzeuge verschleißen).
    const outRes = prod.type === 'produce' ? prod.res : Object.keys(prod.output)[0];
    const outCap = g.cap(outRes);
    const idleWear = !!tool && !alt && lacking(g, tool) && !!outCap && g.res(outRes).gte(outCap.mul(0.9));
    if (prod.type !== 'convert') {
      const want = idleWear ? 0 : wearSave ? 0.25 : 1;
      if (g.load(n.id) !== want) g.setLoad(n.id, want);
      continue;
    }
    const conv = prod;
    const eatsMissing = Object.keys(convertInput(conv, st.tier)).some((r) => missing.has(r));
    // Wer etwas herstellt, das irgendeinen Kauf blockiert, läuft weiter (sonst verklemmt sich z. B. Bronze ↔ Werkzeuge).
    // Runde 3, Phase 2: … außer sein Eingang blockiert deutlich mehr Käufe als sein Erzeugnis (Steinmetz frisst den
    // ganzen Stein, den die halbe Jungsteinzeit braucht)
    const eatBlock = Math.max(0, ...Object.keys(convertInput(conv, st.tier)).filter((r) => missing.has(r)).map((r) => blocking[r] ?? 0));
    const makeBlock = Math.max(0, ...outs.map((r) => blocking[r] ?? 0));
    const makesMissing = (outs.some((r) => missing.has(r) || (blocking[r] ?? 0) > 0) && makeBlock * 2 >= eatBlock) || outs.some((r) => ageMissing.has(r) || feeds.has(r) || tributeNew.has(r));
    // Aufstieg wartet nur noch auf Rohstoffe: Wer sie verbraucht, pausiert (z. B. Gießerei frisst die Bronze für Epoche 3).
    const eatsAge = Object.keys(convertInput(conv, st.tier)).some((r) => ageMissing.has(r)) && !outs.some((r) => ageMissing.has(r));
    // Phase 4c: Wer nur auf Vorrat herstellt (alle Erzeugnisse aller Rezepte mindestens halb voll) und dabei einen
    // knappen Rohstoff verbraucht, ruht (z. B. die Werkbank, die sonst die Seile in volle Werkzeug-Lager dreht).
    const allConv = n.effects.filter((e): e is typeof conv => e.type === 'convert');
    const stocked = allConv.every((e) => Object.keys(e.output).every((r) => {
      const c = g.cap(r);
      return !!c && g.res(r).gte(c.mul(0.5)) && !(blocking[r] ?? 0);
    }));
    const eatsScarce = allConv.some((e) => Object.keys(convertInput(e, st.tier)).some((r) => (blocking[r] ?? 0) > 0 || lacking(g, r)));
    const shouldPause = (eatsMissing && !makesMissing) || eatsAge || (allConv.length > 1 && stocked && eatsScarce);
    const want = shouldPause || idleWear ? 0 : wearSave ? 0.25 : 1;
    if (g.load(n.id) !== want) g.setLoad(n.id, want);
  }
}

/** 0.9.12: Wie viele Hauptberufe fehlen noch für den nächsten Aufstieg (Meilenstein `mainJobs`)? */
function mainJobsNeeded(g: Game): number {
  const next = g.content.ages.find((a) => a.n === g.state.age + 1);
  const want = Math.max(0, ...(next?.milestone ?? []).map((c) => (typeof c === 'object' && c && 'mainJobs' in c ? c.mainJobs : 0)));
  return Math.max(0, want - g.state.residents.list.filter((r) => mainJob(r)).length);
}

/**
 * Ausbildung: je Denkschritt höchstens ein Soldat je Gebäude, nur aus Überschuss (Kosten ≤ 40 % des Vorrats, nichts
 * Gespartes). 'pro' bildet die stärkste verfügbare Einheit ausgerüstet aus, 'militia' die billigste einfach und füllt die
 * Bürgerwehr (Pause = leer bei 'pro').
 */
/**
 * Runde 3, Phase 6: Träger einteilen – so viele, wie die Gebäude brauchen (höchstens ein Fünftel der Bewohner), und
 * mindestens so viele, wie der nächste Aufstieg verlangt. Die übrige Zuteilung kennt den Trägerdienst nicht als Kette.
 */
function manageCarriers(g: Game) {
  const L = g.balance.logistics;
  if (!L || g.state.age < L.fromAge) return;
  const list = g.state.residents.list;
  const next = g.content.ages.find((a) => a.n === g.state.age + 1);
  let need = 0;
  for (const c of next?.milestone ?? []) if (typeof c === 'object' && 'carriers' in c) need = Math.max(need, c.carriers);
  const want = Math.max(need, Math.min(Math.ceil(g.logi.demand / L.perCarrier), Math.floor(list.length * 0.2)));
  for (const n of g.content.nodes) {
    if (!n.carriers || !g.isBuilt(n.id)) continue;
    const slots = slotsOf(g, n.id);
    let have = assignedTo(g, n.id).length;
    const target = Math.min(slots, want);
    for (let i = list.length - 1; i >= 0 && have < target; i--) {
      const r = list[i];
      if (r.at === n.id || r.fixed || isWounded(g, r)) continue;
      assign(g, r.id, n.id, true);
      have++;
    }
  }
}

/**
 * Runde 3, Phase 10: Teamjobs paarweise besetzen – ein Bewohner allein arbeitet dort nicht. Fehlt der Partner, kommt er
 * vom Ende der Liste (nicht vom Spieler eingeteilt); findet sich keiner, wird der Einzelne frei.
 */
function manageTeams(g: Game) {
  const list = g.state.residents.list;
  for (const n of g.content.nodes) {
    if (!n.team || !g.isActive(n.id) || g.load(n.id) <= 0) continue;
    const slots = slotsOf(g, n.id);
    let have = assignedTo(g, n.id).filter((r) => !isWounded(g, r)).length;
    for (let i = list.length - 1; i >= 0 && have < slots; i--) {
      const r = list[i];
      if (r.at === n.id || r.fixed || isWounded(g, r)) continue;
      const from = r.at ? g.nodeById.get(r.at) : undefined;
      if (from?.team || from?.carriers || from?.builders) continue;
      assign(g, r.id, n.id, true);
      have++;
    }
    if (have % 2 === 1) {
      const lone = assignedTo(g, n.id).find((r) => !isWounded(g, r));
      if (lone) assign(g, lone.id, null, false);
    }
  }
}

function manageDump(g: Game) {
  for (const [id, m] of Object.entries(g.machines)) {
    if (!g.canDump(id)) continue;
    const st = g.node(id);
    if (m.limit === 'byproduct' && !st.dump) g.setDump(id, true);
    else if (st.dump) {
      const bps = (g.recipesByNode.get(id) ?? []).flatMap((r) => Object.keys(r.byproducts));
      if (bps.every((r) => { const cap = g.cap(r); return !cap || g.res(r).lt(cap.mul(0.5)); })) g.setDump(id, false);
    }
  }
}

/** Runde 3, Phase 6: Wie viele Soldaten je Einheit fehlen dem nächsten Aufstieg noch (Meilenstein `soldiers` mit `unit`)? */
function milestoneUnits(g: Game): Map<string, number> {
  const out = new Map<string, number>();
  const next = g.content.ages.find((a) => a.n === g.state.age + 1);
  for (const c of next?.milestone ?? []) {
    if (typeof c !== 'object' || !('soldiers' in c) || !c.unit) continue;
    const have = (g.state.army.units[c.unit]?.plain ?? 0) + (g.state.army.units[c.unit]?.geared ?? 0);
    const queued = g.state.army.queue.filter((o) => o.unit === c.unit).reduce((s, o) => s + o.n, 0);
    if (have + queued < c.soldiers) out.set(c.unit, c.soldiers - have - queued);
  }
  return out;
}

function manageArmy(g: Game, mode: 'pro' | 'militia', saving: Set<string>) {
  const geared = mode === 'pro';
  const mNode = g.content.combat.militia?.node;
  // 0.9.12: Solange der nächste Aufstieg Hauptberufe verlangt, bleibt die Bürgerwehr auch bei 'militia' zu – wer dort
  // steht, lernt keinen Startberuf, und das Lernen dauert jetzt Stunden
  const closed = mode === 'pro' || mainJobsNeeded(g) > 0;
  if (mNode && g.isBuilt(mNode) && closed && g.load(mNode) !== 0) g.setLoad(mNode, 0);
  if (mNode && g.isBuilt(mNode) && !closed && g.load(mNode) === 0) g.setLoad(mNode, 1);
  // Miliz-Strategie: ein Viertel der Bewohner steht in der Bürgerwehr (die jüngsten, sie fehlen dafür in den Ketten)
  if (mNode && g.isBuilt(mNode) && !closed) {
    const list = g.state.residents.list;
    const target = Math.min(slotsOf(g, mNode), Math.floor(list.length * 0.25));
    let inM = assignedTo(g, mNode).length;
    for (let i = list.length - 1; i >= 0 && inM < target; i--) {
      const r = list[i];
      if (r.at === mNode || r.fixed || isWounded(g, r)) continue;
      assign(g, r.id, mNode, true);
      inM++;
    }
  }
  // Runde 3, Phase 6.3: Milizionäre befördern, sobald ein Rang möglich und die Nahrung übrig ist
  for (const r of g.state.residents.list) {
    const k = canRankUp(g, r) ? nextRank(g, r) : undefined;
    if (k && Object.entries(k.cost ?? {}).every(([res, v]) => !saving.has(res) && g.res(res).mul(0.4).gte(v))) rankUp(g, r.id);
  }
  const byBuilding = new Map<string, typeof g.content.combat.units>();
  for (const u of g.content.combat.units) {
    if (trainBlock(g, u.id, geared)?.kind === 'locked') continue;
    byBuilding.set(u.building, [...(byBuilding.get(u.building) ?? []), u]);
  }
  // Runde 3, Phase 6: Verlangt der nächste Aufstieg n Soldaten einer Einheit (10 Schwertkämpfer), bildet das Gebäude nur
  // noch diese aus – auch einfach statt ausgerüstet, und schon, wenn der Vorrat gerade reicht
  const want = milestoneUnits(g);
  for (const [b, list] of byBuilding) {
    // Runde 3, Phase 6.3: Gebäude voll → den schwächsten Soldaten befördern, wenn die neue Einheit gleich bezahlbar ist
    // (beim Meilenstein nur, wenn die Beförderung genau zur gesuchten Einheit führt)
    if (armyUsed(g, b) >= armyCap(g, b)) {
      const goal = list.find((u) => (want.get(u.id) ?? 0) > 0);
      const old = [...list].sort((x, y) => x.ring - y.ring).filter((u) => troopSize(g, u.id) > 0 && successor(g, u.id) && (!goal || successor(g, u.id)!.id === goal.id));
      let done = false;
      for (const u of old) {
        for (const gear of [true, false]) {
          if (promoteBlock(g, u.id, gear, 1)) continue;
          const cost = promoteCost(g, u, successor(g, u.id)!, gear);
          if (!goal && !Object.entries(cost).every(([r, v]) => !saving.has(r) && g.res(r).mul(0.4).gte(v))) continue;
          done = promoteUnits(g, u.id, gear, 1);
          if (done) break;
        }
        if (done) break;
      }
      if (done) continue;
    }
    const focus0 = list.some((u) => (want.get(u.id) ?? 0) > 0);
    if (!focus0 && armyUsed(g, b) >= armyCap(g, b)) continue;
    if (focus0 && armyUsed(g, b) >= armyCap(g, b)) {
      for (const u of list) if ((want.get(u.id) ?? 0) <= 0 && g.state.army.refill[u.id]) setRefill(g, u.id, null);
      // Gebäude voll (höchste Stufe der Epoche): den schwächsten Soldaten einer anderen Einheit entlassen – aber nur,
      // wenn die Meilenstein-Einheit gleich bezahlbar ist, sonst stünde der Platz leer
      const fu = list.find((u) => (want.get(u.id) ?? 0) > 0)!;
      const can = [true, false].some((gear) => Object.entries(soldierCost(g, fu, gear)).every(([r, v]) => g.res(r).gte(v)));
      const weakest = list.filter((u) => u.id !== fu.id && troop(g, u.id).plain + troop(g, u.id).geared > 0).sort((x, y) => x.ring - y.ring)[0];
      if (!can || !weakest) continue;
      dismiss(g, weakest.id, 1);
    }
    const focus = list.find((u) => (want.get(u.id) ?? 0) > 0);
    // … und bestellt Gefallene anderer Einheiten nicht nach, damit frei werdende Plätze an die Meilenstein-Einheit gehen
    if (focus) for (const u of list) if (u.id !== focus.id && g.state.army.refill[u.id]) setRefill(g, u.id, null);
    if (focus) {
      for (const gear of geared ? [true, false] : [false]) {
        const cost = soldierCost(g, focus, gear);
        if (Object.entries(cost).every(([r, v]) => g.res(r).gte(v)) && !trainBlock(g, focus.id, gear)) {
          train(g, focus.id, gear, 1);
          break;
        }
      }
      continue;
    }
    // pro: stärkste Einheit (höchster Ring); militia: billigste (niedrigster Ring)
    list.sort((x, y) => (geared ? y.ring - x.ring : x.ring - y.ring));
    for (const u of list) {
      const cost = soldierCost(g, u, geared);
      const spare = Object.entries(cost).every(([r, v]) => !saving.has(r) && g.res(r).mul(0.4).gte(v));
      if (spare && !trainBlock(g, u.id, geared)) {
        train(g, u.id, geared, 1);
        break;
      }
    }
  }
}

/**
 * Runde 3, Phase 3: Bewohner befördern, sobald es geht. Ziel ist ein Beruf, dessen Glieder gebaut sind; der Bewohner
 * übernimmt dort einen freien Platz oder tauscht mit einer schwächeren Kraft (Hilfskraft).
 */
function managePromotions(g: Game, mode: 'need' | 'line') {
  for (const r of g.state.residents.list) {
    if (isWounded(g, r)) continue;
    const opts = promotionsFor(g, r).filter((o) => g.content.nodes.some((n) => n.job === o.job && g.isBuilt(n.id) && g.load(n.id) > 0));
    if (!opts.length) continue;
    const weak = (job: string) => {
      const places = g.content.nodes.filter((n) => n.job === job && g.isBuilt(n.id) && g.load(n.id) > 0);
      let gap = 0;
      for (const n of places) {
        const here = assignedTo(g, n.id);
        gap += slotsOf(g, n.id) - here.length + here.filter((x) => jobLevel(g, x, job) < g.balance.residents.mainLevel - 1).length;
      }
      return gap;
    };
    const pick = mode === 'line' ? opts[0] : [...opts].sort((a, b) => weak(b.job) - weak(a.job))[0];
    if (!promote(g, r.id, pick.job)) continue;
    // an einen Arbeitsplatz des neuen Berufs: freier Platz, sonst Tausch mit der schwächsten Kraft
    const places = g.content.nodes.filter((n) => n.job === pick.job && g.isBuilt(n.id) && g.load(n.id) > 0);
    const free = places.find((n) => assignedTo(g, n.id).length < slotsOf(g, n.id));
    if (free) {
      assign(g, r.id, free.id, false);
      continue;
    }
    let worst: { id: number; lvl: number } | null = null;
    for (const n of places)
      for (const x of assignedTo(g, n.id)) {
        if (x.fixed || x.id === r.id) continue;
        const l = jobLevel(g, x, pick.job);
        if (!worst || l < worst.lvl) worst = { id: x.id, lvl: l };
      }
    if (worst && worst.lvl < jobLevel(g, r, pick.job) + 1) {
      const other = g.state.residents.list.find((x) => x.id === worst!.id)!;
      const mine = r.at;
      const theirs = other.at;
      other.at = mine;
      r.at = theirs;
      g.markDirty();
    }
  }
}

/** Nach einer Niederlage: dieselbe Welle erst wieder, wenn das Dorf spürbar stärker ist (Runde 3, Phase 2). */
const lostAt = new WeakMap<Game, { wave: number; levels: number }>();

/** Runde 3, Phase 8: Reparaturen ab 20 % Schaden (stärkster zuerst), dann je Turmplatz die gewählte Spezialisierung. */
function manageFort(g: Game, pick: number, saving: Set<string>) {
  for (const d of g.damaged()) {
    if (d.dmg < 0.2) break;
    const info = g.repairInfo(d.id);
    if (info?.ok) g.repair(d.id);
  }
  for (const n of g.slotNodes()) {
    if (g.node(n.id).level < 3 || g.slotSpec(n.id) || g.state.fort.slots[n.id]?.spec) continue;
    const specs = (g.slotType(n.id)?.specs ?? []).filter((x) => x.minLevel <= g.node(n.id).level);
    const want = specs[Math.min(pick, specs.length - 1)];
    if (!want) continue;
    const info = g.specInfo(n.id, want.id);
    if (info.ok && !Object.keys(info.cost).some((r) => saving.has(r))) g.buySpec(n.id, want.id);
  }
}

function playWaves(g: Game) {
  const w = g.state.waves;
  if (w.battle) {
    for (const n of g.content.nodes) if (n.ability && g.node(n.id).level > 0) g.activateAbility(n.id);
    return;
  }
  // Runde 3, Phase 9: gefundene Edelsteine sofort in freie Sockel setzen (wertvollster zuerst)
  const h = g.state.hero;
  if (h.gems.length)
    for (const base of g.socketParts()) {
      while (h.gems.length && (h.sockets[base]?.length ?? 0) < g.socketCount(base)) {
        const best = h.gems.reduce((bi, x, i) => (x.value > h.gems[bi].value ? i : bi), 0);
        if (!g.socketGem(base, best)) break;
      }
    }
  const last = w.last;
  if (last && !last.won && lostAt.get(g)?.wave !== last.wave) lostAt.set(g, { wave: last.wave, levels: g.totalLevels });
  const lost = lostAt.get(g);
  if (lost && lost.wave === w.next && g.totalLevels < lost.levels + 15) return;
  if (!g.state.flags.waveSeen || g.state.time < w.restUntil) return;
  const p = g.predictWave();
  if (p.won && p.wallLeft > 0.15) g.startWave();
}

function doResearch(g: Game, saving: Set<string>, wanted: Set<string>) {
  const rs = g.state.research;
  if (rs.queue.length >= g.balance.researchQueue) return;
  const need = new Set<string>();
  const add = (id: string) => {
    if (g.isResearched(id) || need.has(id)) return;
    need.add(id);
    for (const q of g.researchById.get(id)?.requires ?? []) add(q);
  };
  for (const q of wanted) add(q);
  const open = g.content.research.filter((r) => g.researchInfo(r.id).ok && !rs.queue.includes(r.id));
  // Runde 3, Phase 4: Meilenstein „Forschungs-Level“ offen → das billigste Level (auch ein weiteres Level)
  const ms = (g.nextAge()?.milestone ?? []).some((c) => typeof c === 'object' && 'researchLevels' in c && !g.check(c));
  // Hürden-Forschung zuerst (billigste zuerst), sonst die billigste überhaupt; weitere Level erst, wenn Neues fehlt.
  const cost = (r: { id: string }) => g.researchCost(r.id).toNumber();
  const byCost = (a: { id: string }, b: { id: string }) => cost(a) - cost(b);
  const fresh = open.filter((r) => !g.isResearched(r.id));
  const pick =
    open.filter((r) => need.has(r.id)).sort(byCost)[0] ??
    (ms ? open.sort(byCost)[0] : undefined) ??
    (saving.has('knowledge') || need.size > 0 ? undefined : (fresh.length ? fresh : open).sort(byCost)[0]);
  if (pick) g.queueResearch(pick.id);
}

interface Goals {
  /** Forschungen, die eine Hürde oder der Aufstieg verlangt. */
  research: Set<string>;
  /** Knoten, deren Level eine Hürde verlangt. */
  nodes: Set<string>;
  /** Verlangte Bewohnerzahl (0 = keine). */
  residents: number;
}

/**
 * Hürden auswerten: Welche Bedingungen fehlen für den Aufstieg und für gesperrte Käufe sichtbarer Knoten?
 * Daraus werden Ziele (Forschung starten, Knoten leveln, Bewohner aufnehmen). Nebenbei wird mitgeschrieben,
 * wie lange jede Hürde blockiert hat.
 */
function gateGoals(g: Game, ageReqs: ReqItem[], report: BotReport, dt: number): Goals {
  const goals: Goals = { research: new Set(), nodes: new Set(), residents: 0 };
  const seen = new Set<string>();
  const visit = (items: ReqItem[], count: boolean) => {
    for (const it of items) {
      if (it.ok) continue;
      if (it.kind === 'any') {
        // „eins davon“ / „mindestens n davon“: die ersten fehlenden verfolgen
        visit(it.items.filter((x) => !x.ok).slice(0, Math.max(1, it.need ?? 1)), count);
        continue;
      }
      take(it.cond, count);
    }
  };
  const take = (c: Cond, count: boolean) => {
    const key = JSON.stringify(c);
    if (count && !seen.has(key)) {
      seen.add(key);
      report.gateBlock[key] = (report.gateBlock[key] ?? 0) + dt;
    }
    if (c === true) return;
    if ('flag' in c && c.flag.startsWith('research:')) goals.research.add(c.flag.slice(9));
    else if ('node' in c) goals.nodes.add(c.node);
    else if ('residents' in c) goals.residents = Math.max(goals.residents, c.residents);
    // Runde 3, Phase 5: Meilenstein „Gebäude mit Energie“ → Hersteller der Energie-Einheiten (Ochsenzucht) bauen;
    // „n hergestellt“ (z. B. haltbare Nahrung) → Hersteller des Guts bzw. eines Guts der Gruppe
    else if ('energized' in c)
      for (const e of g.content.energy ?? []) {
        if (c.kind && c.kind !== e.id) continue;
        if (e.res) wantMaker(g, e.res, goals);
      }
    // Runde 3, Phase 6: Meilenstein „n Soldaten“ → Einheit (bzw. ihren Knoten) freischalten; „n Träger“ → Trägerdienst
    else if ('soldiers' in c) {
      if (c.unit) goals.nodes.add(`u_${c.unit}`);
      // Runde 3, Phase 10: Klasse (z. B. Reiterei) → stärkste sichtbare Einheit der Klasse
      if (c.cls) {
        const us = g.content.combat.units.filter((x) => x.cls === c.cls && x.ring <= g.state.age && x.node && g.isVisible(x.node));
        const best = us.sort((a, b) => b.ring - a.ring)[0];
        if (best?.node) goals.nodes.add(best.node);
      }
      // Gebäude voll: nächste Stufe des Ausbildungsgebäudes bauen (mehr Plätze)
      const u = g.content.combat.units.find((x) => x.id === c.unit);
      const b = u?.building;
      if (b && armyUsed(g, b) >= armyCap(g, b)) {
        // laufende Stufe weiter ausbauen (Plätze wachsen je Level), danach die nächste Stufe
        goals.nodes.add(g.stageNow(b).id);
        const next = g.content.nodes.find((n) => (n.base ?? n.id) === b && !g.isBuilt(n.id) && g.isVisible(n.id));
        if (next) goals.nodes.add(next.id);
      }
    } else if ('carriers' in c) {
      for (const n of g.content.nodes) if (n.carriers && (n.stage ?? 1) === 1) goals.nodes.add(n.id);
    } else if ('teams' in c) {
      // Runde 3, Phase 10: Teamjob-Gebäude bauen (die Automatik besetzt die Plätze paarweise)
      for (const n of g.content.nodes) if (n.team && (n.stage ?? 1) === 1 && g.isVisible(n.id)) goals.nodes.add(n.id);
    } else if ('stat' in c) {
      const m = /^made:(.+)$/.exec(c.stat);
      if (m) for (const r of g.content.resources.filter((x) => x.id === m[1] || x.group === m[1])) wantMaker(g, r.id, goals);
    }
  };
  visit(ageReqs, true);
  for (const n of g.content.nodes) {
    if (!g.isVisible(n.id) || g.isLegacy(n.id)) continue;
    const info = g.buyInfo(n.id);
    if (info.block?.kind === 'gate') visit(info.block.items, true);
  }
  // Runde 3, Phase 2.9: Lager werden über einen Punkt im Forschungszweig Lagerung frei – erforschen, sobald ein Gut
  // der Lagergruppe im Dorf liegt (sonst sieht der Bot das Lager nie)
  for (const n of g.content.nodes) {
    if ((n.stage ?? 1) !== 1 || !n.unlock) continue;
    const st = n.effects.find((e) => e.type === 'storage');
    if (!st || st.type !== 'storage' || g.isVisible(n.id)) continue;
    const q = researchIn(n.unlock);
    if (!q || g.isResearched(q)) continue;
    // erst, wenn ein Gut der Gruppe zur Hälfte voll ist – vorher braucht niemand das Lager
    if (g.content.resources.some((r) => r.storage === st.group && g.cap(r.id) !== null && g.res(r.id).gte(g.cap(r.id)!.mul(0.5)))) goals.research.add(q);
  }
  // Runde 3, Phase 4: Tribut-Güter ohne gebauten Hersteller – fehlt dem Hersteller (oder seiner Kategorie) eine
  // Forschung zur Freischaltung, wird sie zum Ziel (z. B. „Töpfern“ für die Tongefäße)
  const ai = g.ageInfo();
  if (ai.def && !ai.locked)
    for (const r of ai.missing) {
      const makers = g.makersOf(r).filter((n) => (n.stage ?? 1) === 1);
      if (makers.some((n) => g.isBuilt(n.id))) continue;
      // Runde 3, Phase 5: über wantMaker – folgt auch Zwischengütern und „n X hergestellt“ (Bronze → Zinn → Kupfer)
      wantMaker(g, r, goals);
    }
  // Runde 3, Phase 10: Ab Epoche 5 Energie-Bauten (Windmühle, Hammerwerk, Pumpwerk) anstreben, sobald ein Gebäude
  // läuft, das sie antreiben – Forschung der Kategorie, dann den Bau selbst
  if (g.state.age >= 5)
    for (const cat of g.content.categories) {
      if (!cat.energy) continue;
      const kind = cat.energy;
      if (!g.content.nodes.some((n) => n.energy?.[kind] && g.isBuilt(n.id))) continue;
      const q = researchIn(cat.unlock ?? true);
      if (q && !g.isResearched(q)) {
        goals.research.add(q);
        continue;
      }
      for (const n of g.content.nodes)
        if (n.category === cat.id && (n.stage ?? 1) === 1 && !g.isBuilt(n.id) && g.isVisible(n.id)) goals.nodes.add(n.id);
    }
  // Knoten-Ziele, die selbst gesperrt sind, ziehen ihre eigenen Hürden nach
  for (let i = 0; i < 3; i++)
    for (const id of [...goals.nodes]) {
      const info = g.buyInfo(id);
      if (info.block?.kind === 'gate') visit(info.block.items, false);
    }
  return goals;
}

/**
 * Runde 3, Phase 5: Hersteller eines Guts zum Ziel machen – ist keiner gebaut, die Forschung, die ihn (oder seine
 * Kategorie) freischaltet, sonst den sichtbaren Hersteller selbst. Läuft schon einer, wird er gelevelt.
 */
function wantMaker(g: Game, r: string, goals: Goals, depth = 0) {
  const makers = g.makersOf(r).filter((n) => (n.stage ?? 1) === 1 && g.epochOf(n.id) <= g.state.age);
  const built = makers.filter((n) => g.isBuilt(n.id));
  if (built.length) {
    const cur = g.stageNow(built[0].id);
    if (!['max', 'age', 'hidden'].includes(g.buyInfo(cur.id).block?.kind ?? '')) goals.nodes.add(cur.id);
    return;
  }
  for (const n of makers) {
    const q = (n.unlock && researchIn(n.unlock)) || researchIn(g.catById.get(n.category)?.unlock ?? true);
    if (q && !g.isResearched(q)) goals.research.add(q);
    else if (g.isVisible(n.id)) goals.nodes.add(n.id);
    // Noch verborgen, weil erst „n X hergestellt“ sein muss (Schmelze braucht Zinn): Hersteller von X verfolgen
    else if (n.unlock && depth < 3) for (const x of madeIn(n.unlock)) wantMaker(g, x, goals, depth + 1);
    // Hersteller hängt an einem Zwischengut (Pökelei braucht Salz): dessen Hersteller ebenfalls
    for (const e of n.effects)
      if (e.type === 'convert' && depth < 3) for (const inp of Object.keys(e.input)) if (!g.makersOf(inp).some((x) => g.isBuilt(x.id))) wantMaker(g, inp, goals, depth + 1);
  }
}

/** Erste Forschung in einer Bedingung (direkt oder in „alle“), sonst null. */
/** Güter aus „n X hergestellt“-Bedingungen (direkt oder in „alle“). */
function madeIn(c: Cond): string[] {
  if (typeof c !== 'object') return [];
  if ('stat' in c) {
    const m = /^made:(.+)$/.exec(c.stat);
    return m ? [m[1]] : [];
  }
  if ('all' in c) return c.all.flatMap(madeIn);
  return [];
}

function researchIn(c: Cond): string | null {
  if (typeof c !== 'object') return null;
  if ('flag' in c) return c.flag.startsWith('research:') ? c.flag.slice(9) : null;
  if ('all' in c) for (const x of c.all) { const r = researchIn(x); if (r) return r; }
  return null;
}

/** Maschine einer Ketten-Kategorie (Hersteller oder Verarbeiter), kein Lager oder Bonus. */
function isChainMachine(g: Game, n: NodeDef): boolean {
  return g.catById.get(n.category)?.layout === 'chain' && n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}

/**
 * Bewertung des nächsten Bewohners (kleiner = eher kaufen) oder null, wenn er nicht in Frage kommt:
 * nur bei leeren Arbeitsplätzen, bezahlbar, ohne gespartes Material anzugreifen. Fehlt Platz, wird das Wohnhaus gebaut.
 * Ein Bewohner hebt ein Glied von „ohne Bewohner“ auf volle Leistung – so viel wie ein neues Glied, daher Faktor 0,3.
 */
function residentOption(g: Game, saving: Set<string>, keep: Record<string, number> | null, wantCount = 0): number | null {
  const idle = g.state.residents.list.filter((r) => r.at === null && !isWounded(g, r)).length;
  const wanted = g.state.residents.list.length < wantCount;
  if (openSlots(g).length <= idle && !wanted) return null;
  const cost = residentCost(g);
  if (!wanted && Object.keys(cost).some((r) => saving.has(r))) return null;
  if (keep && !Object.entries(cost).every(([r, v]) => keep[r] === undefined || g.res(r).sub(v).gte(keep[r]))) return null;
  const block = residentBlock(g);
  if (block?.kind === 'cap') {
    const h = g.buyInfo('house');
    if (h.ok && !Object.keys(h.cost).some((r) => saving.has(r))) g.buy('house');
    return null;
  }
  if (block) return null;
  return priceScore(g, cost) * 0.3;
}

/**
 * „Jede Minute etwas Neues“ (Runde 3, UMBAU-PLAN 3): Zeitpunkte mit einer Neuigkeit – neuer Knoten (entdeckt oder
 * gekauft), Level-Aufstieg, neues Gut, Epochen-Aufstieg (später auch Beförderung). Liefert die längste Strecke ohne
 * Neuigkeit bis `until` (Sekunden) mit Beginn.
 */
export function noveltyGap(report: BotReport, until: number, residents = true): { from: number; length: number } {
  const times = [
    0,
    ...report.buyLog.map((b) => b.t),
    ...Object.values(report.firstMade),
    ...report.milestones
      .filter((m) => m.text.startsWith('entdeckt:') || (residents && (m.text.startsWith('befördert:') || m.text.startsWith('Hauptberuf:'))))
      .map((m) => m.t),
    ...report.ages.map((a) => a.t),
  ]
    .filter((t) => t <= until)
    .sort((a, b) => a - b);
  times.push(until);
  let best = { from: 0, length: 0 };
  for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] > best.length) best = { from: times[i - 1], length: times[i] - times[i - 1] };
  return best;
}
