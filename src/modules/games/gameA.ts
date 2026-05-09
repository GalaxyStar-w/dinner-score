import type { GameModule } from './types';

export interface GameAConfig {
  teams: { teamId: string; playerIds: string[]; correctCount: number }[];
}

export const GameA: GameModule<GameAConfig> = {
  meta: {
    id: 'gameA',
    phase: 'gameA',
    source: 'gameA',
    name: '游戏 A：你还认得 ta 吗？',
    description: '三支队伍比拼，共 4 题。每题作答正确，该队全员各抽 1 张。',
  },
  play(_engine, config) {
    const instructions: { playerId: string; count: number }[] = [];
    for (const team of config.teams) {
      for (const pid of team.playerIds) {
        instructions.push({ playerId: pid, count: team.correctCount });
      }
    }
    return instructions;
  },
};
