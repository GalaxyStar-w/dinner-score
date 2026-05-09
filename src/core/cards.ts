export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades' | 'joker';
export type Rank = 'A' | '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'joker';
export type CardColor = 'gold' | 'silver';
export type JokerColor = 'red' | 'black';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
  color: CardColor;
  value: number;
  jokerColor?: JokerColor;
}

export const SUIT_LABEL: Record<Suit, string> = {
  hearts: '♥',
  diamonds: '♦',
  clubs: '♣',
  spades: '♠',
  joker: 'Joker',
};

export function rankToValue(rank: Rank): number {
  if (rank === 'A') return 1;
  if (rank === 'J' || rank === 'Q' || rank === 'K') return 15;
  if (rank === 'joker') return 20;
  return parseInt(rank, 10);
}

export function cardLabel(card: Card): string {
  if (card.suit === 'joker') {
    const color = card.jokerColor === 'red' ? '红' : '黑';
    if (card.color === 'silver') return `${color}Joker·银(${card.value})`;
    return `${color}Joker`;
  }
  if (card.color === 'silver') return `${SUIT_LABEL[card.suit]}${card.value}·银`;
  return `${SUIT_LABEL[card.suit]}${card.rank}`;
}

export function createGoldenDeck(): Card[] {
  const cards: Card[] = [];
  const suits: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  let id = 0;
  for (const suit of suits) {
    for (const rank of ranks) {
      cards.push({
        id: `g${id++}`,
        suit,
        rank,
        color: 'gold',
        value: rankToValue(rank),
      });
    }
  }
  cards.push({ id: `g${id++}`, suit: 'joker', rank: 'joker', color: 'gold', value: 20, jokerColor: 'red' });
  cards.push({ id: `g${id++}`, suit: 'joker', rank: 'joker', color: 'gold', value: 20, jokerColor: 'black' });
  return cards;
}

let silverCounter = 0;
export function createSilverCard(params: { suit: Suit; value: number; jokerColor?: JokerColor; id?: string }): Card {
  const id = params.id ?? `s${silverCounter++}`;
  // 面值对应的 rank（保持与金卡一致的显示规则）
  const rank: Rank = valueToRank(params.value);
  return {
    id,
    suit: params.suit,
    rank,
    color: 'silver',
    value: params.value,
    jokerColor: params.jokerColor,
  };
}

export function resetSilverCounter(): void {
  silverCounter = 0;
}

// 合法卡面值集合（金卡上存在的）
export const LEGAL_DENOMINATIONS = [20, 15, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1] as const;

// 面值 → rank 的反推
export function valueToRank(value: number): Rank {
  if (value === 1) return 'A';
  if (value === 15) return 'J';  // 15 分用 J 代表（J/Q/K 同值，任取一个）
  if (value === 20) return 'joker';
  if (value >= 2 && value <= 10) return String(value) as Rank;
  // 非法面值（理论不应到此）
  return String(value) as Rank;
}

/**
 * 把一笔找零金额拆成合法面值的若干张银卡面值数组。
 * 贪心（从大到小），因为 {1..10, 15, 20} 对任何非负整数都能拆出（1 兜底）
 */
export function splitChange(amount: number): number[] {
  const result: number[] = [];
  let remaining = amount;
  for (const d of LEGAL_DENOMINATIONS) {
    while (remaining >= d) {
      result.push(d);
      remaining -= d;
    }
  }
  return result;
}
