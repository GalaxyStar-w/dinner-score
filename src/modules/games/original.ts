import type { GameModule } from './types';

export interface OriginalConfig {
  draws: Record<string, number>;   // playerId -> 抽几张
}

export const OriginalGame: GameModule<OriginalConfig> = {
  meta: {
    id: 'original',
    phase: 'original',
    source: 'original',
    name: '原始财富积累',
    description: '2 个小游戏拼盘（单人战）。直接输入每位玩家获得的抽卡数。',
  },
  play(_engine, config) {
    return Object.entries(config.draws).map(([playerId, count]) => ({ playerId, count }));
  },
};
