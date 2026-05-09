import { useGame } from '../state/GameContext';
import { CardChip } from './CardChip';
import { getTotalDraws } from '../state/GameState';
import { getSkillModule } from '../modules/registry';

export function PlayerList() {
  const { state } = useGame();
  if (state.players.length === 0) return null;

  return (
    <section>
      <h2>玩家面板</h2>
      {state.players.map(p => {
        const bombCardId = getBombCardId(state, p.id);
        return (
          <div key={p.id} className="player-card">
            <div className="player-card-header">
              <div>
                <span className="player-name">{p.name}</span>
                <span style={{ marginLeft: 8, color: 'var(--muted)', fontSize: 12 }}>
                  抽卡 {getTotalDraws(p)} · 晚餐卡 {p.dinnerCards} · 自爆奖 +{p.bombSelfBonus} · 均益 +{p.shareBonus}
                </span>
              </div>
            </div>
            <div className="hand-row">
              {p.handGold.length === 0 && p.handSilver.length === 0 && (
                <span style={{ color: 'var(--muted)', fontSize: 12 }}>（空）</span>
              )}
              {p.handGold.map(c => <CardChip key={c.id} card={c} isBomb={c.id === bombCardId} />)}
              {p.handSilver.map(c => <CardChip key={c.id} card={c} />)}
            </div>
            {p.skills.length > 0 && (
              <div className="row" style={{ marginTop: 4 }}>
                <span className="stat-chip">技能:</span>
                {p.skills.map((s, i) => {
                  const mod = getSkillModule(s.skillId);
                  const prio = mod?.meta.activationPriority;
                  return (
                    <span key={i} className="stat-chip" style={{ color: s.invalid ? 'var(--danger)' : 'var(--gold)' }}>
                      {prio != null && <span className="skill-badge">{prio}</span>}
                      {mod?.meta.name}
                      {s.invalid && ' (无效)'}
                      {s.activated && ' ✓'}
                    </span>
                  );
                })}
              </div>
            )}
            {(p.parasiteHost || p.blessingRound || p.hasDoubleDraw) && (
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>
                {p.parasiteHost && `寄生宿主: ${state.players.find(pp => pp.id === p.parasiteHost)?.name} | `}
                {p.blessingRound && `增福轮次: ${p.blessingRound} | `}
                {p.hasDoubleDraw && '双选激活 | '}
              </div>
            )}
          </div>
        );
      })}
    </section>
  );
}

function getBombCardId(state: ReturnType<typeof useGame>['state'], playerId: string): string | null {
  for (const [cardId, rec] of Object.entries(state.bomb.bombs)) {
    if (rec.ownerIds.includes(playerId)) return cardId;
  }
  return null;
}
