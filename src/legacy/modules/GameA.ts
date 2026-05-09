import type { GameModule, GameConfig, GameResult } from '../types/game';

// 游戏 a：你还认得 ta 吗？
// 规则：三支队伍比拼，共4题，每题作答正确队伍全员可抽取1张晚餐积分卡

export const GameA: GameModule = {
  id: 'gameA',
  name: '作答',
  stage: 'gameA',
  description: '三支队伍比拼，共4题，每题作答正确队伍全员可抽取1张晚餐积分卡',

  async play(teams: string[], config?: GameConfig): Promise<GameResult> {
    // teams 格式：team1|player1,player2,...;team2|player3,player4,...;team3|player5,player6,...
    // 实际使用时由UI输入每队的正确题数

    const correctCounts: Record<string, number> = config?.correctCounts || {};
    const draws: Record<string, number> = {};

    // 每题正确 = 1张抽卡机会
    for (const team of teams) {
      const correctCount = correctCounts[team] || 0;
      draws[team] = correctCount; // 每题1张
    }

    return { draws };
  },

  getConfigSchema() {
    return {
      type: 'object',
      properties: {
        correctCounts: {
          type: 'object',
          description: '各队伍答对的题数'
        }
      }
    };
  }
};

// 队伍解析工具
export function parseTeams(teamsString: string): { teamId: string; players: string[] }[] {
  // 格式：team1|player1,player2;team2|player3,player4;team3|player5,player6
  const teams: { teamId: string; players: string[] }[] = [];
  const teamParts = teamsString.split(';');

  for (const part of teamParts) {
    const [teamId, playersStr] = part.split('|');
    teams.push({ teamId, players: playersStr.split(',') });
  }

  return teams;
}