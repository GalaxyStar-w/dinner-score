import type { Card, Suit } from './cards';

export type Phase =
  | 'setup'
  | 'original'
  | 'auction1'
  | 'gameA'
  | 'auction2'
  | 'gameB'
  | 'auction3'
  | 'gameC'
  | 'gameD'
  | 'skillActivation'
  | 'final';

export type SkillId =
  | 'parasite'
  | 'blessing'
  | 'doubleDraw'
  | 'annihilate'
  | 'discard'
  | 'trade'
  | 'share'
  | 'steal'
  | 'divine';

export type DrawSource =
  | 'original'
  | 'gameA'
  | 'gameB'
  | 'gameC'
  | 'gameD'
  | 'skill'
  | 'bombRefund';

export interface DrawnCardRecord {
  playerId: string;
  cards: Card[];
  source: DrawSource;
}

export type GameEvent =
  | { id: string; type: 'ADD_PLAYER'; playerId: string; name: string }
  | { id: string; type: 'REMOVE_PLAYER'; playerId: string }
  | { id: string; type: 'SET_BOMB'; playerId: string; cardId: string }
  | { id: string; type: 'TRANSITION_PHASE'; to: Phase }
  | { id: string; type: 'DRAW_CARDS'; playerId: string; cards: Card[]; source: DrawSource }
  | { id: string; type: 'BOMB_EXPLODE_SELF'; ownerId: string; drawnCardId: string }
  | { id: string; type: 'BOMB_EXPLODE_OTHER'; ownerId: string; drawerId: string; drawnCardId: string; discardedCardIds: string[] }
  | { id: string; type: 'PURCHASE_SKILL'; playerId: string; skillId: SkillId; paidCardIds: string[]; cost: number; refundCardIds: string[] }
  | { id: string; type: 'SET_SKILL_TARGET'; playerId: string; skillId: SkillId; target: SkillTarget }
  | { id: string; type: 'APPLY_ANNIHILATE'; suit: Suit; by: string }
  | { id: string; type: 'APPLY_DISCARD_RANK'; cardIds: string[] }
  | { id: string; type: 'APPLY_TRADE'; fromPlayerId: string; toPlayerId: string; giveCardId: string; receiveCardId: string }
  | { id: string; type: 'APPLY_SHARE'; playerId: string; bonus: number; targetIds: string[] }
  | { id: string; type: 'APPLY_STEAL'; playerId: string; stolen: { from: string; cardId: string }[] }
  | { id: string; type: 'APPLY_DIVINE'; playerId: string; cards: Card[] }
  | { id: string; type: 'SET_DRAW_MODE'; mode: 'random' | 'manual' }
  | { id: string; type: 'MARK_SKILL_ACTIVATED'; playerId: string; skillId: SkillId }
  | { id: string; type: 'MARK_SKILL_INVALID'; playerId: string; skillId: SkillId }
  | { id: string; type: 'TRANSACTION_BOUNDARY'; label: string };

export interface SkillTarget {
  playerIds?: string[];
  suit?: Suit;
  ranks?: string[];
  round?: Phase;
  amount?: number;
}

let eventCounter = 0;
export function nextEventId(): string {
  return `ev${eventCounter++}`;
}

export function resetEventCounter(): void {
  eventCounter = 0;
}
