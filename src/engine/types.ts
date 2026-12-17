// Typen für Inhalte (Definitionen) und Spielzustand.
// Die Engine kennt keine konkreten Inhalte – alles kommt über `Content` herein.
import type Decimal from 'break_infinity.js';

export type Id = string;

/** Bedingung für Sichtbarkeit / Freischaltung. */
export type Cond =
  | true
  | { stat: string; gte: number } // Lebenszeit-Zähler, z. B. "made:trees"
  | { res: string; gte: number } // aktueller Bestand
  | { node: Id; level?: number; tier?: number } // Knoten mindestens auf Stufe/Level
  | { levels: number } // Summe aller Level
  | { age: number } // Zeitalter mindestens
  | { flag: string; eq?: string } // gesetztes Flag (z. B. Klassenwahl)
  | { visible: Id } // anderes Element ist sichtbar
  | { jobLevel: Id; gte: number } // Runde 3, Phase 3: mindestens ein Bewohner mit diesem Level (1–5) im Beruf ('*' = irgendein Beruf)
  | { mainJobs: number } // Runde 3, Phase 3: mindestens so viele Bewohner mit Hauptberuf
  | { promotions: number } // Runde 3, Phase 3: mindestens so viele Beförderungen (Lebenszeit)
  | { researchLevels: number } // Runde 3, Phase 4: Summe aller Forschungs-Level
  | { energized: number; kind?: Id } // Runde 3, Phase 5: so viele Gebäude laufen mit Energie (einer Art oder irgendeiner)
  | { soldiers: number; unit?: Id; cls?: Id } // Runde 3, Phase 6: so viele ausgebildete Soldaten (einer Einheit, Phase 10: einer Klasse, oder insgesamt)
  | { teams: number } // Runde 3, Phase 10: so viele Teamjob-Plätze voll besetzt (Hauptkraft und Gehilfe arbeiten)
  | { carriers: number } // Runde 3, Phase 6: so viele Träger im Einsatz (Logistik)
  | { residents: number } // mindestens so viele Bewohner
  | { wave: number } // beste abgewehrte Welle mindestens
  | { atLeast: number; of: Cond[] } // mindestens n der Bedingungen
  | { all: Cond[] }
  | { any: Cond[] }
  | { not: Cond };

/** Skalierungsparameter eines Effekts. Fehlende Werte kommen aus der Balance. */
export interface Scaling {
  /**
   * Linearer Zuwachs pro Level (1 = +100 % von Level 1 je Level, also „+X je Level“).
   * Fehlt er, wirkt die multiplikative Level-Tabelle aus der Balance.
   */
  growth?: number;
  /** Faktor je Stufe (überschreibt den Standard). */
  tierFactor?: number;
  /**
   * Wert = Basis × Gesamtlevel des Knotens ((Stufe − 1) × Höchstlevel + Level), z. B. Querverbindungen „+3 % je Level“,
   * die über die Stufen gleichmäßig weiterwachsen.
   */
  perTotalLevel?: boolean;
  /** Obergrenze des Betrags (z. B. höchstens −5 %). */
  cap?: number;
  /**
   * Runde 3, Phase 3 (Wohnhaus ohne Obergrenze): Zuwachs je Level steigt um diesen Wert – Wert = Basis × L +
   * stepGrowth × L × (L − 1) / 2 (Basis 5, stepGrowth 1: +5, +6, +7 …). Nur ohne Stufen.
   */
  stepGrowth?: number;
}

/**
 * Verschleiß (Betriebsstoff): Ab Stufe `fromTier` (Standard II) verbraucht das Glied 1 Stück `res` je `per` Stück seines
 * (ersten) Ertrags. Fehlt der Betriebsstoff, arbeitet es mit `Balance.wearMissing` (50 %) – es bleibt nie stehen.
 */
export interface Wear {
  res: Id;
  per: number;
  fromTier?: number;
  /** Erst ab diesem Level der Stufe `fromTier` (höhere Stufen immer), z. B. Steinwerkzeuge ab Stufe I Level 4. */
  fromLevel?: number;
  /**
   * Bessere Werkzeuge (Phase 4c): statt `res` auch diese, mit eigenem Abstand und Leistungsbonus (+Anteil, solange
   * vorhanden). Der Spieler wählt je Glied (`NodeState.tool`); ohne Wahl nimmt die Automatik das beste vorhandene.
   */
  alts?: WearOption[];
}

/** Ein Werkzeug, das ein Glied verschleißen kann. */
export interface WearOption {
  res: Id;
  per: number;
  /** Leistungsbonus, solange dieses Werkzeug vorhanden ist (0,2 = +20 %). */
  bonus?: number;
}

/**
 * Rezept-Felder der Herstellung (Runde 3, Phase 1): Nebenprodukte und Energiebedarf. Wird mit dem Effekt zu einem
 * `RecipeDef` zusammengebaut (src/data/recipes.ts) und von der Rezept-Engine ausgeführt.
 */
export interface RecipeFields {
  /**
   * Nebenprodukte: Menge je Arbeitsgang (bei `produce` je Stück Hauptertrag), z. B. Rinde beim Holz, Fleisch an der
   * Weide. Bis zur Blockade nur Zusatzertrag: was nicht ins Lager passt, verfällt.
   */
  byproducts?: Record<Id, number>;
  /**
   * Ab dieser Epoche (Spiel-Epoche) blockiert ein nicht abgenommenes Nebenprodukt das Gebäude – auch bei Gebäuden älterer
   * Epochen. Fehlt es, blockieren nur Rezepte ab `Balance.byproductBlockAge` (Runde 3, Phase 6).
   */
  byproductsBlockFrom?: number;
  /** Energiebedarf (vorerst nur als Feld, Energie-System ab Phase 5). */
  energy?: number;
}

export type Effect =
  | ({ type: 'produce'; res: Id; perMin: number; wear?: Wear } & Scaling & RecipeFields)
  | ({
      type: 'convert';
      input: Record<Id, number>;
      output: Record<Id, number>;
      /** Arbeitsgänge pro Minute auf Level 1, Stufe I. */
      perMin: number;
      /**
       * Rezept je Stufe: ab Stufe T kommen diese Eingänge zum Grundrezept dazu (kumulativ), z. B. Pfeile ab Stufe II
       * zusätzlich mit Federn. Immer über `convertInput(e, tier)` lesen.
       */
      tierInputs?: Record<number, Record<Id, number>>;
      wear?: Wear;
    } & Scaling &
      RecipeFields)
  | ({ type: 'storage'; group: Id; amount: number } & Scaling)
  /**
   * Aufklärung: schaltet ein Stück Gegner-Wissen frei (Kennung aus `combat.intel`), sobald der Knoten Level `level`
   * (Standard 1) erreicht hat. Höhere Stufen behalten alles Freigeschaltete.
   */
  | { type: 'intel'; info: Id; level?: number }
  /** Allgemeiner Wert, der in die Kennzahlen (stats) einfließt, z. B. "prod%:trees". */
  | ({ type: 'stat'; key: string; amount: number; when?: Cond } & Scaling);

/** Ein Nebenprodukt eines Rezepts. */
export interface Byproduct {
  /** Menge je Arbeitsgang. */
  amount: number;
  /** Ab dieser Spiel-Epoche blockiert es das Gebäude, wenn es nicht abgenommen wird (Runde 3, Phase 6); fehlt = nie. */
  blockedFromAge?: number;
}

/**
 * Rezept (Runde 3, Phase 1; SPIELDESIGN 6.1, PK Anhang C): Ein Gebäude (Knoten) verarbeitet Inputs zu Outputs.
 * Ohne vollständige Inputs steht es still, kein Teil-Output. Abbau-Gebäude haben keine Inputs.
 */
export interface RecipeDef {
  /** `<Knoten>#<Effektindex>`. */
  id: Id;
  node: Id;
  /** Index des Herstellungs-Effekts im Knoten (liefert Skalierung, Verschleiß und Rezeptwahl). */
  effect: number;
  input: Record<Id, number>;
  /** Zusätzliche Inputs ab Stufe T (kumulativ). */
  tierInputs?: Record<number, Record<Id, number>>;
  output: Record<Id, number>;
  byproducts: Record<Id, Byproduct>;
  /** Sekunden je Arbeitsgang auf Stufe I, Level 1 (ohne Bewohner- und Kennzahl-Faktoren). */
  cycleSec: number;
  /** Epoche, in der das Rezept eingeführt wird. */
  age: number;
  /** Energiebedarf (Feld; Energie-System ab Phase 5). */
  energy: number;
  /** Beruf des Gebäudes. */
  job?: Id;
}

