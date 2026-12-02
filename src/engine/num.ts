import Decimal from 'break_infinity.js';

export { Decimal };
export type Num = Decimal | number | string;

export const D = (v: Num): Decimal => (v instanceof Decimal ? v : new Decimal(v));
export const ZERO = new Decimal(0);

export function dmin(a: Decimal, b: Decimal): Decimal {
  return a.lt(b) ? a : b;
}
export function dmax(a: Decimal, b: Decimal): Decimal {
  return a.gt(b) ? a : b;
}

const SUFFIXES = ['', ' k', ' Mio', ' Mrd', ' Bio', ' Brd', ' Trio', ' Trd'];

export type NumberFormat = 'short' | 'sci';
let numberFormat: NumberFormat = 'short';
export function setNumberFormat(f: NumberFormat) {
  numberFormat = f;
}

function de(n: number, digits: number): string {
  return n.toLocaleString('de-DE', { maximumFractionDigits: digits, minimumFractionDigits: 0 });
}

/** Zahl für die Anzeige: 12 · 12,5 · 1,23 k · 4,5 Mio · 1,23e27. */
export function fmt(v: Num, digits = 2): string {
  const d = D(v);
  if (d.lt(0)) return '−' + fmt(d.neg(), digits);
  const m = d.toNumber();
  if (Number.isFinite(m) && m < 1000) {
    if (m === 0) return '0';
    if (m < 10) return de(Math.floor(m * 100) / 100, Math.min(digits, 2));
    if (m < 100) return de(Math.floor(m * 10) / 10, Math.min(digits, 1));
    return de(Math.floor(m), 0);
  }
  const e = d.exponent;
  if (numberFormat === 'short') {
    const idx = Math.floor(e / 3);
    if (idx < SUFFIXES.length) {
      const scaled = d.mantissa * Math.pow(10, e - idx * 3);
      const dg = scaled < 10 ? 2 : scaled < 100 ? 1 : 0;
      return de(Math.floor(scaled * 10 ** dg) / 10 ** dg, dg) + SUFFIXES[idx];
    }
  }
  return de(Math.floor(d.mantissa * 100) / 100, 2) + 'e' + e;
}

/** Ganze Zahl (abgerundet) für Bestände. */
export function fmtInt(v: Num): string {
  const d = D(v);
  if (d.lt(1000)) return de(Math.floor(d.toNumber()), 0);
  return fmt(d);
}

/** Rate pro Minute aus Rate pro Sekunde. */
export function fmtPerMin(perSec: Num): string {
  return fmt(D(perSec).mul(60)) + '/min';
}

/** Sekunden als „1 h 5 min“, „3 min 12 s“, „8 s“. */
export function fmtTime(sec: number): string {
  if (!Number.isFinite(sec)) return '∞';
  sec = Math.max(0, Math.ceil(sec));
  const d = Math.floor(sec / 86400);
  const h = Math.floor((sec % 86400) / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (d > 0) return `${d} d ${h} h`;
  if (h > 0) return `${h} h ${m} min`;
  if (m > 0) return s ? `${m} min ${s} s` : `${m} min`;
  return `${s} s`;
}

const ROMAN: Array<[number, string]> = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];
export function roman(n: number): string {
  if (n <= 0) return '0';
  if (n >= 4000) return String(n);
  let out = '';
  for (const [v, s] of ROMAN) while (n >= v) { out += s; n -= v; }
  return out;
}
