import type { Card } from './cards';
import { createGoldenDeck } from './cards';

export interface DeckState {
  pool: Card[];       // 抽取卡池
  discarded: Card[];  // 弃置区
}

export function createDeckState(): DeckState {
  return {
    pool: shuffle(createGoldenDeck()),
    discarded: [],
  };
}

export function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function drawFromPool(state: DeckState, count: number): { drawn: Card[]; state: DeckState } {
  let pool = [...state.pool];
  let discarded = [...state.discarded];
  const drawn: Card[] = [];
  for (let i = 0; i < count; i++) {
    if (pool.length === 0) {
      if (discarded.length === 0) break;
      pool = shuffle(discarded);
      discarded = [];
    }
    const card = pool.shift();
    if (card) drawn.push(card);
  }
  return { drawn, state: { pool, discarded } };
}

export function returnCardsToPool(state: DeckState, cards: Card[]): DeckState {
  return {
    pool: shuffle([...state.pool, ...cards]),
    discarded: state.discarded,
  };
}

export function discardCards(state: DeckState, cards: Card[]): DeckState {
  return {
    pool: state.pool,
    discarded: [...state.discarded, ...cards],
  };
}

export function removeCardById(state: DeckState, cardId: string): { card: Card | null; state: DeckState } {
  const idxPool = state.pool.findIndex(c => c.id === cardId);
  if (idxPool >= 0) {
    const card = state.pool[idxPool];
    const pool = [...state.pool.slice(0, idxPool), ...state.pool.slice(idxPool + 1)];
    return { card, state: { ...state, pool } };
  }
  const idxDisc = state.discarded.findIndex(c => c.id === cardId);
  if (idxDisc >= 0) {
    const card = state.discarded[idxDisc];
    const discarded = [...state.discarded.slice(0, idxDisc), ...state.discarded.slice(idxDisc + 1)];
    return { card, state: { ...state, discarded } };
  }
  return { card: null, state };
}

export function remaining(state: DeckState): number {
  return state.pool.length;
}
