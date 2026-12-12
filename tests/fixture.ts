import type { Content } from '../src/engine/types';
import { balance } from '../src/data/balance';
import { content } from '../src/data';
import { splitStages } from '../src/data/stages';

/** Kleiner Test-Inhalt, unabhängig von den echten Spieldaten. */
export function fixture(): Content {
  const c = raw();
  // Runde 3, Phase 2.8: Stufen als eigene Knoten wie im echten Inhalt (prod → prod_t2)
  return { ...c, nodes: splitStages(c.nodes, c.categories, c.balance).nodes };
}

function raw(): Content {
  return {
    balance,
    professions: [],
    names: { female: ['Anna'], male: ['Bero'] },
    research: [],
    start: {},
    combat: { ...content.combat, hero: { ...content.combat.hero, atk: 10, aps: 1, hp: 100, range: 1, crit: 0, critDmg: 2 } },
    storageGroups: [{ id: 'g', name: 'Lager' }],
    barGroups: [], // Runde 3, Phase 2.6: keine Leisten-Gruppen im Test-Inhalt
    resources: [
      { id: 'a', name: 'A', baseCap: 50, storage: 'g' },
      { id: 'b', name: 'B', baseCap: 100, storage: 'g' },
      { id: 'c', name: 'C' },
    ],
    realms: [
      { id: 'r1', name: 'R1', desc: '', color: '#000', icon: 'x', ring: 1 },
      { id: 'r2', name: 'R2', desc: '', color: '#000', icon: 'x', ring: 1, unlock: { stat: 'made:b', gte: 10 } },
    ],
    categories: [
      { id: 'c1', realm: 'r1', name: 'K1', desc: '', icon: 'x', ring: 1 },
      { id: 'c2', realm: 'r1', name: 'K2', desc: '', icon: 'x', ring: 2 },
    ],
    nodes: [
      {
        id: 'prod', category: 'c1', name: 'Erzeuger', desc: '', firstFree: true, maxTier: 2,
        effects: [{ type: 'produce', res: 'a', perMin: 10 }],
        cost: { tiers: [{ a: 10 }, { b: 10 }] },
      },
      {
        id: 'conv', category: 'c1', name: 'Wandler', desc: '', unlock: { stat: 'made:a', gte: 20 }, maxTier: 1,
        effects: [{ type: 'convert', input: { a: 1 }, output: { b: 2 }, perMin: 30 }],
        cost: { tiers: [{ a: 5 }] },
      },
      {
        id: 'store', category: 'c1', name: 'Lager', desc: '', unlock: { node: 'conv' }, maxTier: 1,
        effects: [{ type: 'storage', group: 'g', amount: 100 }],
        cost: { tiers: [{ b: 20 }] },
      },
      {
        id: 'boost', category: 'c1', name: 'Bonus', desc: '', maxTier: 1,
        effects: [{ type: 'stat', key: 'prod%:a', amount: 0.5, growth: 1 }],
        cost: { tiers: [{ c: 1 }] },
      },
      {
        id: 'skill', category: 'c1', name: 'Fähigkeit', desc: '', ability: { cooldown: 30, duration: 10 }, maxTier: 1,
        effects: [{ type: 'stat', key: 'prod%:a', amount: 1 }],
        cost: { tiers: [{ c: 1 }] },
      },
    ],
    choices: [
      {
        id: 'pick', category: 'c1', name: 'Wahl', desc: '',
        options: [
          { id: 'x', name: 'X', desc: '', effects: [{ type: 'stat', key: 'prod%:a', amount: 1 }] },
          { id: 'y', name: 'Y', desc: '', effects: [] },
        ],
      },
    ],
    ages: [
      { n: 1, name: 'Z1', color: '#000', cost: {}, wave: 0, doctrines: [], desc: '' },
      {
        n: 2, name: 'Z2', color: '#000', cost: { b: 10 }, wave: 0, desc: '', // Runde 3, Phase 4: Tribut statt Gesamtlevel
        doctrines: [{ id: 'd1', name: 'D1', desc: '', effects: [{ type: 'stat', key: 'prod%:*', amount: 1 }] }],
      },
    ],
  };
}
