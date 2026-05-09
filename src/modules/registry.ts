import type { GameModule } from './games/types';
import { OriginalGame } from './games/original';
import { GameA } from './games/gameA';
import { GameB } from './games/gameB';
import { GameC } from './games/gameC';
import { GameD } from './games/gameD';
import type { SkillModule } from './skills/types';
import { Parasite } from './skills/stage1/parasite';
import { Blessing } from './skills/stage1/blessing';
import { DoubleDraw } from './skills/stage1/doubleDraw';
import { Annihilate } from './skills/stage2/annihilate';
import { Discard } from './skills/stage2/discard';
import { Trade } from './skills/stage2/trade';
import { Share } from './skills/stage3/share';
import { Steal } from './skills/stage3/steal';
import { Divine } from './skills/stage3/divine';

const gameModules: Record<string, GameModule<unknown>> = {
  [OriginalGame.meta.id]: OriginalGame as GameModule<unknown>,
  [GameA.meta.id]: GameA as GameModule<unknown>,
  [GameB.meta.id]: GameB as GameModule<unknown>,
  [GameC.meta.id]: GameC as GameModule<unknown>,
  [GameD.meta.id]: GameD as GameModule<unknown>,
};

const skillModules: Record<string, SkillModule> = {
  parasite: Parasite,
  blessing: Blessing,
  doubleDraw: DoubleDraw,
  annihilate: Annihilate,
  discard: Discard,
  trade: Trade,
  share: Share,
  steal: Steal,
  divine: Divine,
};

export function getGameModule(id: string): GameModule<unknown> | undefined {
  return gameModules[id];
}

export function getAllGameModules(): GameModule<unknown>[] {
  return Object.values(gameModules);
}

export function getSkillModule(id: string): SkillModule | undefined {
  return skillModules[id];
}

export function getAllSkills(): SkillModule[] {
  return Object.values(skillModules);
}

export function getSkillsByStage(stage: 1 | 2 | 3): SkillModule[] {
  return Object.values(skillModules).filter(s => s.meta.stage === stage);
}
