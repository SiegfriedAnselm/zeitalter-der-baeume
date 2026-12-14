import { professions } from './guilds';

/** Runde 3, Phase 2.6: Namen der Güter-Gruppen (`ResourceDef.group`) in Bedingungen wie „5 Werkzeuge hergestellt“. */
export const resGroupNames: Record<string, string> = { tools: 'Werkzeuge', preserved: 'haltbare Nahrung' };

/** Anzeigetexte für Kennzahlen aus `stat`-Effekten. */
export interface StatLabel {
  name: string;
  /** pct = als Prozent anzeigen (0,1 → +10 %), num = Zahl, sec = Sekunden, h = Stunden. */
  fmt: 'pct' | 'num' | 'sec' | 'h';
}

export const statLabels: Record<string, StatLabel> = {
  'prod%:*': { name: 'Produktion aller Rohstoffe', fmt: 'pct' },
  'x:delivery': { name: 'Lieferung aus den Abbauzonen', fmt: 'pct' },
  'cost%:*': { name: 'Kosten aller Knoten', fmt: 'pct' },
  offlineHours: { name: 'Offline-Zeit', fmt: 'h' },
  'residents.cap': { name: 'Plätze für Bewohner', fmt: 'num' },
  'heal%': { name: 'Heiltempo Verwundeter', fmt: 'pct' },
  'storage%:*': { name: 'Lagerplatz überall', fmt: 'pct' },
  'power%': { name: 'Kampfkraft', fmt: 'pct' },
  'hero.atk': { name: 'Schaden', fmt: 'num' },
  'hero.atk%': { name: 'Schaden', fmt: 'pct' },
  'hero.aps%': { name: 'Angriffstempo', fmt: 'pct' },
  'hero.range': { name: 'Reichweite', fmt: 'num' },
  'hero.crit': { name: 'Krit.-Chance', fmt: 'pct' },
  'hero.targets': { name: 'Ziele', fmt: 'num' },
  'hero.armorPen': { name: 'Rüstung ignorieren', fmt: 'pct' },
  'hero.airDmg%': { name: 'Schaden gegen Fliegende', fmt: 'pct' },
  'hero.antiAir': { name: 'Trifft Fliegende', fmt: 'num' },
  'hero.hp': { name: 'Leben', fmt: 'num' },
  'hero.armor': { name: 'Rüstung', fmt: 'num' },
  'hero.block': { name: 'Hält Gegner auf', fmt: 'num' },
  'hero.regen': { name: 'Heilung/s', fmt: 'num' },
  'hero.dodge': { name: 'Ausweichen', fmt: 'pct' },
  'hero.dot': { name: 'Gift/s', fmt: 'num' },
  // Runde 3, Phase 9: Ausdauer (Leistung bei leerer Ausdauer) und ihr Verbrauch
  'hero.stamina': { name: 'Ausdauer (Leistung leer)', fmt: 'pct' },
  'hero.staminaDrain%': { name: 'Ausdauer-Verbrauch', fmt: 'pct' },
  'enemy.slow%': { name: 'Gegner verlangsamt', fmt: 'pct' },
  'tower%': { name: 'Turmschaden', fmt: 'pct' },
  'army%': { name: 'Kampfkraft der Einheiten', fmt: 'pct' },
  'wall.hp': { name: 'Mauer-Leben', fmt: 'num' },
  'wall.repair': { name: 'Reparatur/s', fmt: 'num' },
  // Runde 3, Phase 8: Festung
  'wall2.hp': { name: 'Leben der mittleren Mauer', fmt: 'num' },
  'wall3.hp': { name: 'Leben der äußeren Mauer', fmt: 'num' },
  'trap.slow%': { name: 'Gegner am Boden langsamer', fmt: 'pct' },
  'trap.dps': { name: 'Fallenschaden/s', fmt: 'num' },
  'waves.auto': { name: 'Automatische Wellen', fmt: 'num' },
  'fame%': { name: 'Ruhm aus Wellen', fmt: 'pct' },
  'research%': { name: 'Forschungstempo', fmt: 'pct' },
  'ability.cd%': { name: 'Abklingzeit', fmt: 'pct' },
  'start.age': { name: 'Start-Zeitalter', fmt: 'num' },
  'legacy%': { name: 'Vermächtnis-Punkte', fmt: 'pct' },
  'wall.hp%': { name: 'Mauer-Leben', fmt: 'pct' },
  'army.atk%': { name: 'Angriff aller Einheiten', fmt: 'pct' },
  'army.def%': { name: 'Verteidigung aller Einheiten', fmt: 'pct' },
  'army.b_barracks%': { name: 'Angriff der Fußtruppen', fmt: 'pct' },
  'army.b_range%': { name: 'Angriff der Fernkämpfer', fmt: 'pct' },
  'army.b_stable%': { name: 'Angriff der Reiterei', fmt: 'pct' },
  'learn%:*': { name: 'Lerntempo aller Bewohner', fmt: 'pct' },
  'eureka%': { name: 'Heureka-Ziele', fmt: 'pct' },
  'trap%': { name: 'Fallenschaden', fmt: 'pct' },
  'army.cap.b_barracks': { name: 'Plätze für Fußtruppen', fmt: 'num' },
  'army.cap.b_range': { name: 'Plätze für Fernkämpfer', fmt: 'num' },
  'army.cap.b_stable': { name: 'Plätze für Reiter', fmt: 'num' },
  'army.cap.b_workshop': { name: 'Plätze für Kriegsgerät', fmt: 'num' },
  'train%:b_barracks': { name: 'Ausbildungstempo Kaserne', fmt: 'pct' },
  'train%:b_range': { name: 'Ausbildungstempo Schießhaus', fmt: 'pct' },
  'train%:b_stable': { name: 'Ausbildungstempo Stall', fmt: 'pct' },
  'train%': { name: 'Ausbildungstempo', fmt: 'pct' },
  'militia%': { name: 'Kampfkraft der Miliz', fmt: 'pct' },
  'army.save%': { name: 'Gerettete Soldaten (Feldscher)', fmt: 'pct' },
  // Runde 3, Phase 6: Logistik und Wasserkraft
  'carry%': { name: 'Tragkraft der Träger', fmt: 'pct' },
  'energy:water': { name: 'Antriebe (Wasserkraft)', fmt: 'num' },
  'energy%:water': { name: 'Bonus je Wasserrad-Antrieb', fmt: 'pct' },
};

