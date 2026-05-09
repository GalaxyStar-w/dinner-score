// 晚餐积分卡类型
export type CardSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades' | 'joker';
export type CardRank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'joker';
export type JokerColor = 'red' | 'black';

export interface Card {
  id: string;
  suit: CardSuit;
  rank: CardRank;
  jokerColor?: JokerColor;
}

// 获取卡牌积分值
export function getCardValue(card: Card): number {
  if (card.suit === 'joker') {
    return 20; // Joker = 20分
  }
  if (card.rank === 'A') {
    return 1;
  }
  if (card.rank === 'J' || card.rank === 'Q' || card.rank === 'K') {
    return 15;
  }
  // 数字卡 2-10
  return parseInt(card.rank, 10);
}

// 生成一副晚餐积分卡牌
export function createCardPool(): Card[] {
  const cards: Card[] = [];
  const suits: CardSuit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks: CardRank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  let id = 0;
  // 每个花色 A-K
  for (const suit of suits) {
    for (const rank of ranks) {
      cards.push({ id: `${id++}`, suit, rank });
    }
  }
  // 红 Joker 和 黑 Joker
  cards.push({ id: `${id++}`, suit: 'joker', rank: 'joker', jokerColor: 'red' });
  cards.push({ id: `${id++}`, suit: 'joker', rank: 'joker', jokerColor: 'black' });

  return cards;
}

// 卡牌转字符串显示
export function cardToString(card: Card): string {
  const suitSymbols: Record<CardSuit, string> = {
    hearts: '♥',
    diamonds: '♦',
    clubs: '♣',
    spades: '♠',
    joker: 'Joker'
  };
  if (card.suit === 'joker') {
    return `${card.jokerColor === 'red' ? '红' : '黑'} Joker`;
  }
  return `${card.rank}${suitSymbols[card.suit]}`;
}

// 计算手牌积分
export function getHandPoints(hand: Card[]): number {
  return hand.reduce((sum, card) => sum + getCardValue(card), 0);
}