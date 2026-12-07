import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';

/** Runde 3, Phase 1: 10 Epochen, Epoche 10 gesperrt. */
describe('10 Epochen', () => {
  it('Namen und Reihenfolge', () => {
    expect(content.ages.map((a) => a.name)).toEqual([
      'Urzeit',
      'Jungsteinzeit',
      'Bronzezeit',
      'Eisenzeit (Antike)',
      'Mittelalter',
      'Renaissance',
      'Industrialisierung',
      'Moderne',
      'Zukunft',
      'Zeitalter der Magie und des Glaubens',
    ]);
    expect(new Set(content.ages.map((a) => a.color)).size).toBe(10);
    // Doktrinen ab der Jungsteinzeit; Epoche 10 (Weihe) kommt mit Phase 13
    for (const a of content.ages.filter((x) => x.n >= 2 && x.n <= 9)) expect(a.doctrines.length, a.name).toBe(3);
  });

  it('Epoche 10 ist sichtbar, aber gesperrt: kein Aufstieg', () => {
    const g = new Game(content);
    g.state.age = 9;
    g.state.res.chips = g.state.res.power = g.state.res.faith = undefined as never;
    const ai = g.ageInfo();
    expect(ai.def?.n).toBe(10);
    expect(ai.locked).toBe(true);
    expect(ai.ok).toBe(false);
    expect(g.ageUp('')).toBe(false);
    expect(g.state.age).toBe(9);
  });

  it('Tabellen je Epoche haben 10 Einträge, Wellenziele 20/60/…/900 stehen bereit', () => {
    const b = content.balance;
    expect(b.offlineEfficiency.length).toBe(10);
    expect(b.ageWaveTargets).toEqual({ 2: 20, 3: 60, 4: 120, 5: 200, 6: 300, 7: 420, 8: 560, 9: 720, 10: 900 });
    for (const e of content.combat.enemies) expect(e.names.length, e.id).toBe(10);
    expect(content.combat.waves.bossNames.length).toBe(10);
    for (const id of ['g_weapon_m', 'g_weapon_r', 'g_armor', 'g_trinket'])
      expect(content.nodes.find((n) => n.id === id)?.tierNames?.length, id).toBe(10);
  });

  it('jede Kategorie, jeder Knoten und jede Forschung liegt in Epoche 1–9 (Epoche 10 bleibt leer)', () => {
    for (const c of content.categories) expect(c.ring, c.id).toBeLessThanOrEqual(9);
    for (const n of content.nodes) expect(n.ring ?? 1, n.id).toBeLessThanOrEqual(9);
    for (const r of content.research) expect(r.ring, r.id).toBeLessThanOrEqual(9);
  });
});

describe('Hürden passen zu den Epochen', () => {
  it('keine Hürde zeigt auf einen Knoten oder eine Forschung einer späteren Epoche als die Stufe, die sie sperrt', () => {
    const cat = new Map(content.categories.map((c) => [c.id, c.ring]));
    const ep = new Map<string, number>();
    for (const n of content.nodes) ep.set(n.id, Math.max(n.ring ?? 0, cat.get(n.category) ?? 1));
    for (const r of content.research) ep.set('research:' + r.id, r.ring);
    const refs = (c: unknown, out: string[] = []): string[] => {
      if (!c || typeof c !== 'object') return out;
      const o = c as Record<string, unknown>;
      if (typeof o.node === 'string') out.push(o.node);
      if (typeof o.flag === 'string' && o.flag.startsWith('research:')) out.push(o.flag);
      for (const k of ['all', 'any', 'of']) if (Array.isArray(o[k])) (o[k] as unknown[]).forEach((x) => refs(x, out));
      return out;
    };
    const bad: string[] = [];
    // Runde 3, Phase 2.8: Jede Stufe ist ein eigener Knoten mit eigener Epoche; die Stufen-Hürde gilt für seine Stufe
    for (const n of content.nodes) {
      const e = ep.get(n.id)!;
      for (const [lv, c] of Object.entries(n.gates?.level ?? {})) for (const r of refs(c)) if ((ep.get(r) ?? 0) > e) bad.push(`${n.id} L${lv} → ${r}`);
      const own = n.gates?.tier?.[n.stage ?? 1];
      if ((n.stage ?? 1) > 1 && own) for (const r of refs(own)) if ((ep.get(r) ?? 0) > e) bad.push(`${n.id} T${n.stage} → ${r}`);
    }
    expect(bad).toEqual([]);
  });
});