export interface ResourceDef {
  id: Id;
  name: string;
  /**
   * Runde 3, Phase 3.5: Herkunft als kurzer Text – nur, wenn sie sich nicht aus Rezepten, Beute, Sorten oder Prestige
   * ableiten lässt (`Game.sourcesOf`).
   */
  source?: string;
  /** Runde 3, Phase 2.5: Waffe oder Kampfausrüstung – nur für Truppen, Held, Türme, Miliz und Militärgebäude (validate.ts). */
  weapon?: boolean;
  /** Lagergruppe; die Kapazität ist baseCap + Lager-Effekte dieser Gruppe. */
  storage?: Id;
  /** Grundkapazität; fehlt sie, ist der Rohstoff unbegrenzt. */
  baseCap?: number;
  /** Reserve: Verbraucher lassen mindestens so viel übrig (z. B. Bäume nie unter 10). */
  reserve?: number;
  /** Abgebaut im äußeren Ring (Abbauzone) – die Lieferung (Logistik) wirkt auf seine Herstellung. */
  raw?: boolean;
  /** Runde 3, Phase 2: Kein „Lager voll“-Hinweis (Landschaft: der Wald ist voll, wenn niemand fällt). */
  quietFull?: boolean;
  icon?: string;
  color?: string;
  /** Gegenstand (Waffenkammer) statt Rohstoff – nur für die Anzeige. */
  item?: boolean;
  /**
   * Sammelgruppe (z. B. 'tools'): Hergestelltes und Verschlissenes zählt zusätzlich unter `made:<gruppe>` und
   * `worn:<gruppe>` (Heureka, Ziele „100 Werkzeuge gegossen“).
   */
  group?: Id;
  /** Sockel für Edelsteine (Ausrüstungs-Gegenstände). Werden in Phase 6 befüllt; bis dahin leer. */
  sockets?: number;
  /** Erscheint in der Rohstoffleiste, sobald einmal > 0. */
  bar?: boolean;
  unit?: string;
  /**
   * Nahrung als Mischform (Runde 3, Phase 2): Diese Sorte ist essbar und zählt mit `nutrition` je Stück zum
   * Sammel-Vorrat `pool` (z. B. Fleisch 2 → „Nahrung“). Kosten auf den Sammel-Vorrat ziehen aus den Sorten.
   */
  nutrition?: number;
  pool?: Id;
  /** Verderb-Rang (1 = schnell, 2 = mittel, 3 = langsam …): bestimmt die voreingestellte Reihenfolge beim Essen. */
  spoil?: number;
  /**
   * Runde 3, Phase 5: Haltbarkeit – nach so vielen Minuten ist die Hälfte des Lagerbestands verdorben (ab
   * `Balance.spoil.fromAge`). Verdorbenes wird zum Gut `Balance.spoil.into`. Fehlt = verdirbt nicht.
   */
  shelfMin?: number;
  /**
   * Sammel-Vorrat (z. B. „Nahrung“): hat keinen eigenen Bestand, sondern ist die Summe seiner Sorten × Nährwert.
   * `fallback`: Sorte, in die Erträge fließen, die nur „Nahrung“ nennen (z. B. Milch und Eier bis Phase 5).
   */
  poolOf?: { fallback: Id };
}

export interface StorageGroupDef {
  id: Id;
  name: string;
}

export interface RealmDef {
  id: Id;
  name: string;
  /** Runde 3, Phase 2.5: Kampf-Reich (Held, Verteidigung, Militär) – darf Waffen verbrauchen. */
  combat?: boolean;
  desc: string;
  color: string;
  icon: string;
  /** Zeitalter-Ring, auf dem der Ast liegt (1 = innerster). */
  ring: number;
  unlock?: Cond;
  tease?: Cond;
  /** Chronik-Text beim Entdecken. */
  discoverText?: string;
  /** Hinweis, solange nur als „???“ angedeutet. */
  hint?: string;
}

export interface CategoryDef {
  id: Id;
  realm: Id;
  name: string;
  /** Runde 3, Phase 2.5: Kampf-Kategorie außerhalb eines Kampf-Reichs (Militärgebäude) – darf Waffen verbrauchen. */
  combat?: boolean;
  desc: string;
  icon: string;
  ring: number;
  unlock?: Cond;
  tease?: Cond;
  /** Chronik-Text beim Entdecken. */
  discoverText?: string;
  /** Hinweis, solange nur als „???“ angedeutet. */
  hint?: string;
  /** Darstellung in Ebene 3: Kette (mit Pfeilen) oder Liste. */
  layout?: 'chain' | 'list';
  /** Gilden: Kategorie eines Berufs – Ebene 3 zeigt dazu die Bewohner mit diesem Beruf. */
  job?: Id;
  /** Gilden: Wohnhaus – Ebene 3 zeigt dazu „Bewohner aufnehmen“ und alle Bewohner. */
  residents?: boolean;
  /** Runde 3, Phase 3: Berufsbaum – Ebene 3 zeigt die Berufe als radialen Baum statt Knoten. */
  professionTree?: boolean;
  /** Runde 3, Phase 5: Energie – Ebene 3 zeigt zusätzlich das Verteilen dieser Energie-Art. */
  energy?: Id;
  /** Runde 3, Phase 6: Logistik – Ebene 3 zeigt zusätzlich die Lieferung (Träger, Karren, Straßen). */
  transport?: boolean;
  /** Runde 3, Phase 8: Reihe der Festung (kern/stadt/ring) – Ebene 3 zeigt die Tabs Kern, Stadt, Ring. */
  fortRow?: Id;
}

/** Beruf (Gilden). Kettenglieder nennen ihren Beruf in `NodeDef.job`. */
export interface ProfessionDef {
  id: Id;
  name: string;
  /** Weibliche Form, z. B. „Holzfällerin“. */
  female: string;
  icon: string;
  /** Epoche, in der die Gilde erscheint (früher, wenn ein Kettenglied mit diesem Beruf früher kommt). */
  ring: number;
  desc: string;
  /** Faktor auf das Lernen durch Tun (Standard 1). Die Miliz lernt vor allem im Kampf, kaum beim Üben. */
  learn?: number;
  /**
   * Runde 3, Phase 3 (Berufsbaum, SPIELDESIGN 9.5): Epoche des Berufs im Baum. Fehlt sie, gehört der Beruf nicht zum
   * Baum (z. B. Miliz) und jeder lernt ihn frei bis Level 5.
   */
  epoch?: number;
  /** Vorberufe (Beförderung ab Level 4 in einem davon). Leer bei Startberufen der Epoche 1. */
  from?: Id[];
  /** Startberuf (Wurzel): Jeder neue Bewohner kann ihn ohne Beförderung lernen. */
  root?: boolean;
  /** Meisterberuf der Epoche 10 (nur für Wurzel-Bewohner der passenden Startlinie). */
  master?: Id[];
  /** Runde 3, Phase 3.6: Wer diesen Beruf auf Level 5 hat, lernt nichts anderes mehr (Bauarbeiter). */
  exclusive?: boolean;
}

