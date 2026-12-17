import type { Balance } from '../engine/types';

/** Zentrale Balancing-Konstanten. Inhalte (Kosten, Raten) liegen in den jeweiligen Datendateien. */
export const balance: Balance = {
  /**
   * Level wirken multiplikativ: Level 1–5 = ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6.
   * Neue Stufe: Level 1 = ×3 auf Level 5 der vorigen Stufe (also ×13,8 je Stufe).
   */
  levelMults: [1, 1.5, 2.2, 3.2, 4.6],
  tierStep: 3,
  /** Für „+X je Level“-Effekte (linear) bleibt der alte Stufenfaktor. */
  linearTierFactor: 2.5,
  /** Auslastungsregler je Kettenglied. */
  loadSteps: [0, 0.25, 0.5, 0.75, 1],
  /** Jedes Glied liefert bei gleichem Level mindestens 120 % dessen, was das nächste verbraucht. */
  chainSurplus: 1.2,
  /**
   * Level n = n Ressourcen (Runde 3, PK 0.6): Level 1 kostet ein Gut, Level 5 fünf verschiedene. Ergeben Grundkosten
   * und Leiter eines Knotens weniger als 5 Güter, wird mit Gütern seiner Epoche aufgefüllt – bevorzugt aus anderen
   * Ästen (Menge = share × Durchschnitt der Grundkosten). Ersetzt die alten Zusätze `levelExtras.perAge` und `cost.second`.
   */
  /** Runde 3, Phase 2.9: Stufe II Level 1 kostet zwei Güter, Stufe III drei … (höchstens fünf). */
  stageExtraGoods: 1,
  levelFill: {
    share: 0.4,
    perAge: {
      1: ['logs', 'stone', 'food', 'fibers', 'bark', 'fur', 'bones', 'ropes', 'stoneaxe', 'knowledge'],
      2: ['planks', 'blocks', 'coal', 'ropes', 'stoneaxe', 'food', 'knowledge'],
      3: ['bronze', 'cloth', 'leather', 'plates', 'chisel', 'wool', 'salt', 'linen'],
      // Runde 3, Phase 6: Nägel und Brot (PK 0.6: Level 4 vieler Gebäude verlangt Brot)
      4: ['iron', 'nails', 'bread', 'coins', 'marble', 'faith', 'saw', 'culture'],
      // Runde 3, Phase 10: Balken, Tuch, Mörtel und Stahlwerkzeug (PK Epoche 5), Bücher, Glas, Steinkohle (Epoche 6)
      5: ['steel', 'beams', 'culture', 'faith', 'fulledcloth', 'mortar', 'steeltool', 'marble', 'coins'],
      6: ['books', 'glass', 'hardcoal', 'gunpowder', 'paper', 'castiron', 'steel', 'culture'],
      7: ['goods', 'steam', 'books', 'steel', 'gunpowder'],
      8: ['fuel', 'power', 'goods', 'oil', 'books'],
      9: ['chips', 'silicon', 'fuel', 'power', 'goods'],
    },
  },
  /**
   * Offline arbeitet das Dorf nur mit einem Teil der Leistung. Runde 3, Phase 1: die alte Tabelle (Steinzeit 20 % …
   * Zukunft 100 %) auf 10 Epochen gestreckt; die neuen Werte (15 % … 50 %, Rückgang nach 2 h) kommen in Phase 2.
   */
  // Runde 3, Phase 2 (Plan 2.7): Urzeit 15 %, je Epoche +5 %, höchstens 50 %; nach 2 h nur noch die Hälfte (offlineDecay)
  offlineEfficiency: [0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.5, 0.5],
  offlineDecay: { afterHours: 2, factor: 0.5 },
  /**
   * Lebensraum (Runde 3, Phase 2): Ein kleiner Wald bremst Jäger und Sammler um Bremse × (1 − Füllstand des Waldes),
   * je Epoche: Urzeit höchstens 25 %, ab der Jungsteinzeit voll.
   */
  habitatBrake: [0.25, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  /**
   * Wellen (Runde 3, Phase 2): getrennt Wachstum je Welle und Sprung je Epoche, flacher als die alten ×1,15 je Welle.
   * Gegnerklassen je Welle nach AS B.7: Epoche 1–2 eine, 3–4 zwei, ab 5 drei.
   */
  // Runde 3, Phase 4: 1,10 → 1,055, damit das Wellenziel 60 (Aufstieg in die Bronzezeit, Plan 2.4) erreichbar ist (Sim: mit
  // 1,10 blieb der Bot bei Welle 39; mit 1,06 Welle 60 nach 3 h 20 – 4 h 06, mit 1,055 etwa gleichzeitig mit dem Tribut).
  // Die Härte kommt aus neuen Gegnertypen (Phase 7).
  waveGrowth: 1.055,
  waveAgeJump: 1.5,
  // Runde 3, Phase 7 (SPIELDESIGN 14): ab Epoche 4 flacher – je Epoche mehr Wellen bis zum Ziel (E4: 80, E5: 100 …),
  // die Härte kommt aus neuen Gegnerarten, Rüstungen und Eigenschaften. Bronzezeit 1,045: die Kettenrüstung der
  // Bronzekrieger halbiert Stich – mit 1,055 kam die Eisenzeit 3 h später (Sim 21 h statt 18 h)
  waveGrowthAge: { 3: 1.045, 4: 1.035, 6: 1.03 },
  waveClasses: { 1: 1, 3: 2, 5: 3 },
  /** Nahrung pro Haus (Runde 3, Phase 2 vorbereitet, Plan 2.2): Verbrauch je Wohnhaus und Minute – noch 0 = aus. */
  foodPerHouse: 0,
  /** Lager wachsen je Stufe so stark wie die Kosten (×16), damit höhere Stufen bezahlbar bleiben. */
  storageTierFactor: 16,
  /** Lager wachsen je Level ×2,6 – etwas steiler als die Levelkosten (×2,2 bzw. ×2,5), damit Level 5 ins Lager passt. */
  storageLevelMult: 2.6,
  // Runde 3, Phase 4 (Plan 2.5): 1 aktive Forschung + 1 wartende (die KI der Epoche 9 bringt später einen dritten Platz)
  researchQueue: 2,
  /**
   * Runde 3, Phase 4: levelbare Forschung. Level L kostet Wissen × 1,8^(L−1) und dauert Zeit × 1,6^(L−1); alle Zeiten ×2
   * (Spieltest 0.8.0: Forschung zu schnell). Jedes weitere Level gibt +25 % des Grundwerts (+10 % → +12,5 % → +15 % …);
   * Forschungen ohne Stat-Effekt geben je weiterem Level +2 % Forschungstempo.
   */
  research: {
    maxLevel: 5, costGrowth: 1.8, timeGrowth: 1.6, timeMult: 2, perLevel: 0.25,
    // Runde 3, Phase 10 (PK Epoche 6): ab der Renaissance kostet jede Forschung auch Bücher – base × perRing^(Ring − 5)
    books: { fromAge: 6, base: 2, perRing: 1.6 },
    fallback: [{ type: 'stat', key: 'research%', amount: 0.02 }],
  },
  /**
   * Vermächtnis-Punkte = ageBase × (Zeitalter − minAge + 1)^agePow + beste Welle × perWave + Level / perLevels
   * (abgerundet). Ab Zeitalter 4.
   */
  prestige: { minAge: 4, realm: 'legacy', resource: 'legacy', ageBase: 15, agePow: 2, perWave: 0.5, perLevels: 15 },
  /**
   * Kosten: Basis × 2,2^(L − 1) × 16^(T − 1). Je Level steigen die Kosten deutlich stärker als der Ertrag (×1,45),
   * damit jedes weitere Level länger zum Ansparen braucht. Je Stufe stärker als der Ertrag (×13,8).
   */
  costLevelMult: 2.0,
  /** Verarbeiter: Levelkosten steigen stärker als bei Sammlern. (Verflechtung: 2,2 → 2,0 und 2,5 → 2,2) */
  costLevelMultProcessor: 2.2,
  costTierMult: 16,
  /**
   * Kosten nach Position in der Kette: Jedes Verarbeitungsglied kostet ×costPerChainStep gegenüber dem Glied, dessen
   * Produkt es verbraucht (Bauen und jedes Level). Anfangsglieder (Gewinnung, auch der Holzfäller, der Stämme aus dem
   * Wald holt) zählen 0 Schritte. Beispiel Holz: Förster ×1, Holzfäller ×1, Sägewerk ×1,8 (54 statt 30 Stämme),
   * Plattenwerk ×3,24. Gewünscht war etwa ×2; 1,8 hält Zeitalter 2 in der Sim unter 30 min (ENTSCHEIDUNGEN.md).
   */
  costPerChainStep: 1.8,
  /** Menge der Leiter-Güter (VERFLECHTUNG.md 4): aus „+L2“ 30 %, „+L4“ 40 %, „+L5“ 50 % des Durchschnitts der Grundkosten. */
  ladderShares: { 2: 0.3, 3: 0.35, 4: 0.4, 5: 0.5 },
  /** Verschleiß: Fehlt der Betriebsstoff, arbeitet das Glied mit 25 % Leistung (Runde 3, PK 0.3; vorher 50 %). */
  wearMissing: 0.25,
  /** Runde 3, Phase 2.5: Abklingzeit der Helden-Fähigkeiten = Datenwert × diesem Faktor (grob angehoben, Feinschliff Phase 9). */
  abilityCooldownMult: 4,
  /**
   * Puffer je Gebäude (Runde 3, Plan 2.4): Eingangs- und Ausgangspuffer je Gut = 15 % der Lagergrenze. Güter ohne
   * Grenze (Wissen, Glaube …) puffern den Bedarf für 10 s. Über den laufenden Bedarf hinaus füllt sich der Eingang mit
   * einer Zeitkonstante von 20 s auf, damit ein neues Gebäude das Lager nicht auf einen Schlag leert.
   */
  bufferShare: 0.15,
  bufferUncappedSec: 10,
  bufferFillSec: 20,
  /**
   * Nebenprodukte blockieren ab Epoche 4 (PK 0.4, Runde 3, Phase 6): Rezepte der Eisenzeit und später stehen, wenn ihr
   * Nebenprodukt nicht mehr ins Lager passt. Ältere Gebäude (Rinde, Asche der Köhlerei, Schlacke der Bronze) verfallen
   * weiter. Wer das Nebenprodukt auf die Halde kippt, arbeitet mit 75 % (`dumpSpeed`).
   */
  byproductBlockAge: 4,
  dumpSpeed: 0.75,
  /**
   * Logistik (Runde 3, Phase 6, UMBAU-PLAN 2.4): Gebäude ab der Eisenzeit liefern ohne Träger 70 %. Ein Träger versorgt
   * zwei Gebäude (× Fähigkeit), ein Karren verdoppelt einen Träger und hält eine Stunde im Einsatz. Je Straße +0,5 %
   * Tragkraft, höchstens +50 %; Straßen verfallen um 0,5 % je Minute (Halbwertszeit gut 2 h).
   */
  logistics: {
    fromAge: 4, without: 0.7, perCarrier: 2, cart: 'cart', cartLifeMin: 60,
    road: 'road', roadPer: 0.005, roadCap: 0.5, roadDecayPerMin: 0.005,
  },
  /** Wellenziele je Aufstieg in Epoche n (Plan 2.4): seit Phase 4 eine der drei Aufstiegs-Bedingungen (ages.ts `wave`). */
  ageWaveTargets: { 2: 20, 3: 60, 4: 120, 5: 200, 6: 300, 7: 420, 8: 560, 9: 720, 10: 900 },
  /** Verschleiß-Abstand ×2 gegenüber VERFLECHTUNG.md 4: sonst fraßen die Glieder alle Werkzeuge der Bronzezeit (Sim). */
  wearPerMult: 2,
  // Werkbank & Co. in der Automatik: Vorrat je Werkzeug mindestens 30, sonst nächste Kosten + 5 min Verschleiß (Phase 4c)
  recipeStock: 30,
  recipeWearMin: 5,
  maxLevel: 5,
  /** Grenze für Offline-Zeit (über Knoten erweiterbar). */
  offlineHours: 8,
  /**
   * Runde 3, Phase 6.1: Offline-Nachrechnung in großen Schritten (s), nie über das Ende eines Baus hinweg (aber mindestens
   * `minStep`); im Kampf kleine Schritte. Entdeckungen nur alle `discoverSec` s prüfen, Rezept-Bedarf und Gelerntes nur
   * alle `refreshSec` s auffrischen. Ziel: 8 h in ≤ 1 s auf dem Handy (am Mac ≤ 0,25 s).
   */
  offlineCalc: { step: 10, stepLate: 30, minStep: 1, battleStep: 1, discoverSec: 600, refreshSec: 600 },
  tierAgeCap: 9,
  saveIntervalSec: 10,
  rateSmoothingSec: 3,
  /**
   * Gilden (Phase 4): Jedes Kettenglied hat je Stufe einen Arbeitsplatz. Ein Bewohner dort leistet Beruf × Fähigkeit
   * (Anfänger ×1, also wie bisher), ein leerer Platz nur `unstaffed`. Der erste Bewohner ist gratis, jeder weitere
   * kostet ×costGrowth mehr (Nahrung, sobald es Stoff gibt auch Stoff). Kein Unterhalt.
   */
  residents: {
    baseCap: 3,
    // Runde 3, Phase 2.6 (Spieltest 0.8.0): Statt ×1,6 je Bewohner (Bewohner 35 ≈ 87 Mio Nahrung, kein Lager reicht)
    // steigen die Kosten auf Marken zu: Der letzte Bewohner, den ein Aufstieg verlangt (ages.ts: 7, 8, 20, 35), kostet
    // `anchor` × die Lagergrenze seiner Epoche – man lässt die Lager fast volllaufen. Grundpreis: Bewohner 2 = 10 Nahrung.
    cost: { food: 10 },
    // Hotfix 0.9.9 (Spieltest: 35 leere Plätze, Bewohner 8 kostete 12 000 Nahrung bei 7 000 Lager): Bezug eine Lager-Stufe
    // tiefer (`storeRefStageLag`), Anteil kleiner, Marken weiter auseinander (ages.ts: 10, 20, 32, 45) und nie mehr als
    // `capShare` des jetzigen Lagers
    anchor: { 1: 0.5, 2: 0.6, 3: 0.35, 4: 0.35, 5: 0.35, 6: 0.35, 7: 0.35, 8: 0.35, 9: 0.35, 10: 0.35 },
    // Ab dem 10. Bewohner ein Bett (Bretter), Stoff sobald es Stoff gibt, ab dem 30. Werkzeuge (Steinhammer) – je mit Anker.
    // Werkzeuge entstehen einzeln am Werkplatz (2/min): ihr Anker ist kleiner, sonst dauert das Volllaufen Tage.
    extraCost: [
      { from: 10, cost: { planks: 3 } },
      { from: 2, cost: { cloth: 3 }, made: true },
      { from: 30, cost: { stonehammer: 2 }, anchor: { 4: 0.05 } },
    ],
    storeRefLevel: 1,
    storeRefStageLag: 1,
    capShare: 0.6,
    // 0.9.10 (Spieler): höchstens 3 Bewohner zum Höchstpreis, dann ein Lager ausbauen
    capBuys: 3,
    // Epochen ohne Bewohner-Bedingung im Aufstieg (ab E5): Marken bis über die höchste Bewohnergrenze hinaus
    marks: { 5: 60, 6: 78, 7: 100, 8: 128, 9: 158, 10: 190 },
    slotsPerTier: 1,
    // Runde 3, Phase 2 (Plan 2.7): leere Plätze nur noch 15 % (statt 65 %), die Startberufe Jäger, Sammler und Holzfäller 50 %
    unstaffed: 0.15,
    // Runde 3, Phase 3: je Glied (früher je Beruf Jäger, Sammler, Holzfäller – dieselben Glieder wie vorher)
    unstaffedNodes: { hunter: 0.5, gatherer: 0.5, lumberjack: 0.5, forester: 0.5, stonecollector: 0.5, reedcutter: 0.5, well: 0.5, claypit: 0.5 },
    // Runde 3, Phase 3: Bewohner-Level 1–5 je Tätigkeit (statt stetiger Kurve bis ×1,8). Arbeitsminuten für Level 2–5,
    // Leistung je Level. Level 4 = Hauptberuf (danach andere Tätigkeiten nur bis Level 3); fremde Berufe (nicht in der
    // eigenen Linie, kein Quereinstieg) nur Level 1 = Hilfskraft.
    // 0.9.11 (Spieler: „lernen viel zu schnell“): 12/35/75/180. 0.9.12 (Spieler: langsamer; Mittelweg, weil 1 h/10 h die
    // Urzeit auf 3 h streckte und Stillstände brachte): 30 min / 75 min / 2,5 h / 5 h Arbeit. Alte Erfahrung wird beim
    // Laden umgerechnet (gleiches Level, gleicher Fortschritt).
    // Runde 3, Phase 6.3 (Spieltest 0.10.0: „viel zu schnell auf Level 5“): Level 5 eher am Ende der Epoche – 10 h statt
    // 5 h. Level 2–4 bleiben: Aufstiege verlangen Hauptberufe (Level 4); mit 2 h 50 kam die Jungsteinzeit 30 min später
    // und der Miliz-Bot stand bis zu 7 min still.
    levelMin: [30, 75, 150, 600],
    levelMult: [1, 1.05, 1.13, 1.27, 1.5],
    mainLevel: 4,
    sideCap: 3,
    outsideCap: 1,
    learnRefreshSec: 15,
    woundSec: 300,
    woundShareLose: 0.25,
    woundWallBelow: 0.5,
    seed: 20260603,
  },
  /**
   * Militär (Phase 5): Soldaten werden ausgebildet (Zeit, Warteschlange), kosten Nahrung (ab der Eisenzeit dazu Stoff)
   * und auf Wunsch Ausrüstung. Ausgerüstete sind stärker, brauchen länger und sterben seltener. Kein Unterhalt.
   * Verluste: verlorener Lebens-Anteil der Armee × deathShare; das Krankenhaus rettet einen Teil (`army.save%`).
   */
  army: {
    gearAtk: 1.5,
    gearDef: 1.6,
    gearHp: 1.4,
    gearTime: 1.5,
    deathShare: 0.5,
    gearDeath: 0.6,
    saveCap: 0.5,
    militiaXpPerWave: 3,
    // Runde 3, Phase 6.3 (Spieltest 0.10.0): Ränge der Miliz – Erfahrung aus mitgekämpften Wellen, der Spieler befördert.
    // Kleine Boni (+5 … +25 % Angriff und Leben), damit die Bürgerwehr Berufssoldaten nicht überholt.
    militiaRanks: [
      { name: 'Rekrut', female: 'Rekrutin', battles: 0, bonus: 0 },
      { name: 'Wache', female: 'Wache', battles: 3, bonus: 0.05, cost: { food: 30 } },
      { name: 'Veteran', female: 'Veteranin', battles: 8, bonus: 0.1, cost: { food: 80 } },
      { name: 'Feldwebel', female: 'Feldwebelin', battles: 15, bonus: 0.17, cost: { food: 200 } },
      { name: 'Hauptmann', female: 'Hauptfrau', battles: 25, bonus: 0.25, cost: { food: 500 } },
    ],
    // Runde 3, Phase 6.3: Truppen befördern (Keulenkrieger → Speerträger …) – so lange wie die Ausbildung der neuen
    // Einheit, Kosten = Unterschied der Ausrüstung + die Hälfte ihrer Nahrung
    promoteTime: 1,
    promoteFood: 0.5,
    refillEvery: 10,
    // Runde 3, Phase 3.6: Ausbildung dauert länger (Keulenkrieger 20 s → 60 s)
    trainMult: 3,
    // Runde 3, Phase 7 (PK 0.3, Plan 2.2): nach jeder Welle verschleißt die Ausrüstung von 5 % der Ausgerüsteten
    // (Niederlage ×3); Feldküche 1 Nahrung je Soldat und Minute während einer Welle, hungrig −30 % Angriff
    gearWear: 0.05,
    gearWearLose: 3,
    battleFood: 1,
    hungryAtk: 0.7,
  },
  /**
   * Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Bauzeiten. Platzhalter für Level 5 je Epoche aus dem Plan (E1 6 min … E10
   * 30 Tage), Level 1 ein Zehntel davon; die echten Dauern legt Phase 13.6 fest. Bauarbeiter-Plätze im Rathaus wachsen
   * von 1 (Urzeit) auf 5 (Epoche 10); ohne Bauarbeiter baut das Dorf auf einem Platz mit halbem Tempo.
   */
  build: {
    l5Sec: [330, 900, 2700, 7200, 18000, 50400, 129600, 345600, 1036800, 2592000],
    l1Share: 0.1,
    aboveGrowth: 1.15,
    realms: ['resources', 'economy', 'storage', 'buildings', 'defense', 'faith'],
    instantCats: ['logistics'],
    slots: [2, 2, 3, 3, 3, 4, 4, 4, 4, 5],
    noBuilder: 1,
    levelSpeed: [1, 1.15, 1.3, 1.5, 1.8],
    queueExtra: 2,
  },
  /**
   * Runde 3, Phase 8 (SPIELDESIGN 13, Runde 2 Phase 8): Festung. Reparatur ≈ 30 % der Kosten des aktuellen Levels und
   * 30 % seiner Bauzeit (je × Schaden). Wellen bis Epoche 2 nur von Süden, danach von allen vier Seiten; ein Turm deckt
   * seine Seite voll, die Nachbarseiten halb, die Gegenseite zu einem Viertel. Startwerte zum Balancen.
   */
  fort: {
    // Phase 6.5.5: die Karte ist größer geworden, die Kampf-Abstände bleiben (Reichweiten der Türme, Weg zur nächsten Mauer)
    rowRadius: { kern: 25, stadt: 56, ring: 106 },
    repairShare: 0.3,
    repairTime: 0.3,
    wallKeep: 0.5,
    wallMaxDmg: 0.8,
    restRepair: 1,
    towerLoss: 0.35,
    towerWin: 0.3,
    plunder: 2,
    plunderPerAge: 0.34,
    plunderDmg: 0.5,
    openWeight: 2,
    noAmmo: 0.5,
    cover: [[30, 1], [100, 0.5], [180, 0.25]],
    oneSideUntil: 2,
    side: 180,
    sides: [180, 0, 90, 270],
  },
  /**
   * Runde 3, Phase 9 (DE „Aufklärung“): Breite der geschätzten Spanne je Stufe als Anteil der echten Gegnerzahl
   * (Stufe 1 „15–30“, 2 „15–25“, 3 „18 ± 3“, 5 „18 ± 2“, 6 „17–19“); je Level 8 % enger; Typ-Angaben bis 10 % daneben.
   */
  scout: { width: [0, 1, 0.6, 0.33, 0.33, 0.22, 0.11, 0, 0, 0, 0], narrow: 0.08, typeError: 0.1, exactFrom: 7 },
  /**
   * Runde 3, Phase 9 (SPIELDESIGN 11): Ausdauer leer nach 90 s Kampf, voll nach 2 min Ruhe; leer = 70 % Leistung, Boni
   * bis 90 %. Schmuck würfelt 0,5–1,5 × Grundwert (+50 % je Stufe). Edelsteine: 8 % je gewonnener Welle, Boss sicher.
   * Rolle (AS B.9): Nahkampf verlangsamt Getroffene um 25 % (Torwache), +50 % gegen Fernkämpfer und Belagerung;
   * Fernkampf +50 % gegen Lanzenträger.
   */
  hero: {
    staminaDrain: 1 / 120,
    staminaRegen: 1 / 45,
    staminaFloor: 0.7,
    staminaFloorMax: 0.9,
    rollMin: 0.5,
    rollMax: 1.5,
    rollPerStage: 0.5,
    rerollFame: 40,
    gemChance: 0.08,
    gemPerAge: 0.25,
    meleeSlow: 0.25,
    meleeBonus: { ranged: 0.5, siege: 0.5 },
    rangedBonus: { spear: 0.5 },
  },
  /** Runde 3, Phase 5 (SPIELDESIGN 6.5): Nahrung verdirbt ab der Bronzezeit; Verdorbenes wird zum Gut „Verdorbenes“. */
  spoil: { fromAge: 3, into: 'spoiled' },
};
