import type { GameEngine } from '../../core/engine';
import type { Phase, DrawSource } from '../../core/events';

export interface GameModuleDescriptor {
  id: string;
  phase: Phase;
  source: DrawSource;
  name: string;
  description: string;
}

export interface GameDrawInstruction {
  playerId: string;
  count: number;
}

// 每个游戏模块的 play 函数：根据 config 返回每玩家的抽卡数量
export interface GameModule<TConfig = unknown> {
  meta: GameModuleDescriptor;
  // 执行游戏：返回该结算产生的抽卡指令（每个玩家抽几张）
  play(engine: GameEngine, config: TConfig): GameDrawInstruction[];
}