export interface CostDef {
  /** Grundkosten je Stufe (Index T-1, bei höheren Stufen gilt der letzte Eintrag). */
  tiers: Array<Record<Id, number>>;
  /**
   * Level n = n Ressourcen (Runde 3, Phase 1): je Stufe die Güter in fester Reihenfolge mit ihrer Menge auf
   * Grundkosten-Niveau. Level L kostet die ersten L davon (höchstens alle), skaliert mit Level- und Stufenfaktor.
   * Wird beim Zusammenbau der Inhalte aus Grundkosten und Leiter gebaut (src/data/weave.ts) und ersetzt dann `tiers`,
   * `extras` und `second`.
   */
  levels?: Array<Array<[Id, number]>>;
  /**
   * Nur ohne `levels` (z. B. Test-Inhalte): eigene Zusatz-Rohstoffe der hohen Level (Schlüssel = Level, Mengen auf
   * Grundkosten-Niveau, kumulativ) oder `false` = keine Zusätze.
   */
  extras?: Record<number, Record<Id, number>> | false;
  /** Nur Autorenformat vor dem Zusammenbau: Zweit-Rohstoff ab Level 2 (geht in `levels` auf). */
  second?: Record<Id, number>;
  /** Abweichende Faktoren. */
  levelMult?: number;
  tierMult?: number;
  /**
   * Runde 3, Phase 3 (Wohnhaus): feste Kosten je Level (Index L − 1, nur Stufe I). Jenseits der Tabelle wachsen die
   * Mengen des letzten Eintrags mit `levelMult` je Level weiter. Ersetzt `levels`/`tiers`.
   */
  table?: Array<Record<Id, number>>;
}

export interface NodeDef {
  id: Id;
  category: Id;
  name: string;
  desc: string;
  icon?: string;
  unlock?: Cond;
  tease?: Cond;
  /** Chronik-Text beim Entdecken. */
  discoverText?: string;
  /** Hinweis, solange nur als „???“ angedeutet. */
  hint?: string;
  effects: Effect[];
  cost: CostDef;
  /** Zeitalter, in dem der Knoten eingeführt wird (Standard: Ring der Kategorie). Stufe T braucht Zeitalter ring + T − 1. */
  ring?: number;
  /** Level 1 der Stufe I ist kostenlos. */
  firstFree?: boolean;
  /** Runde 3, Phase 4: einmalige Gabe, wenn Level 1 fertig ist (z. B. Saatkörner fürs Feld). */
  grant?: Record<Id, number>;
  /** Höchste Stufe (Standard: unendlich). */
  maxTier?: number;
  /** Höchstes Level je Stufe (Standard 5). */
  maxLevel?: number;
  /** Text für den Kaufknopf auf Level 0, z. B. "Einstellen". */
  hireLabel?: string;
  /** Aktive Fähigkeit (Effekte wirken nur während der Wirkdauer). */
  ability?: AbilityDef;
  /** Optionale Namen je Stufe (statt "Förster II"). */
  /**
   * Runde 3, Phase 2.5: Name je Wahl (z. B. Heldenklasse): `names[option]`, Schlüssel '' = noch nichts gewählt.
   * Sonst gilt `name`.
   */
  nameBy?: { choice: Id; names: Record<string, string> };
  tierNames?: string[];
  /**
   * Runde 3, Phase 2.8: Stufe, die dieser Knoten darstellt (fest; aus `tiers` erzeugt, siehe src/data/stages.ts), und
   * Kennung der Stufe I (`base`). Ein gebauter Nachfolger löst den Vorgänger ab.
   */
  stage?: number;
  base?: Id;
  /** Gruppe innerhalb der Kategorie (z. B. eine Einheit mit mehreren Werte-Knoten). */
  group?: Id;
  /** Beruf der Arbeitsplätze dieses Kettenglieds (Gilden). Glieder mit Beruf brauchen zugewiesene Bewohner. */
  job?: Id;
  /**
   * Runde 3, Phase 6.3: Beruf ab einer Epoche (Epoche → Beruf), z. B. Töpferei ab der Bronzezeit beim Töpfer statt beim
   * Köhler. Gilt für die Stufen-Knoten dieser Epoche und später (`splitStages` setzt dort `job`).
   */
  jobFrom?: Record<number, Id>;
  /** Arbeitsplätze je Level (× Stufe) statt `slotsPerTier` je Stufe – z. B. die Miliz. */
  slotsPerLevel?: number;
  /**
   * Runde 3, Phase 3 (SPIELDESIGN 9.2): Teamjob – je Platz arbeiten Hauptkraft und Gehilfe zusammen, Tempo nach dem
   * Durchschnitt beider Level; einer allein = Stillstand (0 %). Inhalte ab Phase 10.
   */
  team?: boolean;
  /** Runde 3, Phase 10: Teamjob-Plätze (Paare) je Stufe (Standard 1), z. B. zwei Zweimann-Sägen in der Zimmerei. */
  teamPairs?: number;
  /**
   * Hürden (keine Rohstoffe): `level[L]` muss für den Kauf von Level L (jeder Stufe) erfüllt sein, `tier[T]` für den
   * Wechsel auf Stufe T. Erscheinen in der „Benötigt“-Liste des Knotens.
   */
  gates?: { level?: Record<number, Cond>; tier?: Record<number, Cond> };
  /**
   * Nebel: Vorgänger, der gebaut sein muss, bevor dieser Knoten sichtbar wird („nur der nächste Schritt“).
   * In Ketten-Kategorien ist das automatisch das vorige Glied der Kette; `null` schaltet das ab.
   */
  after?: Id | null;
  /**
   * Lebensraum (Runde 3, Phase 2): Die Leistung hängt am Füllstand dieses Guts (z. B. Jäger und Sammler am Wald).
   * Leistung = 1 − Bremse × (1 − Füllstand); die Bremse je Epoche steht in `Balance.habitatBrake`.
   */
  habitat?: Id;
  /**
   * Runde 3, Phase 2.9: fester Kettenschritt (Kostenfaktor nach Position in der Kette) – für Glieder, die aus ihrer
   * Kette in eine andere Kategorie umgezogen sind und ihren Preis behalten sollen.
   */
  chainStep?: number;
  /**
   * Runde 3, Phase 3.6: Arbeitsplätze je erreichter Epoche (Index Epoche − 1, danach der letzte Wert) statt je Stufe –
   * z. B. die Bauarbeiter im Rathaus.
   */
  slotsByAge?: number[];
  /** Runde 3, Phase 3.6: Die Arbeitsplätze dieses Knotens sind Bauplätze (Bauarbeiter); sie lernen nur beim Bauen. */
  builders?: boolean;
  /** Runde 3, Phase 3.6: Bauzeit erzwingen (true) oder abschalten (false); fehlt = nach Reich/Kategorie (`balance.build`). */
  build?: boolean;
  /**
   * Runde 3, Phase 8: Der Knoten ist ein Turmplatz (Reihe kern/stadt/ring, Nummer ab 1 in Bau-Reihenfolge). Typ und
   * Spezialisierung stehen im Spielstand (`fort.slots`), die Stärke je Level im Effekt `slot.<id>`.
   */
  towerSlot?: { row: Id; index: number };
  /** Runde 3, Phase 8: Mauer der Festung (Reihe kern/stadt/ring); ihr Leben kommt aus dem Stat `wallKey`. */
  fortWall?: { row: Id };
  /**
   * Runde 3, Phase 9: Aufklärungsstufe (1–10) mit laufender Versorgung (Gut → Menge je Minute). Es zählt die höchste
   * gebaute Stufe, deren Versorgung da ist; nur sie verbraucht.
   */
  scout?: { stage: number; upkeep: Record<Id, number> };
  /** Runde 3, Phase 9: Schmuckstück – jedes Level würfelt einen Bonus aus dieser Liste (gespeicherter Zufall). */
  jewel?: { pool: Array<{ key: string; amount: number }> };
  /** Runde 3, Phase 9: Sockel für Edelsteine an diesem Ausrüstungsteil (Anzahl). */
  sockets?: number;
  /**
   * Runde 3, Phase 5: Energie-Anschluss – je Energie-Art der Bonus auf das Tempo (0,5 = +50 %), solange der Spieler dem
   * Gebäude eine Einheit dieser Art zuteilt. Ohne Energie läuft es mit Grundtempo. Gilt für alle Stufen der Linie.
   */
  energy?: Record<Id, number>;
  /**
   * Runde 3, Phase 6 (Logistik): Die Arbeitsplätze dieses Knotens sind Träger – sie stellen nichts her, sondern bringen
   * die Güter der Gebäude ab `Balance.logistics.fromAge` ins Lager (`game/logistics.ts`).
   */
  carriers?: boolean;
}

