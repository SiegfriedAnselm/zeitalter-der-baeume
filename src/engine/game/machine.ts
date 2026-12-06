// Kettenglied-Erkennung, gemeinsam für Game und die Module.
import type { NodeDef } from '../types';

/** Kettenglied: stellt etwas her oder wandelt um. */
export function isMachine(n: NodeDef): boolean {
  return n.effects.some((e) => e.type === 'produce' || e.type === 'convert');
}
