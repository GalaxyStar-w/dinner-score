import { useGame } from '../state/GameContext';
import { computeScoreboard, splitFeast } from '../core/scoring';

export function ScoreBoard() {
  const { state } = useGame();
  const rows = computeScoreboard(state);
  const { enjoyers } = splitFeast(rows);
  const enjoyerIds = new Set(enjoyers.map(r => r.player.id));

  return (
    <section className="scoreboard">
      <h2>积分榜（实时）</h2>
      {state.annihilate.suits.length > 0 && (
        <div style={{ fontSize: 11, color: 'var(--danger)', marginBottom: 4 }}>
          堙灭花色: {state.annihilate.suits.join(', ')}
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>#</th><th>玩家</th><th>手牌</th><th>+5</th><th>均益</th><th>总</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.player.id} className={enjoyerIds.has(r.player.id) ? 'enjoyer' : ''}>
              <td>{r.rank}</td>
              <td>{r.player.name}</td>
              <td>{r.handPoints}</td>
              <td>{r.bombSelfBonus > 0 ? '+' + r.bombSelfBonus : '-'}</td>
              <td>{r.shareBonus > 0 ? '+' + r.shareBonus : '-'}</td>
              <td style={{ fontWeight: 600, color: 'var(--gold)' }}>{r.totalPoints}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
        剩余抽卡池: {state.deck.pool.length} · 弃置区: {state.deck.discarded.length}
      </div>
    </section>
  );
}