/**
 * Runde 3, Phase 5 (PK 0.2a, SPIELDESIGN 6.6): Energie-Art – allgemeine Engine-Regel. Eine Art hat Einheiten (Ochsen,
 * später Wasserräder, Windmühlen, Kessel …); jede Einheit treibt ein Gebäude mit Anschluss. Einheiten kommen aus dem
 * Bestand eines Guts (`res`, z. B. Ochsen) und aus Kennzahlen `energy:<art>` (Quellen-Knoten). Eingesetzte Einheiten
 * verbrauchen Unterhalt (`upkeep` je Einheit und Minute); fehlt er oder sind mehr Gebäude angeschlossen als Einheiten
 * da, laufen alle angeschlossenen anteilig schwächer. Kennzahl `energy%:<art>` verstärkt den Bonus.
 */
export interface EnergyDef {
  id: Id;
  name: string;
  /** Name einer Einheit (Einzahl/Mehrzahl), z. B. Ochse/Ochsen. */
  unit: string;
  units: string;
  icon: string;
  color: string;
  desc: string;
  /** Runde 3, Phase 6: woher mehr Einheiten kommen (Hinweis „Kein freier …“), z. B. „Mehr gibt es aus der Zucht.“ */
  moreHint?: string;
  /** Wortwahl beim Zuteilen: [Tätigkeit, Zustand], Standard [„einspannen“, „eingespannt“] (Ochsen); Wasser: anschließen. */
  verbs?: [string, string];
  /** Ab dieser Epoche (Anzeige und Verteilen). */
  age: number;
  /** Einheiten = Bestand dieses Guts (ganze Stück). */
  res?: Id;
  /** Unterhalt je eingesetzter Einheit und Minute. */
  upkeep?: Record<Id, number>;
  /**
   * Runde 3, Phase 6: Ersatzfutter – für ein Unterhalts-Gut zuerst dieses Gut nehmen (`per` Stück ersetzen 1 Stück),
   * z. B. Spreu statt Getreide für die Ochsen. Fehlt es, wird das eigentliche Gut genommen.
   */
  upkeepAlt?: Record<Id, { res: Id; per: number }>;
  /**
   * Runde 3, Phase 10 (PK 0.2a, Windkraft): Die Leistung schwankt zwischen `min` und `max` (z. B. 0,5–1,5) mit der
   * Spielzeit – fest aus der Zeit berechnet (zwei überlagerte Wellen, Periode `periodSec`), kein Zufall.
   */
  swing?: { min: number; max: number; periodSec: number };
}

/** Aktive Fähigkeit: Die Stat-Effekte des Knotens wirken nur, solange sie aktiv ist. */
export interface AbilityDef {
  /** Abklingzeit in Sekunden (ab Auslösen). */
  cooldown: number;
  /** Wirkdauer in Sekunden. */
  duration: number;
}

/** Eine einmalige Wahl (z. B. Heldenklasse, Turm-Spezialisierung). Gilt bis zum Prestige. */
export interface ChoiceOption {
  id: Id;
  name: string;
  desc: string;
  icon?: string;
  effects: Effect[];
}

export interface ChoiceDef {
  id: Id;
  category: Id;
  name: string;
  desc: string;
  icon?: string;
  unlock?: Cond;
  tease?: Cond;
  hint?: string;
  discoverText?: string;
  options: ChoiceOption[];
}

export interface DoctrineDef {
  id: Id;
  name: string;
  desc: string;
  effects: Effect[];
}

export interface AgeDef {
  n: number;
  name: string;
  color: string;
  /**
   * Runde 3, Phase 4 (UMBAU-PLAN 2.5): Aufstieg = Wellenziel + Tribut + Epochen-Meilenstein. `cost` ist der Tribut
   * (typische Güter der Epoche davor, wird beim Aufstieg bezahlt).
   */
  cost: Record<Id, number>;
  /** Wellenziel: beste abgewehrte Welle mindestens. */
  wave: number;
  /** Epochen-Meilenstein: Mindestzahl im System, das die Epoche davor neu einführt (fehlt, solange es das System noch nicht gibt). */
  milestone?: Cond[];
  /** Bewohnerzahl, an der sich die Bewohnerkosten der Epoche davor ausrichten (Phase 2.6, keine Bedingung mehr). */
  residents?: number;
  doctrines: DoctrineDef[];
  desc: string;
  /** Noch gesperrt (Inhalte kommen in einer späteren Phase): Ring sichtbar, Aufstieg nicht möglich. */
  locked?: boolean;
}

/** Forschung: kostet Wissen und Zeit, wirkt dauerhaft. Setzt nach Abschluss das Flag `research:<id>`. */
export interface ResearchDef {
  id: Id;
  category: Id;
  name: string;
  desc: string;
  icon?: string;
  /** Ab diesem Zeitalter erforschbar. */
  ring: number;
  requires?: Id[];
  knowledge: number;
  /** Forschungszeit in Sekunden. */
  time: number;
  /** Heureka: Ist die Bedingung erfüllt, halbiert sich die Forschungszeit. */
  eureka?: { cond: Cond; text: string };
  effects: Effect[];
  /**
   * Runde 3, Phase 4: Höchstlevel (fehlt = `balance.research.maxLevel`). Level 1 wirkt wie bisher (Freischaltung, Hürde),
   * jedes weitere Level gibt einen kleinen Bonus: Stat-Effekte × (1 + `perLevel` × (L − 1)).
   */
  maxLevel?: number;
  /** Bonus je weiterem Level, wenn die Forschung keine Stat-Effekte hat (sonst `balance.research.fallback`). */
  perLevel?: Effect[];
  /** Runde 3, Phase 10: feste Bücher je Level 1 statt der Formel aus `balance.research.books`. */
  books?: number;
}

