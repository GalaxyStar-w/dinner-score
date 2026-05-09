import type { GameState, Player } from '../state/GameState';
import { getHandValue } from '../state/GameState';

export interface ScoreRow {
  player: Player;
  handPoints: number;   // 手牌面值（扣除堙灭）
  bombSelfBonus: number;
  shareBonus: number;
  totalPoints: number;
  rank: number;
}

export function computeScoreboard(state: GameState): ScoreRow[] {
  const rows: ScoreRow[] = state.players.map(p => {
    const hand = getHandValue(p, state.annihilate.suits);
    return {
      player: p,
      handPoints: hand,
      bombSelfBonus: p.bombSelfBonus,
      shareBonus: p.shareBonus,
      totalPoints: hand + p.bombSelfBonus + p.shareBonus,
      rank: 0,
    };
  });
  rows.sort((a, b) => b.totalPoints - a.totalPoints);
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}

export function splitFeast(rows: ScoreRow[]): { enjoyers: ScoreRow[]; providers: ScoreRow[] } {
  return { enjoyers: rows.slice(0, 4), providers: rows.slice(4) };
}
