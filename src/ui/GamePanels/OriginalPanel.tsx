import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { OriginalGame } from '../../modules/games/original';
import { useRunGame } from './useRunGame';

export function OriginalPanel() {
  const { engine, state } = useGame();
  const runGame = useRunGame();
  const [draws, setDraws] = useState<Record<string, number>>({});

  const run = () => {
    const instructions = OriginalGame.play(engine, { draws });
    runGame(instructions, 'original', '原始财富结算');
  };

  return (
    <section>
      <h2>{OriginalGame.meta.name}</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>{OriginalGame.meta.description}</p>
      {state.players.map(p => (
        <div key={p.id} className="row">
          <span style={{ width: 100 }}>{p.name}</span>
          <input
            type="number"
            min={0}
            value={draws[p.id] || 0}
            onChange={e => setDraws({ ...draws, [p.id]: Math.max(0, parseInt(e.target.value) || 0) })}
          />
          <span style={{ color: 'var(--muted)', fontSize: 11 }}>张</span>
        </div>
      ))}
      <button onClick={run} style={{ marginTop: 8 }}>执行抽卡</button>
    </section>
  );
}
