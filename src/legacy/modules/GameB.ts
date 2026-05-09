import type { GameModule, GameConfig, GameResult } from '../types/game';

// 游戏 b：Yes or No
// 规则：三支队伍比拼，按名次发放积分卡奖励
// 第一名队伍：每人抽取3张
// 第二名队伍：每人抽取1张
// 第三名队伍：不可抽取

export const GameB: GameModule = {
  id: 'gameB',
  name: '竞速',
  stage: 'gameB',
  description: '三支队伍比拼，第一名3张/人，第二名1张/人，第三名0张',

  async play(teams: string[], config?: GameConfig): Promise<GameResult> {
    const rankings: string[] = config?.rankings || [];
    const draws: Record<string, number> = {};

    // 根据名次分配抽卡次数
    for (let i = 0; i < teams.length; i++) {
      const team = teams[i];
      if (i === 0) {
        draws[team] = 3; // 第一名
      } else if (i === 1) {
        draws[team] = 1; // 第二名
      } else {
        draws[team] = 0; // 第三名及以后
      }
    }

    return { draws, metadata: { rankings } };
  }
};

// GameD - 表情包猎手
export const GameD: GameModule = {
  id: 'gameD',
  name: '表情包猎手',
  stage: 'gameD',
  description: '每捕获1个表情+1分，可抽对应数量的晚餐积分卡',

  async play(players: string[], config?: GameConfig): Promise<GameResult> {
    // config 里包含各玩家的捕获数量
    const captures: Record<string, number> = config?.captures || {};
    const draws: Record<string, number> = {};

    for (const player of players) {
      draws[player] = captures[player] || 0;
    }

    return { draws };
  }
};