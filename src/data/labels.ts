/** Anzeigetexte für Kennzahlen aus `stat`-Effekten. */
export interface StatLabel {
  name: string;
  /** pct = als Prozent anzeigen (0,1 → +10 %), num = Zahl, sec = Sekunden, h = Stunden. */
  fmt: 'pct' | 'num' | 'sec' | 'h';
}

export const statLabels: Record<string, StatLabel> = {
  'prod%:*': { name: 'Produktion aller Rohstoffe', fmt: 'pct' },
  'cost%:*': { name: 'Kosten aller Knoten', fmt: 'pct' },
  offlineHours: { name: 'Offline-Zeit', fmt: 'h' },
  'storage%:*': { name: 'Lagerplatz überall', fmt: 'pct' },
  'power%': { name: 'Kampfkraft', fmt: 'pct' },
};

/** Fallback für prod%:<res> und storage%:<gruppe>. */
export function statLabel(key: string, resName: (id: string) => string, groupName: (id: string) => string): StatLabel {
  if (statLabels[key]) return statLabels[key];
  const [kind, id] = key.split(':');
  if (kind === 'prod%') return { name: `Produktion ${resName(id)}`, fmt: 'pct' };
  if (kind === 'storage%') return { name: `Lagerplatz ${groupName(id)}`, fmt: 'pct' };
  return { name: key, fmt: 'num' };
}
