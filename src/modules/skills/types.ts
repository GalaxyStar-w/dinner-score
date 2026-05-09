import type { GameEngine } from '../../core/engine';
import type { SkillId, SkillTarget } from '../../core/events';

export interface SkillDescriptor {
  id: SkillId;
  name: string;
  stage: 1 | 2 | 3;
  activationPriority: number | null;   // 角标 1-6；null = 被动（拍得即生效/对应时机触发）
  description: string;
}

export interface SkillConfigUI {
  // UI 选择目标时的字段要求
  needsPlayers?: { min: number; max: number; label: string };
  needsSuit?: boolean;
  needsRanks?: { count: number; label: string };
  needsRound?: boolean;
  needsAmount?: boolean;
}

export interface SkillModule {
  meta: SkillDescriptor;
  configUI: SkillConfigUI;
  // 结算触发（仅对有角标的技能）
  resolve?(engine: GameEngine, playerId: string, target: SkillTarget): void;
}
