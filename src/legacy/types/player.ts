import type { Card } from './cards';
import { getCardValue } from './cards';

// 玩家
export interface Player {
  id: string;
  name: string;
  hand: Card[];           // 手牌
  bombCard: Card | null;  // 设置的 bomb card
  bombExploded: boolean;   // bomb card 是否已爆炸（自己抽中后爆炸）
  scores: PlayerScores;    // 各阶段抽卡次数和积分
  isActive: boolean;      // 是否仍在游戏中
  dinnerCards: number;    // 获得的晚餐卡数量（bomb card触发时掉落）
}

// 各阶段抽卡次数和积分
export interface PlayerScores {
  // 抽卡次数
  draws: {
    original: number;    // 原始财富积累
    skills: number;      // 技能拍卖
    gameA: number;       // 游戏 a
    gameB: number;       // 游戏 b
    gameC: number;       // 游戏 c
    gameD: number;       // 游戏 d
  };
  // 积分（卡牌面值总和）
  points: {
    bonus: number;        // bomb card 奖励 +5
    penalty: number;      // bomb card 爆炸损失
    skills: number;      // 技能拍卖消耗（用于购买技能）
  };
  totalPoints: number;    // 总积分（手牌积分 + bonus - penalty - skills消耗）
  totalDraws: number;   // 总抽卡次数
}

// 创建玩家
export function createPlayer(id: string, name: string): Player {
  return {
    id,
    name,
    hand: [],
    bombCard: null,
    bombExploded: false,
    scores: {
      draws: {
        original: 0,
        skills: 0,
        gameA: 0,
        gameB: 0,
        gameC: 0,
        gameD: 0
      },
      points: {
        bonus: 0,
        penalty: 0,
        skills: 0
      },
      totalPoints: 0,
      totalDraws: 0
    },
    isActive: true,
    dinnerCards: 0
  };
}

// 计算手牌积分
export function calculateHandPoints(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + getCardValue(card), 0);
}

// 计算玩家总积分 = 手牌积分 + bonus - penalty - skills消耗
export function calculateTotal(player: Player): number {
  const handPoints = calculateHandPoints(player.hand);
  const bonus = player.scores.points.bonus;
  const penalty = player.scores.points.penalty;
  const skills = player.scores.points.skills;
  return handPoints + bonus - penalty - skills;
}

// 计算总抽卡次数
export function calculateTotalDraws(player: Player): number {
  const d = player.scores.draws;
  return d.original + d.skills + d.gameA + d.gameB + d.gameC + d.gameD;
}

// 更新玩家积分
export function updatePlayerPoints(player: Player): void {
  player.scores.totalPoints = calculateTotal(player);
  player.scores.totalDraws = calculateTotalDraws(player);
}