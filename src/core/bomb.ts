import type { Card } from './cards';

export interface BombRecord {
  ownerIds: string[];     // 设置该卡为 bomb 的玩家们
  exploded: boolean;
}

export interface BombState {
  // cardId -> BombRecord
  bombs: Record<string, BombRecord>;
}

export function createBombState(): BombState {
  return { bombs: {} };
}

export function setBomb(state: BombState, playerId: string, card: Card): BombState {
  const existing = state.bombs[card.id];
  const bombs = { ...state.bombs };
  if (existing) {
    if (!existing.ownerIds.includes(playerId)) {
      bombs[card.id] = { ...existing, ownerIds: [...existing.ownerIds, playerId] };
    }
  } else {
    bombs[card.id] = { ownerIds: [playerId], exploded: false };
  }
  return { bombs };
}

export function clearPlayerBomb(state: BombState, playerId: string): BombState {
  const bombs: Record<string, BombRecord> = {};
  for (const [cardId, rec] of Object.entries(state.bombs)) {
    const filtered = rec.ownerIds.filter(id => id !== playerId);
    if (filtered.length > 0) bombs[cardId] = { ...rec, ownerIds: filtered };
  }
  return { bombs };
}

export function isBomb(state: BombState, cardId: string): boolean {
  return !!state.bombs[cardId];
}

export function getBombRecord(state: BombState, cardId: string): BombRecord | undefined {
  return state.bombs[cardId];
}

export function markExploded(state: BombState, cardId: string): BombState {
  const rec = state.bombs[cardId];
  if (!rec) return state;
  return { bombs: { ...state.bombs, [cardId]: { ...rec, exploded: true } } };
}

export function getPlayerBombCardId(state: BombState, playerId: string): string | null {
  for (const [cardId, rec] of Object.entries(state.bombs)) {
    if (rec.ownerIds.includes(playerId)) return cardId;
  }
  return null;
}
