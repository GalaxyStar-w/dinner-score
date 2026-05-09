import { getCardValue, createCardPool } from '../types/cards';
import type { Card } from '../types/cards';
import type { Player } from '../types/player';

// 卡牌池系统 - 管理整副牌的抽卡
export class CardPool {
  private cards: Card[];
  private discarded: Card[]; // 已弃置的卡牌

  constructor() {
    this.cards = createCardPool();
    this.discarded = [];
  }

  // 洗牌
  shuffle(): void {
    for (let i = this.cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.cards[i], this.cards[j]] = [this.cards[j], this.cards[i]];
    }
  }

  // 抽一张卡
  draw(): Card | null {
    if (this.cards.length === 0) return null;
    return this.cards.pop() || null;
  }

  // 抽多张卡
  drawMultiple(count: number): Card[] {
    const drawn: Card[] = [];
    for (let i = 0; i < count; i++) {
      const card = this.draw();
      if (card) drawn.push(card);
    }
    return drawn;
  }

  // 弃置卡牌
  discard(card: Card): void {
    this.discarded.push(card);
  }

  // 弃置多张卡
  discardMultiple(cards: Card[]): void {
    this.discarded.push(...cards);
  }

  // 将弃置的卡牌返回牌池并洗牌
  reshuffle(): void {
    this.cards.push(...this.discarded);
    this.discarded = [];
    this.shuffle();
  }

  // 获取剩余卡牌数
  remaining(): number {
    return this.cards.length;
  }

  // 获取当前所有卡牌（用于显示）
  getCards(): Card[] {
    return [...this.cards];
  }
}

// Bomb Card 系统
export class BombSystem {
  private playerBombCards: Map<string, Card> = new Map(); // playerId -> bombCard
  private explodedCards: Set<string> = new Set(); // 已爆炸的卡牌 id

  // 设置 bomb card
  setBombCard(playerId: string, card: Card): void {
    this.playerBombCards.set(playerId, card);
  }

  // 获取玩家的 bomb card
  getBombCard(playerId: string): Card | undefined {
    return this.playerBombCards.get(playerId);
  }

  // 检查 bomb card 是否已爆炸
  isExploded(playerId: string): boolean {
    const card = this.playerBombCards.get(playerId);
    if (!card) return false;
    return this.explodedCards.has(card.id);
  }

  // 处理自己抽卡的结果（检查是否抽中自己的 bomb card）
  processSelfDraw(player: Player): {
    exploded: boolean;
    bonus: number;
    droppedDinnerCard: boolean;
  } {
    const result = { exploded: false, bonus: 0, droppedDinnerCard: false };

    if (!player.bombCard || player.bombExploded) return result;

    // 标记为已爆炸（自己抽中）
    this.explodedCards.add(player.bombCard.id);
    player.bombExploded = true;
    result.exploded = true;
    result.bonus = 5; // 自己抽中 +5 分
    result.droppedDinnerCard = true;

    return result;
  }

  // 处理其他玩家抽中某玩家的 bomb card
  // 返回：是否爆炸、损失积分、是否掉落晚餐卡
  processOtherDraw(targetPlayerId: string, targetHand: Card[]): {
    exploded: boolean;
    penalty: number;
    droppedDinnerCard: boolean;
    lostCards: Card[]; // 损失的卡牌
  } {
    const result = { exploded: false, penalty: 0, droppedDinnerCard: false, lostCards: [] as Card[] };

    const bombCard = this.playerBombCards.get(targetPlayerId);
    if (!bombCard) return result;

    // 如果这张 bomb card 还没爆炸
    if (!this.explodedCards.has(bombCard.id)) {
      this.explodedCards.add(bombCard.id);
      result.exploded = true;
      result.droppedDinnerCard = true;

      // 计算损失：卡牌面值积分
      const bombValue = getCardValue(bombCard);
      result.penalty = bombValue;

      // 按顺序弃置卡牌直���积分足够
      let currentPenalty = 0;
      const remainingCards = [...targetHand];
      for (let i = 0; i < remainingCards.length && currentPenalty < bombValue; i++) {
        const card = remainingCards[i];
        currentPenalty += getCardValue(card);
        result.lostCards.push(card);
      }

      result.penalty = currentPenalty;
    }

    return result;
  }

  // 重置（用于新游戏）
  reset(): void {
    this.playerBombCards.clear();
    this.explodedCards.clear();
  }
}

// 获取玩家 bomb card 配置信息
export function getBombCardInfo(players: Player[]): { playerId: string; playerName: string; card: Card }[] {
  const infos: { playerId: string; playerName: string; card: Card }[] = [];
  for (const p of players) {
    if (p.bombCard) {
      infos.push({ playerId: p.id, playerName: p.name, card: p.bombCard });
    }
  }
  return infos;
}