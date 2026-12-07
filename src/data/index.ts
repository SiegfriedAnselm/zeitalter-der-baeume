import type { Content } from '../engine/types';
import { balance } from './balance';
import { resources, storageGroups } from './resources';
import { barGroups } from './bargroups';
import { realms } from './realms';
import { categories } from './categories';
import { woodNodes } from './nodes/wood';
import { foodNodes, herdingNodes } from './nodes/food';
import { saveMigrations } from './migrations';
import { stoneNodes } from './nodes/stone';
import { armoryNodes, reedNodes } from './nodes/items';
import { bronzeNodes, goldNodes, ironNodes } from './nodes/metal';
import { loreNodes } from './nodes/lore';
import { toolNodes } from './nodes/tools';
import { economyNodes } from './nodes/economy';
import { heroChoices, heroNodes } from './nodes/hero';
import { defenseChoices, defenseNodes } from './nodes/defense';
import { buildingNodes, militaryNodes } from './nodes/military';
import { laterNodes } from './nodes/later';
import { faithNodes } from './nodes/faith';
import { research } from './research';
import { legacyChoices, legacyNodes } from './nodes/legacy';
import { ages } from './ages';
import { combat } from './combat';
import { hospitalNode, names, withJobs } from './guilds';
import { weave } from './weave';
import { makeRecipes } from './recipes';
import { fitGatesToEpochs, withLevels } from './levels';

const baseNodes = [...woodNodes, ...foodNodes, ...stoneNodes, ...reedNodes, ...toolNodes, ...armoryNodes, ...bronzeNodes, ...herdingNodes, ...loreNodes, ...ironNodes, ...goldNodes, ...economyNodes, ...heroNodes, ...defenseNodes, ...buildingNodes, hospitalNode, ...militaryNodes, ...laterNodes, ...faithNodes, ...legacyNodes];
// Verflechtung (Kostenleitern, Hürden, Verschleiß, Querverbindungen) vor den Gilden, damit deren Stufen-Hürde dazukommt
const guilds = withJobs(weave(baseNodes), categories);

const allCategories = [...categories, ...guilds.categories];
// Level n = n Ressourcen (Runde 3): aus Grundkosten und Leiter die Güter-Reihenfolge je Stufe bauen
// und Hürden, die nach dem Umhängen auf spätere Epochen zeigen, kürzen
const allNodes = fitGatesToEpochs(withLevels([...guilds.nodes, ...weave(guilds.guildNodes)], allCategories), allCategories, research);

export const content: Content = {
  balance,
  professions: guilds.professions,
  names,
  resources,
  barGroups,
  storageGroups,
  realms,
  categories: allCategories,
  nodes: allNodes,
  recipes: makeRecipes(allNodes, allCategories),
  research,
  choices: [...heroChoices, ...defenseChoices, ...legacyChoices],
  ages,
  combat,
  // Runde 3, Phase 2: Der Wald steht von Anfang an (voll: 40 + 360 Bäume); der Sammler ist der gratis Startberuf
  start: { nodes: { forest: { tier: 1, level: 1 } }, resources: { trees: 400 } },
  saveMigrations,
};
