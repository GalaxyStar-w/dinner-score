import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { GameD } from '../../modules/games/gameD';
import { useRunGame } from './useRunGame';

export function GameDPanel() {
  const { engine, state } = useGame();
  const runGame = useRunGame();
  const [captures, setCaptures] = useState<Record<string, number>>({});

  const run = () => {
    const instructions = GameD.play(engine, { captures });
    runGame(instructions, 'gameD', '游戏D结算');
  };

  return (
    <section>
      <h2>{GameD.meta.name}</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>{GameD.meta.description}</p>
      {state.players.map(p => (
        <div key={p.id} className="row">
          <span style={{ width: 100 }}>{p.name}</span>
          <input
            type="number" min={0} max={3}
            value={captures[p.id] || 0}
            onChange={e => setCaptures({ ...captures, [p.id]: parseInt(e.target.value) || 0 })}
          />
          <span style={{ color: 'var(--muted)', fontSize: 11 }}>张抽卡</span>
        </div>
      ))}
      <button onClick={run} style={{ marginTop: 8 }}>执行抽卡</button>
    </section>
  );
}