export interface Balance {
  /**
   * Runde 3, Phase 2.9: Stufe T eines Knotens kostet auf Level L min(5, L + (T − 1) × stageExtraGoods) Güter – Stufe II
   * Level 1 also nicht mehr nur ein Gut (Spieltest 0.8.0, Bild 14/15). Fehlt der Wert, gilt 0.
   */
  stageExtraGoods?: number;
  /** Multiplikator je Level (Index L−1): ×1 / ×1,5 / ×2,2 / ×3,2 / ×4,6. */
  levelMults: number[];
  /** Neue Stufe: Level 1 ist ×tierStep stärker als Level 5 der vorigen Stufe. */
  tierStep: number;
  /** Stufenfaktor für Effekte mit linearem Zuwachs (`growth`). */
  linearTierFactor: number;
  /** Auslastungsstufen der Kettenglieder (0 = Pause). */
  loadSteps: number[];
  /** Mindest-Überschuss eines Kettenglieds gegenüber dem nächsten (1,2 = 120 %). */
  chainSurplus: number;
  /**
   * Level n = n Ressourcen (Runde 3): Füll-Güter je Epoche, wenn Grundkosten und Leiter eines Knotens weniger als 5
   * verschiedene Güter ergeben (bevorzugt aus anderen Ästen); Menge = `share` × Durchschnitt der Grundkosten.
   */
  levelFill: { share: number; perAge: Record<number, Id[]> };
  /** Offline-Leistung je Zeitalter (Index Zeitalter − 1), z. B. 0,15 = 15 % der normalen Produktion. */
  offlineEfficiency: number[];
  /** Offline-Rückgang (Runde 3, Phase 2): nach `afterHours` Stunden nur noch `factor` der Offline-Leistung. */
  offlineDecay: { afterHours: number; factor: number };
  /** Lebensraum-Bremse je Epoche (Index Epoche − 1; danach der letzte Wert): höchster Leistungsverlust bei leerem Lebensraum. */
  habitatBrake: number[];
  /**
   * Wellen (Runde 3, Phase 2): Stärke = waveGrowth^(Welle − 1) × waveAgeJump^(Epoche − 1); Gegnerklassen je Welle nach
   * Epoche (AS B.7: Epoche 1–2 eine Klasse, 3–4 zwei, ab 5 drei). Ersetzt `combat.waves.growth` (×1,15).
   */
  waveGrowth: number;
  waveAgeJump: number;
  /**
   * Runde 3, Phase 7 (SPIELDESIGN 14): Wachstum je Welle ab einer Epoche (überschreibt `waveGrowth`). Die Stärke ist
   * Grundwert der Epoche × Wachstum^(Wellen seit Epochenbeginn); Epochenbeginn = Wellenziel des Aufstiegs dorthin.
   */
  waveGrowthAge?: Record<number, number>;
  waveClasses: Record<number, number>;
  /** Nahrung pro Haus (Plan 2.2, vorbereitet): laufender Verbrauch je Wohnhaus-Level und Minute; 0 = aus. */
  foodPerHouse: number;
  /** Prestige: ab welchem Zeitalter, Reich des Vermächtnisses, Punkte-Formel. */
  prestige: { minAge: number; realm: Id; resource: Id; ageBase: number; agePow: number; perWave: number; perLevels: number };
  /** Plätze in der Forschungs-Warteschlange. */
  researchQueue: number;
  /**
   * Runde 3, Phase 4: levelbare Forschung. Wissen ×costGrowth und Zeit ×timeGrowth je Level, alle Zeiten ×timeMult
   * (Spieltest 0.8.0: länger), Stat-Effekte je weiterem Level +perLevel des Grundwerts; Forschungen ohne Stat-Effekt
   * bekommen je weiterem Level `fallback` (z. B. +2 % Forschungstempo).
   */
  research: {
    maxLevel: number; costGrowth: number; timeGrowth: number; timeMult: number; perLevel: number; fallback: Effect[];
    /**
     * Runde 3, Phase 10 (Plan 2.5, SPIELDESIGN 4): Bücher als Forschungs-Ressource. Ab Spiel-Epoche `fromAge` kostet jedes
     * Forschungs-Level zusätzlich Bücher: `base` × `perRing`^(Epoche der Forschung − `fromAge` + 1, mindestens 0) ×
     * `costGrowth`^(L − 1), aufgerundet. Fertige Level mit Büchern zählen in `research.books` (Meilenstein 6 → 7).
     */
    books?: { fromAge: number; base: number; perRing: number };
  };
  /** Stufenfaktor für Lager-Effekte (hält mit den Kosten Schritt). */
  storageTierFactor: number;
  /** Lager wachsen je Level um diesen Faktor (geometrisch, mindestens so steil wie die Levelkosten). */
  storageLevelMult: number;
  costLevelMult: number;
  /** Steilerer Level-Kostenfaktor für Verarbeiter (Wert entsteht durch Zeit). */
  costLevelMultProcessor: number;
  costTierMult: number;
  /** Kostenfaktor je Kettenschritt (Verarbeitungsglied, das das Produkt eines anderen Glieds verbraucht). */
  costPerChainStep: number;
  /**
   * Menge der Leiter-Güter (Verflechtung) je Level, an dem sie in der alten Leiter standen: Anteil am Durchschnitt der
   * Grundkosten (2: 0,3 / 4: 0,4 / 5: 0,5). Die Güter selbst stehen in `CostDef.levels`.
   */
  ladderShares: Record<number, number>;
  /** Leistung eines Glieds, dem der Betriebsstoff (Verschleiß) fehlt. */
  wearMissing: number;
  /** Runde 3, Phase 2.5: Faktor auf die Abklingzeit der Helden-Fähigkeiten. */
  abilityCooldownMult: number;
  /** Puffer je Gebäude (Runde 3): Eingangs- und Ausgangspuffer je Gut = Anteil der Lagergrenze dieses Guts. */
  bufferShare: number;
  /** Güter ohne Lagergrenze: Eingangspuffer = Bedarf für so viele Sekunden. */
  bufferUncappedSec: number;
  /** Zeitkonstante (s), mit der ein Eingangspuffer über den laufenden Bedarf hinaus aufgefüllt wird. */
  bufferFillSec: number;
  /**
   * „Nebenprodukt blockiert ab Epoche“ (PK 0.4: ab Epoche 4, Runde 3, Phase 6): gilt für Rezepte dieser Epoche und später;
   * ältere Gebäude nur mit `byproductsBlockFrom`.
   */
  byproductBlockAge: number;
  /** Runde 3, Phase 6: Leistung eines Gebäudes, das sein blockierendes Nebenprodukt auf die Halde kippt (`NodeState.dump`). */
  dumpSpeed: number;
  /** Runde 3, Phase 6: Logistik ab der Eisenzeit (Träger, Karren, Straßen; `game/logistics.ts`). */
  logistics: LogisticsBalance;
  /**
   * Wellenziele je Aufstieg (Plan 2.4): Zielepoche → Welle (2: 20, 3: 60 … 10: 900). Werden ab Phase 4 Aufstiegs-
   * Bedingung (Welle + Tribut + Meilenstein); bis dahin nur hinterlegt.
   */
  ageWaveTargets: Record<number, number>;
  /** Faktor auf `Wear.per` (größer = weniger Verschleiß). */
  wearPerMult: number;
  /**
   * Rezeptwahl-Automatik (Phase 4c): Ein Glied mit mehreren Rezepten stellt nur her, solange ein Erzeugnis unter seinem
   * Bedarf liegt: max(recipeStock, größte nächste Kosten sichtbarer Knoten) + Verschleiß für `recipeWearMin` Minuten.
   */
  recipeStock: number;
  recipeWearMin: number;
  maxLevel: number;
  offlineHours: number;
  /** Runde 3, Phase 6.1: Offline-Nachrechnung (Schrittweiten in s, Entdeckungen alle `discoverSec` s). */
  offlineCalc: { step: number; stepLate: number; minStep: number; battleStep: number; discoverSec: number; refreshSec: number };
  /** Stufe T braucht Zeitalter min(T, tierAgeCap). */
  tierAgeCap: number;
  saveIntervalSec: number;
  /** Glättung der angezeigten Raten (Sekunden). */
  rateSmoothingSec: number;
  /** Gilden: Bewohner, Arbeitsplätze, Lernen, Verwundung. */
  residents: ResidentBalance;
  /** Militär (Phase 5): Ausbildung, Ausrüstung, Verluste, Miliz. */
  army: ArmyBalance;
  /** Runde 3, Phase 3.6: Bauzeiten, Bauschlange, Bauarbeiter. */
  build: BuildBalance;
  /** Runde 3, Phase 8: Festung – Schaden, Reparatur, Munition, Abdeckung der Türme je Richtung. */
  fort: FortBalance;
  /** Runde 3, Phase 9: Aufklärung in Stufen und Held (Ausdauer, Schmuck, Edelsteine). */
  scout: ScoutBalance;
  hero: HeroBalance;
  /**
   * Runde 3, Phase 5: Verderb ab Epoche `fromAge`; Verdorbenes wird zum Gut `into` (1 : 1). Offline verdirbt es so
   * gebremst wie die Produktion läuft.
   */
  spoil?: { fromAge: number; into: Id };
}

/**
 * Runde 3, Phase 6 (UMBAU-PLAN 2.4, SPIELDESIGN 6.8): Gebäude ab Epoche `fromAge` brauchen Träger. Ohne Träger liefern
 * sie `without` (70 %), voll versorgt 100 %. Ein Träger versorgt `perCarrier` Gebäude (× seiner Fähigkeit), ein Karren
 * (`cart`) verdoppelt einen Träger und hält `cartLifeMin` Minuten im Einsatz. Straßen (`road`) erhöhen die Tragkraft um
 * `roadPer` je Stück (höchstens `roadCap`) und verfallen mit `roadDecayPerMin` je Minute (Anteil des Bestands).
 */
export interface LogisticsBalance {
  fromAge: number;
  without: number;
  perCarrier: number;
  cart: Id;
  cartLifeMin: number;
  road: Id;
  roadPer: number;
  roadCap: number;
  roadDecayPerMin: number;
}

