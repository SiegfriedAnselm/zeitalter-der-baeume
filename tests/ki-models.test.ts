// Phase 6.6: KI-Modelle – welche Datei bekommt ein Platz?
import { describe, expect, it } from 'vitest';
import { kiModelId, mapSlots } from '../src/data/map';
import { kiVariant } from '../src/map3d/ki';

describe('KI-Modelle auf der Karte', () => {
  it('Modell-ID je Platz wie in gebaeude.json (Hauptgebäude, Wasserräder geteilt)', () => {
    const slot = (id: string) => mapSlots.find((s) => s.id === id)!;
    expect(kiModelId(slot('k_hall'))).toBe('hall');
    expect(kiModelId(slot('s_woodstore'))).toBe('woodstore');
    const wheels = mapSlots.filter((s) => s.node && /^waterwheel\d+$/.test(s.node));
    for (const w of wheels) expect(kiModelId(w)).toBe('waterwheel');
  });

  it('Stufen-Variante zuerst, sonst Grundmodell, sonst keins', () => {
    const m = { modelle: { hall: {}, hall_s2: {}, smithy: {} } };
    expect(kiVariant(m, 'hall', 1)).toBe('hall');
    expect(kiVariant(m, 'hall', 2)).toBe('hall_s2');
    expect(kiVariant(m, 'hall', 5)).toBe('hall_s2');
    expect(kiVariant(m, 'smithy', 3)).toBe('smithy');
    expect(kiVariant(m, 'woodstore', 1)).toBeUndefined();
  });
});
