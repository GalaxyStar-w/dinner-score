import { useGame } from '../state/GameContext';
import type { Phase } from '../core/events';

const PHASES: { id: Phase; name: string }[] = [
  { id: 'setup', name: '准备' },
  { id: 'original', name: '原始财富' },
  { id: 'auction1', name: '拍卖Ⅰ' },
  { id: 'gameA', name: '游戏A' },
  { id: 'auction2', name: '拍卖Ⅱ' },
  { id: 'gameB', name: '游戏B' },
  { id: 'auction3', name: '拍卖Ⅲ' },
  { id: 'gameC', name: '游戏C' },
  { id: 'gameD', name: '游戏D' },
  { id: 'skillActivation', name: '技能发动' },
  { id: 'final', name: '最终结算' },
];

export function PhaseController() {
  const { engine, state } = useGame();
  const currentIdx = PHASES.findIndex(p => p.id === state.phase);

  const switchTo = (phase: Phase) => {
    engine.beginTransaction(`切换到${phase}`);
    engine.dispatch({ type: 'TRANSITION_PHASE', to: phase });
    engine.commit();
  };

  return (
    <div className="phase-bar">
      {PHASES.map((p, i) => (
        <button
          key={p.id}
          className={`phase-btn ${p.id === state.phase ? 'active' : i < currentIdx ? 'done' : ''}`}
          onClick={() => switchTo(p.id)}
        >
          {i + 1}. {p.name}
        </button>
      ))}
    </div>
  );
}
