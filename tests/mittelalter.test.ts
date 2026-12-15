// Runde 3, Phase 10: Mittelalter und Renaissance (Epoche 5–6) – neue Ketten, Teamjobs, Wind/Hammer/Pumpe, Bücher als
// Forschungs-Ressource, Bedarf der Truppen, Meilensteine
import { describe, expect, it } from 'vitest';
import { content } from '../src/data';
import { Game } from '../src/engine/game';
import { D } from '../src/engine/num';
import { assign, autoAssign, newResident, workInfo } from '../src/engine/residents';
import { ammoSupply } from '../src/engine/game/fort';
import { defenders } from '../src/engine/combat';
import { SAVE_VERSION, deserialize, serialize } from '../src/engine/state';

const atAge = (age: number, nodes: Record<string, [number, number]> = {}) => {
  const g = new Game(content);
  g.state.age = age;
  g.state.residents.auto = false;
  for (const [id, [tier, level]] of Object.entries(nodes)) g.setStage(id, tier, level);
  g.recompute();
  return g;
};

const residents = (g: Game, n: number) => {
  while (g.state.residents.list.length < n) g.state.residents.list.push(newResident(g.state.residents, content));
  return g.state.residents.list.slice(0, n);
};

const NEW5 = ['oats', 'horse', 'manure', 'dyeplants', 'fulledcloth', 'dyedcloth', 'glue', 'beams', 'pitch', 'lime', 'mortar', 'sand', 'bell', 'steeltool', 'chainmail', 'longbow', 'crossbow', 'pikes'];
const NEW6 = ['hardcoal', 'castiron', 'glass', 'lens', 'ink', 'sulfur', 'cannonballs', 'musketballs', 'cannons', 'musket', 'halberd', 'cuirass'];

describe('neue Güter der Epochen 5–6', () => {
  it('jedes Gut hat einen Hersteller und mindestens 3 Abnehmer (Eingang, Kosten, Verschleiß, Tribut, Truppen, Türme, Aufklärung)', () => {
    const g = new Game(content);
    for (const r of [...NEW5, ...NEW6]) {
      expect(g.makersOf(r).length, r).toBeGreaterThan(0);
      const u = g.usedFor(r);
      const users = new Set([...u.inputs, ...u.costs, ...u.wear, ...u.ages.map((a) => 'age' + a)]);
      for (const un of content.combat.units) if (un.train?.cost[r] || un.train?.gear[r] || un.ammo?.[r]) users.add('u:' + un.id);
      for (const t of content.combat.towers) {
        if (t.ammo?.[r]) users.add('tw:' + t.id);
        for (const sp of t.specs ?? []) if (sp.cost[r]) users.add('spec:' + t.id + ':' + sp.id);
      }
      for (const n of content.nodes) if (n.scout?.upkeep[r]) users.add(n.id);
      expect(users.size, r).toBeGreaterThanOrEqual(3);
    }
  });

  it('Mist blockiert das Gestüt ab Epoche 5 und hat drei Abnehmer (Haferfeld, Färbergarten, Salpetersiederei)', () => {
    const g = atAge(5);
    const r = g.recipesByNode.get('stud')![0];
    expect(r.byproducts.manure?.blockedFromAge).toBe(4);
    expect(g.usedFor('manure').inputs).toEqual(expect.arrayContaining(['oatfield', 'dyegarden', 'saltpeterworks']));
  });

  it('Stahlschmiede (Eisen + Holzkohle → Stahl + Schlacke), Hochofen gießt Gusseisen aus Steinkohle', () => {
    const g = new Game(content);
    const steel = g.recipesByNode.get('steelworks')![0];
    expect(steel.input).toEqual({ iron: 2, coal: 2 });
    expect(steel.byproducts.slag).toBeDefined();
    expect(Object.keys(g.recipesByNode.get('blastfurnace')![0].output)).toEqual(['castiron']);
    expect(g.makersOf('hardcoal').map((n) => n.id)).toEqual(['coalpit']);
  });
});

