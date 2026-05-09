import type { Card, Suit } from '../core/cards';
import type { BombState } from '../core/bomb';
import type { DeckState } from '../core/deck';
import type { Phase, SkillId, SkillTarget, GameEvent, DrawSource } from '../core/events';

export interface PlayerSkillOwned {
  skillId: SkillId;
  paidValue: number;
  refundCardIds: string[];
  target?: SkillTarget;
  activated: boolean;
  invalid?: boolean;         // 寄生代价：后续技能视为无效
}

export interface Player {
  id: string;
  name: string;
  handGold: Card[];          // 金卡
  handSilver: Card[];        // 银卡（找零产生）
  dinnerCards: number;       // 晚餐卡（bomb 爆炸掉落）
  drawsBySource: Record<DrawSource, number>;
  skills: PlayerSkillOwned[];
  shareBonus: number;        // 均益获得的直接积分
  bombSelfBonus: number;     // 自己抽中 bomb +5 的累计
  parasiteHost?: string | null;   // 寄生：选择的宿主
  blessingRound?: Phase | null;   // 增福：选择的轮次
  hasDoubleDraw?: boolean;        // 双选标志
}

export interface AnnihilateState {
  suits: Suit[];   // 被堙灭的花色
}

export interface GameSettings {
  drawMode: 'random' | 'manual';
}

export interface GameState {
  phase: Phase;
  players: Player[];
  deck: DeckState;
  bomb: BombState;
  annihilate: AnnihilateState;
  eventLog: GameEvent[];
  settings: GameSettings;
}

export function createEmptyDrawsBySource(): Record<DrawSource, number> {
  return {
    original: 0,
    gameA: 0,
    gameB: 0,
    gameC: 0,
    gameD: 0,
    skill: 0,
    bombRefund: 0,
  };
}

export function createPlayer(id: string, name: string): Player {
  return {
    id,
    name,
    handGold: [],
    handSilver: [],
    dinnerCards: 0,
    drawsBySource: createEmptyDrawsBySource(),
    skills: [],
    shareBonus: 0,
    bombSelfBonus: 0,
    parasiteHost: null,
    blessingRound: null,
    hasDoubleDraw: false,
  };
}

export function getHandValue(player: Player, annihilatedSuits: Suit[]): number {
  const all = [...player.handGold, ...player.handSilver];
  return all.reduce((sum, c) => {
    if (annihilatedSuits.includes(c.suit)) return sum;
    return sum + c.value;
  }, 0);
}

export function getPurchaseSpent(player: Player): number {
  // 技能消耗 = 金卡实际扣除的面值（cost）
  return player.skills.reduce((sum, s) => sum + s.paidValue, 0);
}

export function getTotalPoints(player: Player, annihilatedSuits: Suit[]): number {
  return getHandValue(player, annihilatedSuits) + player.bombSelfBonus + player.shareBonus;
}

export function getTotalDraws(player: Player): number {
  return Object.values(player.drawsBySource).reduce((a, b) => a + b, 0);
}
