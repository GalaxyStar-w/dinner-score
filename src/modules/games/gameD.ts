import type { GameModule } from './types';

export interface GameDConfig {
  captures: Record<string, number>;  // playerId -> 捕获数
}

export const GameD: GameModule<GameDConfig> = {
  meta: {
    id: 'gameD',
    phase: 'gameD',
    source: 'gameD',
    name: '游戏 D：表情包猎手',
    description: '每玩家每捕获 1 个表情 +1 分，按总分抽对应数量晚餐积分卡。',
  },
  play(_engine, config) {
    return Object.entries(config.captures).map(([playerId, count]) => ({ playerId, count }));
  },
};
