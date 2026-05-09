import type { GameModule } from './types';

export type EliminationRound = 0 | 1 | 2 | 3;  // 0=未淘汰

export interface GameCConfig {
  realSpeakerId: string;
  fakeSpeakerIds: string[];      // 3 位假演说家
  juryIds: string[];
  realEliminatedRound: EliminationRound;
  // 当 realEliminatedRound===3 时，仍在线假演说家合计 5 次自分
  // fakeDistribution: fakeSpeakerId -> 分到的抽卡数
  fakeDistribution?: Record<string, number>;
}

export const GameC: GameModule<GameCConfig> = {
  meta: {
    id: 'gameC',
    phase: 'gameC',
    source: 'gameC',
    name: '游戏 C：真假演说家',
    description: '真假演说家 + 庭审团，根据真演说家被淘汰的轮次分配抽卡。',
  },
  play(_engine, config) {
    const instructions: { playerId: string; count: number }[] = [];
    const { realSpeakerId, fakeSpeakerIds, juryIds, realEliminatedRound, fakeDistribution } = config;
    if (realEliminatedRound === 0) {
      // 真未淘汰
      instructions.push({ playerId: realSpeakerId, count: 3 });
      for (const pid of juryIds) instructions.push({ playerId: pid, count: 2 });
    } else if (realEliminatedRound === 1) {
      for (const pid of fakeSpeakerIds) instructions.push({ playerId: pid, count: 1 });
    } else if (realEliminatedRound === 2) {
      for (const pid of fakeSpeakerIds) instructions.push({ playerId: pid, count: 2 });
    } else if (realEliminatedRound === 3) {
      // 合计 5 次，由用户配置
      const dist = fakeDistribution || {};
      for (const pid of fakeSpeakerIds) {
        instructions.push({ playerId: pid, count: dist[pid] || 0 });
      }
    }
    return instructions;
  },
};
