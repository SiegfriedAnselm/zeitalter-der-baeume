/**
 * Was ist neu – erscheint auf dem Startbildschirm. Neueste Version zuerst.
 * `newGame`: Nach diesem Update ist ein neues Spiel empfohlen (große Umbauten an Kosten oder Ketten).
 */
export interface ChangelogEntry {
  version: string;
  date: string;
  title: string;
  points: string[];
  newGame?: boolean;
}

export const changelog: ChangelogEntry[] = [
  {
    version: '0.3.0',
    date: '03.12.2026',
    title: 'Startbildschirm',
    points: [
      'Neuer Startbildschirm: weiterspielen, neues Spiel, Spielstand laden, sichern oder löschen.',
      'Offline-Fortschritt wird erst beim Weiterspielen verrechnet.',
    ],
  },
  {
    version: '0.2.0',
    date: '03.12.2026',
    title: 'Umbau Phase 1 und neues Balancing',
    points: [
      'Level wirken multiplikativ, neue Kettenverhältnisse (1 Baum → 5 Stämme → 10 Bretter → 5 Platten).',
      'Auslastungsregler, „Benötigt“-Liste und „Wird gebraucht für“.',
      'Upgrades deutlich teurer; Level 4 und 5 brauchen zusätzliche Rohstoffe.',
      'Offline arbeitet das Dorf mit 20 % Leistung, jedes Zeitalter mehr.',
    ],
    newGame: true,
  },
];

export const appVersion = changelog[0].version;
