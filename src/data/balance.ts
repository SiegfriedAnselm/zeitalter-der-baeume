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
  levelFill: {
    share: 0.4,
    perAge: {
      1: ['logs', 'stone', 'food', 'reed', 'ropes', 'stonehammer', 'stoneaxe', 'arrowheads', 'knowledge'],
      2: ['planks', 'blocks', 'coal', 'ropes', 'stoneaxe', 'food', 'knowledge'],
      3: ['bronze', 'cloth', 'leather', 'plates', 'chisel', 'wool', 'arrows'],
      4: ['iron', 'coins', 'marble', 'faith', 'saw', 'swords', 'culture'],
      5: ['steel', 'marble', 'culture', 'coins', 'faith'],
      6: ['books', 'gunpowder', 'paper', 'steel', 'culture'],
      7: ['goods', 'steam', 'books', 'steel', 'gunpowder'],
      8: ['fuel', 'power', 'goods', 'oil', 'books'],
      9: ['chips', 'silicon', 'fuel', 'power', 'goods'],
    },
  },
  /**
   * Offline arbeitet das Dorf nur mit einem Teil der Leistung. Runde 3, Phase 1: die alte Tabelle (Steinzeit 20 % …
   * Zukunft 100 %) auf 10 Epochen gestreckt; die neuen Werte (15 % … 50 %, Rückgang nach 2 h) kommen in Phase 2.
   */
  offlineEfficiency: [0.2, 0.25, 0.3, 0.45, 0.6, 0.7, 0.8, 0.9, 1, 1],
  /** Lager wachsen je Stufe so stark wie die Kosten (×16), damit höhere Stufen bezahlbar bleiben. */
  storageTierFactor: 16,
  /** Lager wachsen je Level ×2,6 – etwas steiler als die Levelkosten (×2,2 bzw. ×2,5), damit Level 5 ins Lager passt. */
  storageLevelMult: 2.6,
  researchQueue: 3,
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
  ladderShares: { 2: 0.3, 4: 0.4, 5: 0.5 },
  /**
   * Welle, die für den Aufstieg abgewehrt sein muss (Zeitalter → Welle). VERFLECHTUNG.md 7 nennt Welle 50 für die
   * Bronzezeit; Phase 8 zurrt den Wert mit dem Wellen-Balancing fest.
   */
  ageWave: { 2: 10, 3: 25 },
  /** Verschleiß: Fehlt der Betriebsstoff, arbeitet das Glied mit 25 % Leistung (Runde 3, PK 0.3; vorher 50 %). */
  wearMissing: 0.25,
  /**
   * Puffer je Gebäude (Runde 3, Plan 2.4): Eingangs- und Ausgangspuffer je Gut = 15 % der Lagergrenze. Güter ohne
   * Grenze (Wissen, Glaube …) puffern den Bedarf für 10 s. Über den laufenden Bedarf hinaus füllt sich der Eingang mit
   * einer Zeitkonstante von 20 s auf, damit ein neues Gebäude das Lager nicht auf einen Schlag leert.
   */
  bufferShare: 0.15,
  bufferUncappedSec: 10,
  bufferFillSec: 20,
  /** Nebenprodukte blockieren ab Epoche 4 (PK 0.4) – Datenfeld, die Blockade kommt in Phase 6. */
  byproductBlockAge: 4,
  /** Wellenziele je Aufstieg in Epoche n (Plan 2.4) – ab Phase 4 Aufstiegs-Bedingung. */
  ageWaveTargets: { 2: 20, 3: 60, 4: 120, 5: 200, 6: 300, 7: 420, 8: 560, 9: 720, 10: 900 },
  /** Verschleiß-Abstand ×2 gegenüber VERFLECHTUNG.md 4: sonst fraßen die Glieder alle Werkzeuge der Bronzezeit (Sim). */
  wearPerMult: 2,
  // Werkbank & Co. in der Automatik: Vorrat je Werkzeug mindestens 30, sonst nächste Kosten + 5 min Verschleiß (Phase 4c)
  recipeStock: 30,
  recipeWearMin: 5,
  maxLevel: 5,
  /** Grenze für Offline-Zeit (über Knoten erweiterbar). */
  offlineHours: 8,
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
    cost: { food: 6 },
    // Ab dem 10. Bewohner ein Bett (Bretter), Stoff sobald es Stoff gibt (wie bisher), ab dem 30. Werkzeuge (Steinhammer).
    // Phase 4c: Stoff und Werkzeuge wachsen flacher (×1,25 ab ihrer Schwelle) – mit ×1,5 kostete Bewohner 20 fast 3 000 Stoff
    // (die ganze Bronzezeit-Weberei für über eine Stunde), Bewohner 30 über 250 000 Steinhämmer.
    extraCost: [
      { from: 10, cost: { planks: 3 } },
      { from: 2, cost: { cloth: 3 }, made: true, growth: 1.25 },
      { from: 30, cost: { stonehammer: 2 }, growth: 1.25 },
    ],
    costGrowth: 1.5,
    slotsPerTier: 1,
    unstaffed: 0.65,
    skillMax: 0.8,
    skillHalfMin: 90,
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
    refillEvery: 10,
  },
};