/** Fallback für prod%:<res> und storage%:<gruppe>. */
export function statLabel(key: string, resName: (id: string) => string, groupName: (id: string) => string): StatLabel {
  if (statLabels[key]) return statLabels[key];
  const [kind, id] = key.split(':');
  if (kind === 'prod%') return { name: `Produktion ${resName(id)}`, fmt: 'pct' };
  const job = professions.find((p) => p.id === id)?.name;
  if (kind === 'job%' && job) return { name: `Leistung ${job}`, fmt: 'pct' };
  if (kind === 'learn%' && job) return { name: `Lerntempo ${job}`, fmt: 'pct' };
  if (kind === 'storage%') return { name: `Lagerplatz ${groupName(id)}`, fmt: 'pct' };
  // Runde 3, Phase 5: Verderb (negativ = hält länger) und Energie
  if (kind === 'spoil%') return { name: id === '*' ? 'Verderb überall' : `Verderb ${groupName(id)}`, fmt: 'pct' };
  if (kind === 'energy%') return { name: id === 'ox' ? 'Bonus je Ochse' : `Energie-Bonus ${id}`, fmt: 'pct' };
  if (kind === 'energy') return { name: `Energie-Einheiten ${id}`, fmt: 'num' };
  const sr = /^start:(\w+)$/.exec(key);
  if (sr) return { name: `Start: ${resName(sr[1])}`, fmt: 'num' };
  const un = /^unit\.(\w+)\.(\w+%?)$/.exec(key);
  if (un) {
    const what: Record<string, StatLabel> = {
      size: { name: 'Truppgröße', fmt: 'num' },
      'atk%': { name: 'Angriff', fmt: 'pct' },
      'def%': { name: 'Verteidigung', fmt: 'pct' },
      'hp%': { name: 'Leben', fmt: 'pct' },
      'speed%': { name: 'Tempo', fmt: 'pct' },
    };
    if (what[un[2]]) return what[un[2]];
  }
  const tw = /^tw\.(\w+)\.(\w+%?)$/.exec(key);
  if (tw) {
    const what: Record<string, StatLabel> = {
      dps: { name: 'Schaden/s', fmt: 'num' },
      'dps%': { name: 'Schaden', fmt: 'pct' },
      range: { name: 'Reichweite (m)', fmt: 'num' },
      targets: { name: 'Ziele', fmt: 'num' },
      slow: { name: 'Verlangsamung', fmt: 'pct' },
      'burn%': { name: 'Brand', fmt: 'pct' },
      armorPen: { name: 'Rüstung ignorieren', fmt: 'pct' },
      // Runde 3, Phase 8: Unterstützungstürme
      detect: { name: 'Tarnerkennung (m)', fmt: 'num' },
      shred: { name: 'Rüstung der Gegner', fmt: 'pct' },
      wallHp: { name: 'Mauer-Leben je Turm', fmt: 'num' },
    };
    if (what[tw[2]]) return what[tw[2]];
  }
  // Runde 3, Phase 8: Stärke eines Turmplatzes je Level (× Werte seines Typs)
  if (/^slot\./.test(key)) return { name: 'Turmstärke (× Werte des Typs)', fmt: 'num' };
  return { name: key, fmt: 'num' };
}
