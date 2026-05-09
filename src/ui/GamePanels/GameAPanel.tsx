import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { GameA } from '../../modules/games/gameA';
import type { GameAConfig } from '../../modules/games/gameA';
import { useRunGame } from './useRunGame';

export function GameAPanel() {
  const { engine, state } = useGame();
  const runGame = useRunGame();
  const [teams, setTeams] = useState<GameAConfig['teams']>([
    { teamId: 't1', playerIds: [], correctCount: 0 },
    { teamId: 't2', playerIds: [], correctCount: 0 },
    { teamId: 't3', playerIds: [], correctCount: 0 },
  ]);

  const togglePlayer = (teamIdx: number, pid: string) => {
    const newTeams = teams.map((t, i) => {
      if (i !== teamIdx) {
        // 其他队伍中移除
        return { ...t, playerIds: t.playerIds.filter(p => p !== pid) };
      }
      return {
        ...t,
        playerIds: t.playerIds.includes(pid) ? t.playerIds.filter(p => p !== pid) : [...t.playerIds, pid],
      };
    });
    setTeams(newTeams);
  };

  const setCorrect = (idx: number, val: number) => {
    setTeams(teams.map((t, i) => i === idx ? { ...t, correctCount: Math.max(0, Math.min(4, val)) } : t));
  };

  const run = () => {
    const instructions = GameA.play(engine, { teams });
    runGame(instructions, 'gameA', '游戏A结算');
  };

  return (
    <section>
      <h2>{GameA.meta.name}</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>{GameA.meta.description}</p>
      {teams.map((team, ti) => (
        <div key={team.teamId} className="panel" style={{ marginBottom: 8 }}>
          <div className="row">
            <strong>队伍 {ti + 1}</strong>
            <span>答对题数:</span>
            <input
              type="number" min={0} max={4}
              value={team.correctCount}
              onChange={e => setCorrect(ti, parseInt(e.target.value) || 0)}
            />
            <span style={{ color: 'var(--muted)', fontSize: 11 }}>队员 {team.playerIds.length}</span>
          </div>
          <div className="row" style={{ marginTop: 6 }}>
            {state.players.map(p => (
              <label key={p.id} style={{ fontSize: 12, cursor: 'pointer', marginRight: 8 }}>
                <input
                  type="checkbox"
                  checked={team.playerIds.includes(p.id)}
                  onChange={() => togglePlayer(ti, p.id)}
                /> {p.name}
              </label>
            ))}
          </div>
        </div>
      ))}
      <button onClick={run}>执行抽卡</button>
    </section>
  );
}
