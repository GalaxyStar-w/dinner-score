import type { GameModule, GameConfig, GameResult } from '../types/game';

// 游戏 c：真假演说家
// 规则：根据存活轮次决定抽券次数
// 真演讲家：第一轮被淘汰0次，第二轮0次，第三轮0次，未淘汰3次
// 假演讲家：第一轮存活1次，第二轮2次，第三轮5次
// 庭审团：固定2次

interface GameCConfig extends GameConfig {
  // 真演讲家存活轮次（1-3），0表示未淘汰
  realSpeakerAliveRound?: number;
  // 假演讲家存活轮次（1-3）
  fakeSpeakerAliveRound?: number;
  // 是否有庭审团参与
  hasJury?: boolean;
}

// 真演讲家抽券次数
function getRealSpeakerDraws(aliveRound: number): number {
  if (aliveRound === 0) return 3;  // 未被淘汰
  return 0;  // 被淘汰
}

// 假演讲家抽券次数
function getFakeSpeakerDraws(aliveRound: number): number {
  if (aliveRound === 0) return 0;
  if (aliveRound === 1) return 1;  // 第一轮存活
  if (aliveRound === 2) return 2;  // 第二轮存活
  if (aliveRound === 3) return 5; // 第三轮存活
  return 0;
}

export const GameC: GameModule = {
  id: 'gameC',
  name: '真假演说家',
  stage: 'gameC',
  description: '真假演说家游戏，根据存活轮次决定抽券次数：真演讲家未淘汰3次，第一/二/三轮被淘汰0次；假演讲家第一轮1次，第二轮2次，第三轮5次；庭审团2次',

  async play(players: string[], config?: GameConfig): Promise<GameResult> {
    const cfg = config as GameCConfig;
    const draws: Record<string, number> = {};

    // 假设 players[0] 是真演讲家，players[1-3] 是假演讲家，players[4+] 是庭审团
    let playerIndex = 0;

    // 真演讲家
    if (players.length > 0) {
      draws[players[playerIndex]] = getRealSpeakerDraws(cfg.realSpeakerAliveRound || 0);
      playerIndex++;
    }

    // 假演讲家（最多3个）
    const fakeCount = Math.min(3, players.length - playerIndex);
    for (let i = 0; i < fakeCount; i++) {
      draws[players[playerIndex]] = getFakeSpeakerDraws(cfg.fakeSpeakerAliveRound || 0);
      playerIndex++;
    }

    // 庭审团（剩下所有玩家）
    if (cfg.hasJury) {
      while (playerIndex < players.length) {
        draws[players[playerIndex]] = 2;
        playerIndex++;
      }
    }

    return { draws };
  }
};