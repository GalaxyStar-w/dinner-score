import { useGame } from '../state/GameContext';
import { computeScoreboard, splitFeast } from '../core/scoring';

export function FinalPanel() {
  const { state } = useGame();
  const rows = computeScoreboard(state);
  const { enjoyers, providers } = splitFeast(rows);

  const totalDinnerCards = state.players.reduce((a, p) => a + p.dinnerCards, 0);

  return (
    <section>
      <h2>🎉 最终结算</h2>

      <div className="panel" style={{ background: '#d4a72c14', borderColor: 'var(--gold)' }}>
        <h3 style={{ color: 'var(--gold)' }}>【盛宴享受者】前 4 名</h3>
        {enjoyers.map(r => (
          <div key={r.player.id} className="row" style={{ margin: '4px 0' }}>
            <strong style={{ color: 'var(--gold)', width: 30 }}>#{r.rank}</strong>
            <span style={{ width: 100, fontWeight: 600 }}>{r.player.name}</span>
            <span>{r.totalPoints} 分</span>
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>
              (手牌 {r.handPoints} + 自爆 {r.bombSelfBonus} + 均益 {r.shareBonus})
            </span>
          </div>
        ))}
      </div>

      <div className="panel" style={{ marginTop: 8 }}>
        <h3 style={{ color: 'var(--muted)' }}>【盛宴供应者】</h3>
        {providers.map(r => (
          <div key={r.player.id} className="row" style={{ margin: '4px 0' }}>
            <span style={{ width: 30 }}>#{r.rank}</span>
            <span style={{ width: 100 }}>{r.player.name}</span>
            <span>{r.totalPoints} 分</span>
          </div>
        ))}
      </div>

      <div className="panel" style={{ marginTop: 8 }}>
        <h3>🍴 晚餐卡总数: {totalDinnerCards}</h3>
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>
          每位爆炸的 bomb 掉落 1 张晚餐卡，用于【榜单结算-点餐】环节由供应者点菜
        </div>
        {state.players.filter(p => p.dinnerCards > 0).map(p => (
          <div key={p.id} style={{ fontSize: 12 }}>
            {p.name}: {p.dinnerCards} 张晚餐卡
          </div>
        ))}
      </div>
    </section>
  );
}
