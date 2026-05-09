import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { GameB } from '../../modules/games/gameB';
import type { GameBConfig } from '../../modules/games/gameB';
import { useRunGame } from './useRunGame';

export function GameBPanel() {
  const { engine, state } = useGame();
  const runGame = useRunGame();
  const [rankings, setRankings] = useState<GameBConfig['rankings']>([
    { teamId: 't1', playerIds: [] },
    { teamId: 't2', playerIds: [] },
    { teamId: 't3', playerIds: [] },
  ]);

  const togglePlayer = (teamIdx: number, pid: string) => {
    const newR = rankings.map((t, i) => {
      if (i !== teamIdx) return { ...t, playerIds: t.playerIds.filter(p => p !== pid) };
      return { ...t, playerIds: t.playerIds.includes(pid) ? t.playerIds.filter(p => p !== pid) : [...t.playerIds, pid] };
    });
    setRankings(newR);
  };

  const run = () => {
    const instructions = GameB.play(engine, { rankings });
    runGame(instructions, 'gameB', '游戏B结算');
  };

  const perRank = ['第一名 每人3张', '第二名 每人1张', '第三名 0张'];

  return (
    <section>
      <h2>{GameB.meta.name}</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>{GameB.meta.description}</p>
      {rankings.map((team, ti) => (
        <div key={team.teamId} className="panel" style={{ marginBottom: 8 }}>
          <div className="row">
            <strong>{perRank[ti]}</strong>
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
