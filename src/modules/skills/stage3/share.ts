import type { SkillModule } from '../types';
import { getHandValue } from '../../../state/GameState';

export const Share: SkillModule = {
  meta: {
    id: 'share',
    name: '均益',
    stage: 3,
    activationPriority: 1,
    description: '指定 3 位玩家，获得相当于他们持有总晚餐积分的平均值，直接计入最终榜单（不获得等量积分卡）。',
  },
  configUI: {
    needsPlayers: { min: 3, max: 3, label: '选择 3 位玩家' },
  },
  resolve(engine, playerId, target) {
    if (!target.playerIds || target.playerIds.length !== 3) return;
    const state = engine.getState();
    const sum = target.playerIds.reduce((acc, id) => {
      const p = state.players.find(pp => pp.id === id);
      if (!p) return acc;
      return acc + getHandValue(p, state.annihilate.suits);
    }, 0);
    const avg = Math.floor(sum / 3);
    engine.dispatch({ type: 'APPLY_SHARE', playerId, bonus: avg, targetIds: target.playerIds });
  },
};
