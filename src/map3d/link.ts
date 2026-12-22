// Sprung zwischen Karte und Skillbaum (Runde 3, Phase 1.5). Ohne Browser testbar.

/** Link von der Karte zum Knoten im Skillbaum; `slot` merkt sich den Platz für den Rückweg. */
export function nodeLink(node: string, slot: string): string {
  return `./index.html?node=${encodeURIComponent(node)}&from=karte&slot=${encodeURIComponent(slot)}`;
}

/** Wellen-Reiter: die Karte mit der Wellen-Tafel (Spielerwunsch 0.9.3). */
export function wavesLink(): string {
  return './karte.html?wellen=1';
}

/** Link zurück zur Karte, auf den Platz gerichtet, von dem man kam. */
export function mapLink(slot?: string | null): string {
  return slot ? `./karte.html?slot=${encodeURIComponent(slot)}` : './karte.html';
}

/**
 * Neue Gebäude (im Code gebaut) auf der Karte zeigen? Die Adresse (`?bau=1` / `?bau=0`) geht vor,
 * sonst gilt der Schalter „Gebäude auf der Karte“ aus den Einstellungen (roher Text aus dem localStorage).
 */
export function wantsNewBuildings(search: string, savedSettings: string | null): boolean {
  const p = new URLSearchParams(search).get('bau');
  if (p === '1' || p === '0') return p === '1';
  try {
    return JSON.parse(savedSettings ?? '{}')?.newBuildings === true;
  } catch {
    return false;
  }
}

/** Liest aus der Adresse des Skillbaums, ob man von der Karte kommt. */
export function parseNodeLink(search: string): { node: string; slot: string | null } | null {
  const p = new URLSearchParams(search);
  const node = p.get('node');
  if (!node) return null;
  return { node, slot: p.get('from') === 'karte' ? p.get('slot') : null };
}

/** Link von der Karte zurück ins Dorf: direkt ins laufende Spiel, nicht auf den Startbildschirm. */
export function backLink(): string {
  return './index.html?from=karte';
}

/** Kommt man von der Karte zurück (mit oder ohne Knoten)? */
export function cameFromMap(search: string): boolean {
  return new URLSearchParams(search).get('from') === 'karte';
}