/** Runde 3, Phase 3.6 (UMBAU-PLAN 2.8): Bauzeiten und Bauarbeiter. Platzhalter bis Phase 13.6. */
export interface BuildBalance {
  /** Bauzeit für Level 5 je Epoche des Knotens in Sekunden (Index Epoche − 1). */
  l5Sec: number[];
  /** Level 1 dauert diesen Anteil von Level 5; die Level dazwischen wachsen geometrisch. */
  l1Share: number;
  /** Jenseits von Level 5 (Wohnhaus) wächst die Bauzeit je Level nur noch um diesen Faktor. */
  aboveGrowth: number;
  /** Reiche mit Bauzeit (Gebäude); Held, Militär-Einheiten, Wissen, Gilden-Talente und Vermächtnis bauen sofort. */
  realms: Id[];
  /** Kategorien ohne Bauzeit innerhalb dieser Reiche (z. B. Logistik-Verbesserungen). */
  instantCats: Id[];
  /** Bauarbeiter-Plätze im Rathaus je erreichter Epoche (Index Epoche − 1); höchstens 5 in Epoche 10. */
  slots: number[];
  /** Ohne Bauarbeiter baut das Dorf selbst auf einem Bauplatz mit diesem Tempo. */
  noBuilder: number;
  /** Bautempo eines Bauarbeiters je Level (Index Level − 1). */
  levelSpeed: number[];
  /** So viele Aufträge dürfen über die Bauplätze hinaus in der Schlange warten. */
  queueExtra: number;
}

/** Runde 3, Phase 3.6: ein Bauauftrag – Stufe/Level, Bauzeit (s bei Tempo 1), Fortschritt, bezahlte Kosten (für Abbruch). */
export interface BuildOrder {
  id: Id;
  tier: number;
  level: number;
  total: number;
  done: number;
  cost: Record<Id, Decimal>;
  /** Runde 3, Phase 8: Reparatur statt Ausbau – fertig setzt den Schaden auf 0 (Level bleibt). */
  repair?: boolean;
}

/** Runde 3, Phase 8 (SPIELDESIGN 13): Festung – alle Zahlen zu Schaden, Reparatur, Munition und Richtungen. */
/** Runde 3, Phase 9: Breite der Schätzung je Stufe (Anteil der echten Anzahl), Enger je Level, Abweichung der Typ-Angaben. */
export interface ScoutBalance {
  /** Index = Stufe (0–10); Breite der Spanne als Anteil der echten Anzahl (0 = genau). */
  width: number[];
  /** Je Level über 1 wird die Spanne um diesen Anteil enger. */
  narrow: number;
  /** Typ-Angaben bis Stufe 6 liegen höchstens so weit daneben (Anteil). */
  typeError: number;
  /** Ab dieser Stufe genau (Zusammensetzung, Rüstung, Getarnte, Prognose). */
  exactFrom: number;
}

export interface HeroBalance {
  /** Ausdauer: Verlust je Kampfsekunde, Erholung je Sekunde zwischen den Wellen, Leistung leer, Höchstwert mit Boni. */
  staminaDrain: number;
  staminaRegen: number;
  staminaFloor: number;
  staminaFloorMax: number;
  /** Schmuck: Wurf zwischen min und max × Grundwert, × (1 + perStage × (Stufe − 1)); Neuwürfeln kostet Ruhm × Würfe. */
  rollMin: number;
  rollMax: number;
  rollPerStage: number;
  rerollFame: number;
  /** Edelsteine: Chance je gewonnener Welle, sicher bei Bosswellen; Wert × (1 + perAge × (Epoche − 1)). */
  gemChance: number;
  gemPerAge: number;
  /** Rolle gegen Klassen (AS B.9): Nahkampf verlangsamt Getroffene (Torwache), Bonus je Klasse. */
  meleeSlow: number;
  meleeBonus: Record<Id, number>;
  rangedBonus: Record<Id, number>;
}

/** Runde 3, Phase 9: Edelsteinart – Kennzahl und Grundwert (Zufall 0,5–1,5 ×). */
export interface GemDef {
  id: Id;
  name: string;
  key: string;
  amount: number;
}

export interface Gem {
  kind: Id;
  value: number;
}

/** Runde 3, Phase 9 (Spielstand 31): Held – Ausdauer, Schmuck-Würfe, Edelsteine, Sockel; Felder für E9/E10. */
export interface HeroState {
  stamina: number;
  /** Schmuckstück (Grundkennung) → gewürfelte Boni. */
  rolls: Record<Id, Array<{ key: string; value: number; stage: number }>>;
  /** Edelsteine im Beutel. */
  gems: Gem[];
  /** Ausrüstungsteil (Grundkennung) → eingesetzte Steine. */
  sockets: Record<Id, Gem[]>;
  rng: number;
  /** Vorbereitet für Epoche 9 (KI-Hilfe, Vertrauen 0..1) und Epoche 10 (magische Ausrichtung). */
  ai?: { trust: number };
  align?: Id;
}

/** Runde 3, Phase 9 (Spielstand 31): Aufklärung – aktive Stufe (für Anzeige und Laden), Startwert der Schätzungen. */
export interface ScoutState {
  stage: number;
  seed: number;
}

export interface FortBalance {
  /** Abstand der Mauer- und Turmreihen von der Mitte (Meter) für den Kampf; seit Phase 6.5.5 unabhängig von der Kartengröße. */
  rowRadius: Record<string, number>;
  /** Reparatur kostet diesen Anteil der Kosten des aktuellen Levels (× Schaden) … */
  repairShare: number;
  /** … und braucht diesen Anteil der Bauzeit des aktuellen Levels (× Schaden). */
  repairTime: number;
  /** Mauer: Anteil des im Kampf verlorenen Lebens, der als Schaden bleibt; höchstens `wallMaxDmg`. */
  wallKeep: number;
  wallMaxDmg: number;
  /** Zwischen den Wellen bessert die Ausbesserung (Stat `wall.repair`) so viel × je Sekunde aus. */
  restRepair: number;
  /** Türme: Schaden nach einer Niederlage bzw. je verlorenem Mauer-Anteil nach einem Sieg (× Abdeckung der Seite). */
  towerLoss: number;
  towerWin: number;
  /** Niederlage: so viele Gebäude (Grundwert + je Epoche) nehmen `plunderDmg` Schaden; ungeschützte zählen ×`openWeight`. */
  plunder: number;
  plunderPerAge: number;
  plunderDmg: number;
  openWeight: number;
  /** Ohne Munition schießt ein Turm mit diesem Anteil seines Schadens. */
  noAmmo: number;
  /** Abdeckung: Faktor auf den Schaden eines Turms je Winkelabstand zur Angriffsrichtung ([bis Grad, Faktor], aufsteigend). */
  cover: Array<[number, number]>;
  /** Bis zu dieser Epoche kommen die Wellen nur von `side`, danach von allen `sides`. */
  oneSideUntil: number;
  side: number;
  sides: number[];
}

/** Runde 3, Phase 8 (Spielstand 30): Festung – Typ und Spezialisierung je Turmplatz, Schaden je Knoten. */
export interface FortState {
  /** Turmplatz → gewählter Typ (fehlt = automatisch der stärkste) und gekaufte Spezialisierung (Option des Typs). */
  slots: Record<Id, { type?: Id; spec?: Id }>;
  /** Schaden je Knoten (Grundkennung bei Stufen): 0 = heil, 1 = zerstört. */
  dmg: Record<Id, number>;
  /** Zufall für Plünderungen (mulberry32). */
  rng: number;
}

export interface ArmyBalance {
  /** Ausgerüstete Soldaten: Faktor auf Angriff, Verteidigung, Leben und Ausbildungszeit. */
  gearAtk: number;
  gearDef: number;
  gearHp: number;
  gearTime: number;
  /** Anteil der verlorenen Lebenspunkte der Armee, der Soldaten das Leben kostet (Rest: verwundet, erholt sich). */
  deathShare: number;
  /** Ausgerüstete sterben seltener (Faktor auf ihre Verluste). */
  gearDeath: number;
  /** Höchstens dieser Anteil Verlust wird durch Rettung (Krankenhaus, `army.save%`) verhindert. */
  saveCap: number;
  /** Miliz: Minuten Kampferfahrung je mitgekämpfter Welle. */
  militiaXpPerWave: number;
  /**
   * Runde 3, Phase 6.3: Miliz-Ränge – ab `battles` mitgekämpften Wellen kann der Spieler befördern (Kosten `cost`),
   * `bonus` = Kampfkraft (Angriff und Leben) des Milizionärs. Index 0 = Anfangsrang.
   */
  militiaRanks?: Array<{ name: string; female: string; battles: number; bonus: number; cost?: Record<Id, number> }>;
  /** Runde 3, Phase 6.3: Truppen befördern – Zeit als Anteil der Ausbildung der neuen Einheit, Nahrung als Anteil ihrer Kosten. */
  promoteTime?: number;
  promoteFood?: number;
  /** Nachschub: alle so viele Sekunden gefallene Soldaten nachbestellen, sobald bezahlbar. */
  refillEvery: number;
  /** Runde 3, Phase 3.6: Faktor auf alle Ausbildungszeiten (fehlt = 1). */
  trainMult?: number;
  /**
   * Runde 3, Phase 7 (PK 0.3): Nach jeder Welle geht bei diesem Anteil der ausgerüsteten Soldaten die Ausrüstung
   * kaputt (nach einer Niederlage × `gearWearLose`). Ersatz kommt sofort aus dem Lager, sonst kämpfen sie einfach weiter.
   */
  gearWear: number;
  gearWearLose: number;
  /** Feldküche (Plan 2.2): Nahrung je Soldat und Minute, nur während einer Welle; ohne Nahrung × `hungryAtk` Angriff. */
  battleFood: number;
  hungryAtk: number;
}