describe('Teamjobs mit Inhalt', () => {
  it('Zweimann-Säge, Großguss, Glashütte, Druckerpresse und Kanonengießerei sind Teamjobs', () => {
    for (const id of ['joiner', 'bellfoundry', 'glassworks', 'printer', 'cannonfoundry']) expect(content.nodes.find((n) => n.id === id)!.team, id).toBe(true);
  });

  it('Zimmerei: zwei Sägen je Stufe (4 Plätze); ein Paar = ein voll besetzter Teamjob, einer allein = nichts', () => {
    const g = atAge(5, { joiner: [1, 1] });
    expect(workInfo(g, 'joiner').slots).toBe(4);
    const [a, b, c] = residents(g, 3);
    assign(g, a.id, 'joiner');
    g.recompute();
    expect(g.teamsAtWork()).toBe(0);
    expect(workInfo(g, 'joiner').factor).toBe(0);
    assign(g, b.id, 'joiner');
    g.recompute();
    expect(g.teamsAtWork()).toBe(1);
    assign(g, c.id, 'joiner');
    g.recompute();
    expect(g.teamsAtWork()).toBe(1);
  });

  it('Automatik besetzt Teamjobs nur paarweise', () => {
    const g = atAge(5, { joiner: [1, 1] });
    g.state.residents.auto = true;
    for (const r of g.state.residents.list) r.at = null;
    residents(g, 1);
    g.recompute();
    autoAssign(g);
    expect(g.state.residents.list.filter((r) => r.at === 'joiner').length).toBe(0);
  });

  it('Meilenstein 5 → 6: vier Teamjobs voll besetzt und zehn Reiter', () => {
    const g = atAge(5, { joiner: [1, 1], bellfoundry: [1, 1] });
    const rs = residents(g, 8);
    rs.slice(0, 4).forEach((r) => assign(g, r.id, 'joiner'));
    rs.slice(4, 8).forEach((r) => assign(g, r.id, 'bellfoundry'));
    g.recompute();
    const ms = () => g.ageInfo().milestone.map((x) => x.ok);
    expect(ms()).toEqual([true, false]);
    g.state.army.units.knight = { plain: 4, geared: 0 };
    g.state.army.units.rider = { plain: 6, geared: 0 };
    g.recompute();
    expect(ms()).toEqual([true, true]);
  });
});

describe('Energie: Wind, Hammer, Pumpe', () => {
  it('Wind schwankt mit der Spielzeit zwischen 50 und 150 % (ohne Zufall, gleich nach dem Laden)', () => {
    const g = atAge(5, { b_windmill: [1, 1], mill: [1, 1] });
    expect(g.energySupply('wind')).toBe(2);
    const seen: number[] = [];
    for (let t = 0; t < 3600; t += 60) {
      g.state.time = t;
      seen.push(g.energySwing('wind'));
    }
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0.5);
    expect(Math.max(...seen)).toBeLessThanOrEqual(1.5);
    expect(Math.max(...seen) - Math.min(...seen)).toBeGreaterThan(0.5);
    g.state.time = 1234;
    const h = new Game(content, deserialize(serialize(g.state), content));
    expect(h.energySwing('wind')).toBe(g.energySwing('wind'));
    expect(g.energySwing('water')).toBe(1);
  });

  it('Windmühle treibt die Mühle: Tempo folgt dem Wind', () => {
    const g = atAge(5, { b_windmill: [1, 1], mill: [1, 1] });
    expect(g.setEnergy('mill', 'wind')).toBe(true);
    g.state.time = 0;
    const f = g.energySwing('wind');
    expect(g.energyRatio('wind')).toBeCloseTo(f);
    expect(g.energizedCount('wind')).toBe(1);
  });

  it('Hammerwerk und Pumpwerk geben je zwei Einheiten; Schmieden und Bergwerke haben Anschluss', () => {
    const g = atAge(6, { hammerworks: [1, 1], pumpworks: [1, 1] });
    expect(g.energySupply('hammer')).toBe(2);
    expect(g.energySupply('pump')).toBe(2);
    const hooks = (k: string) => content.nodes.filter((n) => (n.stage ?? 1) === 1 && n.energy?.[k] !== undefined).map((n) => n.id);
    expect(hooks('hammer')).toEqual(expect.arrayContaining(['steelworks', 'forge', 'weaponsmith', 'toolsmith', 'platery', 'fullingmill']));
    expect(hooks('pump')).toEqual(expect.arrayContaining(['coalpit', 'ironmine', 'leadmine', 'goldmine', 'powdermill']));
    expect(hooks('wind')).toEqual(expect.arrayContaining(['mill', 'sawmill', 'fullingmill', 'joiner', 'papermill']));
  });
});

