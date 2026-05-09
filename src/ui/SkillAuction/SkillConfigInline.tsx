import { useGame } from '../../state/GameContext';
import { getSkillModule } from '../../modules/registry';
import type { SkillId, SkillTarget } from '../../core/events';
import type { Suit } from '../../core/cards';

const ALL_SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];
const SUIT_NAMES: Record<Suit, string> = {
  hearts: '♥红桃', diamonds: '♦方块', clubs: '♣梅花', spades: '♠黑桃', joker: 'Joker',
};

export function SkillConfigInline({
  skillId, target, onChange, excludePlayerId,
}: {
  skillId: SkillId;
  target: SkillTarget;
  onChange: (t: SkillTarget) => void;
  excludePlayerId?: string;
}) {
  const { state } = useGame();
  const mod = getSkillModule(skillId);
  if (!mod) return null;
  const ui = mod.configUI;
  const hasAny = ui.needsPlayers || ui.needsSuit || ui.needsRanks || ui.needsRound || ui.needsAmount;

  if (!hasAny) {
    return <div style={{ fontSize: 12, color: 'var(--muted)' }}>（此技能无需目标，直接发动即可）</div>;
  }

  return (
    <div>
      {ui.needsPlayers && (
        <div style={{ marginBottom: 6 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
            {ui.needsPlayers.label}（需选 {ui.needsPlayers.min}
            {ui.needsPlayers.max !== ui.needsPlayers.min ? `-${ui.needsPlayers.max}` : ''} 位）：
          </div>
          <div className="row">
            {state.players.filter(p => p.id !== excludePlayerId).map(p => {
              const selected = target.playerIds?.includes(p.id) || false;
              return (
                <label key={p.id} style={{ fontSize: 12, marginRight: 8, cursor: 'pointer' }}>
                  <input
                    type="checkbox" checked={selected}
                    onChange={() => {
                      const cur = target.playerIds || [];
                      const next = selected ? cur.filter(x => x !== p.id) : [...cur, p.id];
                      if (ui.needsPlayers && next.length > ui.needsPlayers.max) return;
                      onChange({ ...target, playerIds: next });
                    }}
                  /> {p.name}
                </label>
              );
            })}
          </div>
        </div>
      )}
      {ui.needsSuit && (
        <div style={{ marginBottom: 6 }} className="row">
          <span>花色:</span>
          <select value={target.suit || ''} onChange={e => onChange({ ...target, suit: e.target.value as Suit })}>
            <option value="">选择</option>
            {ALL_SUITS.map(s => <option key={s} value={s}>{SUIT_NAMES[s]}</option>)}
          </select>
        </div>
      )}
      {ui.needsRanks && (
        <div style={{ marginBottom: 6 }} className="row">
          <span>{ui.needsRanks.label}:</span>
          <input
            type="text"
            placeholder="以逗号分隔，如 5,10"
            value={target.ranks?.join(',') || ''}
            onChange={e => onChange({
              ...target,
              ranks: e.target.value.split(',').map(x => x.trim()).filter(Boolean),
            })}
          />
          <span style={{ fontSize: 11, color: 'var(--muted)' }}>面值（如 5,10 表示所有 5 分和 10 分卡）</span>
        </div>
      )}
    </div>
  );
}