export interface ResidentBalance {
  /** Bewohnerplätze ohne Wohnhaus. */
  baseCap: number;
  /**
   * Kosten des zweiten Bewohners (der erste ist gratis). Runde 3, Phase 2.6: Danach steigen die Kosten gleichmäßig
   * (geometrisch) auf Marken zu: Der letzte Bewohner, den ein Epochenaufstieg verlangt, kostet `anchor[Epoche]` × die
   * Lagergrenze der Epoche (siehe `storeRefLevel`).
   */
  cost: Record<Id, number>;
  /** Anteil der Lagergrenze je Epoche (1–10), den der Aufstiegs-Bewohner der Epoche kostet; fehlt eine Epoche, gilt die vorige (vor der ersten: die erste). */
  anchor: Record<number, number>;
  /**
   * Zusatzgüter ab dem n-ten Bewohner (z. B. ab dem 10. Bretter für ein Bett), Grundmenge `cost`, eigener Anker
   * (sonst `anchor`). Mit `made` erst, sobald der Rohstoff einmal hergestellt wurde (Stoff).
   */
  extraCost: Array<{ from: number; cost: Record<Id, number>; made?: boolean; anchor?: Record<number, number> }>;
  /** Lagergrenze einer Epoche: jedes Lager auf der Stufe, die in dieser Epoche frei wird, auf diesem Level, mit der Lager-Forschung der Epoche. */
  storeRefLevel: number;
  /**
   * Hotfix 0.9.9 (Spieltest): Die Lager-Stufen wachsen je Stufe stark; der Bezug nimmt so viele Stufen weniger als in
   * der Epoche frei werden (mindestens Stufe 1) – näher an dem, was Spieler wirklich gebaut haben.
   */
  storeRefStageLag: number;
  /** Hotfix 0.9.9: Kein Gut des nächsten Bewohners kostet mehr als dieser Anteil der aktuellen (füllbaren) Lagergrenze. */
  capShare: number;
  /** 0.9.10: So viele Bewohner zum Höchstpreis, dann muss erst ein Lager (eines der gedeckelten Güter) wachsen. */
  capBuys: number;
  /** Bewohner-Marken für Epochen, deren Aufstieg keine Bewohnerzahl verlangt (Epoche → Bewohnerzahl). */
  marks: Record<number, number>;
  /** Arbeitsplätze eines Kettenglieds je Stufe. */
  slotsPerTier: number;
  /** Leistung eines Arbeitsplatzes ohne Bewohner (0..1). */
  unstaffed: number;
  /**
   * Abweichende Leistung ohne Bewohner je Glied (Grundkennung, gilt für alle Stufen). Runde 3: die Start-Tätigkeiten der
   * Urzeit laufen leer mit 50 %. Seit Phase 3 je Glied statt je Beruf – der Berufsbaum hat Werkplatz und Lagerfeuer zu
   * Startberufen gemacht, ohne dass sie leer schneller werden sollen.
   */
  unstaffedNodes?: Record<Id, number>;
  /**
   * Runde 3, Phase 3: Bewohner-Level 1–5 je Tätigkeit. `levelMin[i]` = Arbeitsminuten für Level i + 2
   * (Level 2 … 5), `levelMult[i]` = Leistung auf Level i + 1.
   */
  levelMin: number[];
  levelMult: number[];
  /** Ab diesem Level ist eine Tätigkeit Hauptberuf (4); andere Tätigkeiten gehen danach nur bis `sideCap` (3). */
  mainLevel: number;
  sideCap: number;
  /** Berufe außerhalb der eigenen Linie (kein Quereinstieg): höchstens dieses Level (1 = Hilfskraft). */
  outsideCap: number;
  /** Abstand, in dem die Produktion die neue Fähigkeit übernimmt (s). */
  learnRefreshSec: number;
  /** Verwundung: Dauer (s) und Anteil der Bewohner bei verlorener Welle; bei Sieg mit wenig Mauer einer. */
  woundSec: number;
  woundShareLose: number;
  woundWallBelow: number;
  /** Startwert des Zufallsgenerators neuer Spiele. */
  seed: number;
}

/** Runde 3, Phase 2.6: Gruppe der Rohstoff-Leiste (feste Reihenfolge, erscheint mit ihrem ersten Gut). */
export interface BarGroupDef {
  id: Id;
  name: string;
  icon: string;
  color: string;
  res: Id[];
  /** Kleiner dargestellt (Wissen & Ruhm). */
  small?: boolean;
}

export interface Content {
  /** Berufe der Gilden und Namenslisten der Bewohner. */
  professions: ProfessionDef[];
  names: { female: string[]; male: string[] };
  resources: ResourceDef[];
  /** Gruppen der Rohstoff-Leiste (Runde 3, Phase 2.6). */
  barGroups: BarGroupDef[];
  storageGroups: StorageGroupDef[];
  realms: RealmDef[];
  categories: CategoryDef[];
  nodes: NodeDef[];
  choices: ChoiceDef[];
  research: ResearchDef[];
  ages: AgeDef[];
  /** Runde 3, Phase 5: Energie-Arten (Ochsen; später Wasser, Wind, Dampf, Strom …). */
  energy?: EnergyDef[];
  /** Rezepte aller Gebäude (fehlt = aus den Effekten der Knoten abgeleitet). */
  recipes?: RecipeDef[];
  balance: Balance;
  /** Kampf-Einstellungen (Grundwerte, Wellen, Gegner). */
  combat: import('./combat').CombatConfig;
  /** Startwerte für neue Spiele. */
  start: { resources?: Record<Id, number>; flags?: Record<string, string>; nodes?: Record<Id, { tier: number; level: number }> };
  /**
   * Inhaltliche Spielstand-Migrationen: saveMigrations[v] wandelt einen Stand der Version v in v + 1 um
   * (z. B. entfallene Rohstoffe umrechnen). Gilt für Versionen, für die die Engine selbst keine Migration hat.
   */
  saveMigrations?: Record<number, (s: any, content: Content) => any>;
}

// ---------------------------------------------------------------- Zustand

export interface NodeState {
  tier: number;
  level: number;
  /** Auslastung 0..1 (fehlt = 100 %). 0 = pausiert. */
  load?: number;
  /** Gewähltes Werkzeug (Verschleiß, Phase 4c); fehlt = Automatik (bestes vorhandenes). */
  tool?: Id;
  /** Gewähltes Rezept (Index in `effects`) bei Gliedern mit mehreren Umwandlungen; fehlt = Automatik (knappstes Erzeugnis). */
  recipe?: number;
  /** Puffer je Gebäude (Runde 3, Phase 1): Eingang und Ausgang je Gut. Zählt nicht zum Lagerbestand. */
  buf?: { in?: Record<Id, number>; out?: Record<Id, number> };
  /** Runde 3, Phase 2.8: abgelöst durch die nächste Stufe (eigener Knoten) – wirkt nicht mehr, zählt aber als gebaut. */
  off?: boolean;
  /**
   * Runde 3, Phase 6: Blockierende Nebenprodukte auf die Halde kippen statt einlagern – das Gebäude steht nie wegen eines
   * vollen Nebenprodukts, arbeitet aber nur mit `Balance.dumpSpeed`.
   */
  dump?: boolean;
}

