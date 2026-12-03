import type { Content } from '../engine/types';
import { balance } from './balance';
import { resources, storageGroups } from './resources';
import { realms } from './realms';
import { categories } from './categories';
import { woodNodes } from './nodes/wood';
import { foodNodes, herdingNodes } from './nodes/food';
import { saveMigrations } from './migrations';
import { stoneNodes } from './nodes/stone';
import { armoryNodes, reedNodes } from './nodes/items';
import { bronzeNodes, goldNodes, ironNodes } from './nodes/metal';
import { loreNodes } from './nodes/lore';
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

const baseNodes = [...woodNodes, ...foodNodes, ...stoneNodes, ...reedNodes, ...armoryNodes, ...bronzeNodes, ...herdingNodes, ...loreNodes, ...ironNodes, ...goldNodes, ...economyNodes, ...heroNodes, ...defenseNodes, ...buildingNodes, hospitalNode, ...militaryNodes, ...laterNodes, ...faithNodes, ...legacyNodes];
const guilds = withJobs(baseNodes, categories);

export const content: Content = {
  balance,
  professions: guilds.professions,
  names,
  resources,
  storageGroups,
  realms,
  categories: [...categories, ...guilds.categories],
  nodes: [...guilds.nodes, ...guilds.guildNodes],
  research,
  choices: [...heroChoices, ...defenseChoices, ...legacyChoices],
  ages,
  combat,
  start: {},
  saveMigrations,
};
