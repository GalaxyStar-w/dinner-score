// 游戏核心系统
import { getCardValue, createCardPool } from '../types/cards';
import type { Card } from '../types/cards';
import type { PlayerSkills } from './Skills';

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  bombCard: Card | null;
  bombExploded: boolean;
  dinnerCards: number;
  draws: { original: number; skills: number; gameA: number; gameB: number; gameC: number; gameD: number };
  skills: PlayerSkills;
  costSpent: number;
  bonus: { self: number; explosion: number };
  annihilatedSuits: string[];
}

export function createPlayer(id: string, name: string): Player {
  return {
    id, name,
    hand: [],
    bombCard: null,
    bombExploded: false,
    dinnerCards: 0,
    draws: { original: 0, skills: 0, gameA: 0, gameB: 0, gameC: 0, gameD: 0 },
    skills: { owned: [], active: [], blessingRound: null },
    costSpent: 0,
    bonus: { self: 0, explosion: 0 },
    annihilatedSuits: []
  };
}

export function getHandPoints(player: Player): number {
  return player.hand.reduce((sum, card) => {
    if (player.annihilatedSuits.includes(card.suit)) return sum;
    return sum + getCardValue(card);
  }, 0);
}

export function getTotalPoints(player: Player): number {
  return getHandPoints(player) + player.bonus.self - player.bonus.explosion - player.costSpent;
}

export function getTotalDraws(player: Player): number {
  return player.draws.original + player.draws.skills + player.draws.gameA + player.draws.gameB + player.draws.gameC + player.draws.gameD;
}

export class CardPool {
  private cards: Card[] = [];
  private discarded: Card[] = [];

  constructor() {
    this.cards = createCardPool();
  }

  shuffle(): void {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  draw(): Card | null {
    return this.cards.pop() || null;
  }

  drawMultiple(count: number): Card[] {
    const drawn: Card[] = [];
    for (let i = 0; i < count; i++) {
      const card = this.draw();
      if (card) drawn.push(card);
    }
    return drawn;
  }

  discard(card: Card): void {
    this.discarded.push(card);
  }

  returnToPool(card: Card): void {
    this.cards.push(card);
  }

  reshuffle(): void {
    this.cards.push(...this.discarded);
    this.discarded = [];
    this.shuffle();
  }

  remaining(): number {
    return this.cards.length;
  }

  reset(): void {
    this.cards = createCardPool();
    this.discarded = [];
  }
}

export class BombSystem {
  private playerBombs: Map<string, Card> = new Map();
  private exploded: Set<string> = new Set();

  setBombCard(playerId: string, card: Card): void {
    this.playerBombs.set(playerId, card);
  }

  getBombCard(playerId: string): Card | undefined {
    return this.playerBombs.get(playerId);
  }

  getAllBombCards(): { playerId: string; card: Card }[] {
    const result: { playerId: string; card: Card }[] = [];
    this.playerBombs.forEach((card, playerId) => {
      result.push({ playerId, card });
    });
    return result;
  }

  checkSelfBomb(playerId: string): { triggered: boolean; bonus: number } {
    const bombCard = this.playerBombs.get(playerId);
    if (!bombCard || this.exploded.has(bombCard.id)) {
      return { triggered: false, bonus: 0 };
    }
    this.exploded.add(bombCard.id);
    return { triggered: true, bonus: 5 };
  }

  checkOtherBomb(playerId: string): { triggered: boolean; penalty: number } {
    const bombCard = this.playerBombs.get(playerId);
    if (!bombCard || this.exploded.has(bombCard.id)) {
      return { triggered: false, penalty: 0 };
    }
    this.exploded.add(bombCard.id);
    return { triggered: true, penalty: getCardValue(bombCard) };
  }

  isExploded(playerId: string): boolean {
    const bombCard = this.playerBombs.get(playerId);
    return bombCard ? this.exploded.has(bombCard.id) : false;
  }

  reset(): void {
    this.playerBombs.clear();
    this.exploded.clear();
  }
}

export type GamePhase =
  | 'setup'
  | 'original'
  | 'skills1_auction'
  | 'gameA'
  | 'skills2_auction'
  | 'gameB'
  | 'skills3_auction'
  | 'gameC'
  | 'gameD'
  | 'skills_activate'
  | 'final';

export const PHASE_NAMES: Record<GamePhase, string> = {
  setup: '准备',
  original: '原始财富积累',
  skills1_auction: '技能拍卖Ⅰ',
  gameA: '游戏A - 作答',
  skills2_auction: '技能拍卖Ⅱ',
  gameB: '游戏B - 竞速',
  skills3_auction: '技能拍卖Ⅲ',
  gameC: '游戏C - 真假演说家',
  gameD: '游戏D - 表情包猎手',
  skills_activate: '技能发动',
  final: '最终结算'
};

export type PhaseAction = 'draw' | 'cost' | 'none';
export const PHASE_ACTIONS: Record<GamePhase, PhaseAction> = {
  setup: 'none',
  original: 'draw',
  skills1_auction: 'cost',
  gameA: 'draw',
  skills2_auction: 'cost',
  gameB: 'draw',
  skills3_auction: 'cost',
  gameC: 'draw',
  gameD: 'draw',
  skills_activate: 'cost',
  final: 'none'
};