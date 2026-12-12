// Runde 3, Phase 7 (Plan 6.5, Punkt 4): Darstellung „Nach Tageszeit“ – hell zwischen Sonnenauf- und -untergang.
// Grob nach Datum für Mitteleuropa (50° Nord), ohne Standortabfrage (keine Berechtigung nötig). Die 3D-Karte kann
// dieselben Zeiten für Sonnenstand, Dämmerung und Nacht nutzen (Phase 6.5).

/** Geografische Breite für die Schätzung (Mitteleuropa). */
const LAT = 50;

/** Sonnenauf- und -untergang in Stunden Ortszeit (z. B. 7,9 und 16,3) für ein Datum. */
export function sunTimes(date: Date): { rise: number; set: number } {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date.getTime() - start.getTime()) / 86400000);
  const decl = (23.44 * Math.PI) / 180 * Math.sin((2 * Math.PI * (284 + day)) / 365);
  const phi = (LAT * Math.PI) / 180;
  const cosH = Math.max(-1, Math.min(1, -Math.tan(phi) * Math.tan(decl)));
  const half = (Math.acos(cosH) * 180) / Math.PI / 15; // halbe Tageslänge in Stunden
  // Sonnenhöchststand in Mitteleuropa etwa 12:30 Normalzeit, mit Sommerzeit eine Stunde später
  const jan = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
  const jul = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
  const dst = date.getTimezoneOffset() < Math.max(jan, jul) ? 1 : 0;
  const noon = 12.5 + dst;
  return { rise: noon - half, set: noon + half };
}

/** Ist es zu dieser Zeit hell? */
export function isDaytime(date: Date): boolean {
  const { rise, set } = sunTimes(date);
  const h = date.getHours() + date.getMinutes() / 60;
  return h >= rise && h < set;
}
