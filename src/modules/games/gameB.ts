import type { GameModule } from './types';

export interface GameBConfig {
  // rankings[0] 第一名队伍，rankings[1] 第二名，rankings[2] 第三名
  rankings: { teamId: string; playerIds: string[] }[];
}

export const GameB: GameModule<GameBConfig> = {
  meta: {
    id: 'gameB',
    phase: 'gameB',
    source: 'gameB',
    name: '游戏 B：Yes or No',
    description: '三支队伍竞速。第一名每人 3 张，第二名每人 1 张，第三名 0 张。',
  },
  play(_engine, config) {
    const perRank = [3, 1, 0];
    const instructions: { playerId: string; count: number }[] = [];
    config.rankings.forEach((team, i) => {
      const n = perRank[i] ?? 0;
      for (const pid of team.playerIds) {
        instructions.push({ playerId: pid, count: n });
      }
    });
    return instructions;
  },
};