describe('Bücher als Forschungs-Ressource ab Epoche 6', () => {
  it('vor der Renaissance kosten Forschungen keine Bücher, danach schon (spätere Ringe mehr)', () => {
    const g = atAge(5);
    expect(g.researchBooks('windmills')).toBe(0);
    g.state.age = 6;
    g.recompute();
    expect(g.researchBooks('windmills')).toBe(2);
    expect(g.researchBooks('optics')).toBeGreaterThan(g.researchBooks('windmills'));
    expect(g.researchBooks('optics', 2)).toBeGreaterThan(g.researchBooks('optics', 1));
  });

  it('ohne Bücher blockiert die Forschung; Einreihen nimmt sie, Abbrechen gibt sie zurück; fertig zählt für den Meilenstein', () => {
    const g = atAge(6);
    g.setRes('knowledge', D(1e7));
    const id = 'windmills';
    g.state.discovered[id] = 0;
    g.recompute();
    expect(g.isVisible(id)).toBe(true);
    g.setRes('books', D(0));
    expect(g.researchInfo(id).why).toBe('books');
    g.setRes('books', D(50));
    expect(g.queueResearch(id)).toBeTruthy();
    expect(g.res('books').toNumber()).toBe(48);
    g.cancelResearch(id);
    expect(g.res('books').toNumber()).toBe(50);
  });

  it('Meilenstein 6 → 7: 25 Forschungs-Level mit Büchern und Aufklärung Stufe 5', () => {
    const g = atAge(6);
    const ms = g.content.ages.find((a) => a.n === 7)!.milestone!;
    expect(ms).toEqual([{ stat: 'research.books', gte: 25 }, { node: 'sc_spyglass' }]);
    expect(g.ageInfo().milestone.every((x) => !x.ok)).toBe(true);
    g.state.stats['research.books'] = D(25);
    g.setStage('sc_spyglass', 1, 1);
    g.recompute();
    expect(g.ageInfo().milestone.every((x) => x.ok)).toBe(true);
  });
});

describe('Truppen und Türme der Epochen 5–6', () => {
  it('Ritter brauchen Pferd und Hafer, Musketiere Pulver und Kugeln je Welle; ohne kämpfen sie schwächer', () => {
    const units = new Map(content.combat.units.map((u) => [u.id, u]));
    expect(units.get('knight')!.train!.cost.horse).toBeGreaterThan(0);
    expect(units.get('knight')!.ammo).toEqual({ oats: 2 });
    expect(units.get('musket')!.ammo).toEqual({ gunpowder: 0.5, musketballs: 5 });
    const g = atAge(6);
    g.state.army.units.musket = { plain: 0, geared: 10 };
    g.recompute();
    g.setRes('gunpowder', D(100));
    g.setRes('musketballs', D(100));
    const full = defenders(g, false, 1, false, ammoSupply(g, false).factor).find((d) => d.id === 'u:musket')!.dps;
    g.setRes('gunpowder', D(0));
    g.setRes('musketballs', D(0));
    const sup = ammoSupply(g, false);
    expect(sup.short.gunpowder).toBe(5);
    expect(sup.short.musketballs).toBe(50);
    const empty = defenders(g, false, 1, false, sup.factor).find((d) => d.id === 'u:musket')!.dps;
    expect(empty).toBeCloseTo(full * content.balance.fort.noAmmo);
  });

  it('Pechnase schießt mit Pech, Kanonenturm mit Pulver und Kanonenkugeln', () => {
    const t = new Map(content.combat.towers.map((x) => [x.id, x]));
    expect(t.get('fire')!.ammo).toEqual({ pitch: 2 });
    expect(t.get('cannon')!.ammo).toEqual({ gunpowder: 1, cannonballs: 4 });
  });

  it('neue Einheiten hängen an ihrem Vorgänger (2.8)', () => {
    for (const id of ['u_pike', 'u_xbow', 'u_knight', 'u_halberd', 'u_musket', 'u_cuirassier', 'u_cannon']) expect(content.nodes.some((n) => n.id === id), id).toBe(true);
  });
});

describe('Berufe und Spielstand', () => {
  it('jeder Beruf bis Epoche 6 hat einen Arbeitsplatz', () => {
    const jobs = new Set<string>();
    for (const n of content.nodes) {
      if (n.job) jobs.add(n.job);
      for (const j of Object.values(n.jobFrom ?? {})) jobs.add(j);
    }
    const missing = content.professions.filter((p) => (p.epoch ?? 0) >= 5 && (p.epoch ?? 0) <= 6 && !jobs.has(p.id)).map((p) => p.id);
    expect(missing).toEqual([]);
  });

  it('Phase 10 braucht keine neue Spielstand-Version: ein Stand der Epoche 5 lädt mit Gebäuden und Energie', () => {
    const g = atAge(5, { joiner: [1, 2], b_windmill: [1, 1], mill: [1, 1] });
    g.setEnergy('mill', 'wind');
    const h = new Game(content, deserialize(serialize(g.state), content));
    expect(h.state.version).toBe(SAVE_VERSION);
    expect(h.node('joiner').level).toBe(2);
    expect(h.energyOf('mill')).toBe('wind');
  });
});