/** Ein Bewohner: eigene Erfahrung je Beruf (Arbeitsminuten), Arbeitsplatz (Kettenglied), Verwundung. */
export interface Resident {
  id: number;
  name: string;
  female: boolean;
  /** Arbeitsplatz (Knoten) oder null = ohne Arbeit. */
  at: Id | null;
  /** Arbeitsminuten je Beruf. */
  xp: Record<Id, number>;
  /** Verwundet bis (Spielzeit in s). */
  woundedUntil?: number;
  /** Vom Spieler selbst eingeteilt – die Automatik versetzt ihn nicht. */
  fixed?: boolean;
  /**
   * Runde 3, Phase 3: Laufbahn – Hauptberufe in der Reihenfolge, in der sie erreicht wurden (`from` = Vorberuf der
   * Beförderung, `t` = Spielzeit). Der letzte Eintrag ist der Hauptberuf. Leer = noch nicht festgelegt.
   */
  career?: Array<{ job: Id; from?: Id; t: number }>;
  /** Herkunft: Wurzel (Start in Epoche 1–6), später Setzling (Schule) und Pfropfreis (Universität). */
  origin?: 'root' | 'seedling' | 'graft';
  /** Runde 3, Phase 6.3 (Spielstand 28): Wellen, in denen der Bewohner in der Miliz mitgekämpft hat. */
  battles?: number;
  /** Runde 3, Phase 6.3: Miliz-Rang (Index in `balance.army.militiaRanks`, fehlt = 0). */
  mrank?: number;
}

export interface ResidentsState {
  list: Resident[];
  nextId: number;
  /** Zustand des Zufallsgenerators (mulberry32). */
  rng: number;
  /** Neue und freie Bewohner automatisch auf leere Arbeitsplätze setzen. */
  auto: boolean;
  /**
   * 0.9.10 (Spielstand 24): Käufe zum Höchstpreis (`capShare` des Lagers) seit dem letzten Lagerausbau und die
   * Lagergrenzen beim ersten davon. Nach `capBuys` solchen Käufen muss eine dieser Grenzen wachsen.
   */
  capBuys: { n: number; caps: Record<Id, number> };
}

export interface LogEntry {
  t: number;
  text: string;
  kind?: 'discover' | 'level' | 'age' | 'info' | 'warn';
}

export interface GameState {
  version: number;
  /** Spielzeit in Sekunden. */
  time: number;
  /** Zeitpunkt des letzten Speicherns (ms seit Epoch). */
  savedAt: number;
  res: Record<Id, Decimal>;
  nodes: Record<Id, NodeState>;
  /** Lebenszeit-Zähler. */
  stats: Record<string, Decimal>;
  flags: Record<string, string>;
  age: number;
  /** Gewählte Doktrin je Zeitalter. */
  doctrines: Record<number, Id>;
  /** Bereits entdeckte Elemente (für „neu“-Markierungen und Ereignisse). */
  discovered: Record<Id, number>;
  /** Vom Spieler angesehene Elemente. */
  viewed: Record<Id, true>;
  /** Aktive Fähigkeiten: aktiv bis / wieder bereit ab (Spielzeit in s). */
  abilities: Record<Id, { until: number; ready: number }>;
  /** Wellen: nächste Nummer, Bestwert, laufender Kampf, Automatik. */
  waves: WavesState;
  /** Prestige: bleibt über „Neues Zeitalter der Menschheit“ hinweg erhalten. */
  legacy: { runs: number; bestAge: number; bestWave: number; earned: number };
  /** Forschung: erledigt (Zeitpunkt), Warteschlange, Fortschritt der ersten, Heureka-Momente. */
  /** Runde 3, Phase 4: `level` je Forschung (fehlt = 1, wenn `done`), `queue` höchstens 1 aktiv + 1 wartend. */
  research: { done: Record<Id, number>; level: Record<Id, number>; queue: Id[]; progress: number; eureka: Record<Id, number> };
  /** Gilden: Bewohner (ab Spielstand 9). */
  residents: ResidentsState;
  /** Militär: ausgebildete Soldaten, Warteschlange, Nachschub (ab Spielstand 12). */
  army: ArmyState;
  /** Runde 3, Phase 3.6 (Spielstand 21): Bauschlange – die ersten Aufträge (so viele wie Bauplätze) laufen. */
  build: { queue: BuildOrder[] };
  /** Runde 3, Phase 5 (Spielstand 23): Energie – je Gebäude-Linie (Grundkennung) die zugeteilte Energie-Art. */
  energy?: Record<Id, Id>;
  /** Nahrung (Runde 3, Phase 2): Reihenfolge beim Essen je Sammel-Vorrat (fehlt = zuerst, was am schnellsten verdirbt). */
  eatOrder?: Record<Id, Id[]>;
  /** Runde 3, Phase 8 (Spielstand 30): Festung (Turmplätze, Schaden). */
  fort: FortState;
  /** Runde 3, Phase 9 (Spielstand 31). */
  scout: ScoutState;
  hero: HeroState;
  log: LogEntry[];
}

/** Ein Trupp: einfache und ausgerüstete Soldaten; `cp`/`cg` = angefangene Verluste (Bruchteile). */
export interface Troop {
  plain: number;
  geared: number;
  cp?: number;
  cg?: number;
  /** Runde 3, Phase 7: Bruchteil-Übertrag beim Verschleiß der Ausrüstung. */
  cw?: number;
}

/** Ein Ausbildungsauftrag: `n` Soldaten, `left` = Restzeit des ersten in Sekunden. */
export interface TrainOrder {
  unit: Id;
  geared: boolean;
  n: number;
  left: number;
  /** Runde 3, Phase 6.3 (Spielstand 28): Beförderung – die Soldaten kommen aus dieser Einheit (Abbruch: zurück dorthin). */
  from?: Id;
}

export interface ArmyState {
  units: Record<Id, Troop>;
  queue: TrainOrder[];
  /** Nachschub je Einheit: Gefallene werden einfach oder ausgerüstet nachbestellt. */
  refill: Record<Id, 'plain' | 'geared'>;
  /** Noch nachzubestellende Gefallene je Einheit. */
  due: Record<Id, number>;
  /** Angefangene Verwundungen der Miliz (Bruchteil). */
  mcarry?: number;
}

export interface WavesState {
  next: number;
  best: number;
  /** Ruhepause bis (Spielzeit). */
  restUntil: number;
  auto: boolean;
  battle: import('./combat').BattleState | null;
  last: import('./combat').WaveResult | null;
  /** Runde 3, Phase 7 (Spieltest 0.8.0): Kampftempo ×1 oder ×2 (fehlt = 1). */
  speed?: number;
}

export type GameEvent =
  | { type: 'discover'; id: Id; kind: 'realm' | 'category' | 'node' | 'resource' | 'choice' | 'research'; name: string }
  | { type: 'research'; id: Id; name: string; level?: number }
  | { type: 'prestige'; gain: number; runs: number }
  | { type: 'eureka'; id: Id; name: string; text: string }
  | { type: 'choice'; id: Id; option: Id }
  | { type: 'ability'; id: Id }
  | { type: 'waveAnnounced'; wave: number }
  | { type: 'waveStart'; wave: number }
  | { type: 'waveEnd'; result: import('./combat').WaveResult }
  | { type: 'level'; id: Id; tier: number; level: number }
  | { type: 'buildStart'; id: Id; tier: number; level: number }
  | { type: 'built'; id: Id; tier: number; level: number }
  | { type: 'age'; age: number }
  | { type: 'full'; res: Id }
  | { type: 'load'; id: Id; load: number }
  | { type: 'message'; text: string }
  | { type: 'resident'; id: number }
  | { type: 'residentLevel'; id: number; job: Id; level: number }
  | { type: 'promotion'; id: number; job: Id; from: Id }
  /** Runde 3, Phase 6.3: Milizionär kann einen Rang aufsteigen (`ready`) bzw. ist aufgestiegen. */
  | { type: 'rank'; id: number; rank: number; ready: boolean }
  /** Runde 3, Phase 6.3: Truppen befördert (fertig ausgebildet in der neuen Einheit). */
  | { type: 'unitPromoted'; unit: Id; from: Id; n: number };
