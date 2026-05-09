import { useGame } from '../../state/GameContext';
import { useDrawModal } from '../DrawModalContext';
import { executeDrawsRandom, expandInstructions } from '../drawHelpers';
import type { DrawSource } from '../../core/events';
import type { GameDrawInstruction } from '../../modules/games/types';

export function useRunGame() {
  const { engine, state } = useGame();
  const { openManualDraw } = useDrawModal();

  return (baseInstructions: GameDrawInstruction[], source: DrawSource, label: string) => {
    if (state.settings.drawMode === 'random') {
      executeDrawsRandom(engine, baseInstructions, source, label);
    } else {
      // 手动模式：先展开指令，再交给 modal
      const expanded = expandInstructions(engine, baseInstructions, source);
      openManualDraw({
        instructions: expanded,
        source,
        label,
        onApply: () => { /* engine 已在 modal 内完成 dispatch */ },
      });
    }
  };
}
