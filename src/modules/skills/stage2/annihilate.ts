import type { SkillModule } from '../types';

export const Annihilate: SkillModule = {
  meta: {
    id: 'annihilate',
    name: '堙灭',
    stage: 2,
    activationPriority: 5,
    description: '选择一种花色进行堙灭。全场所有玩家（含自己）该花色积分卡在最终榜单结算时计 0 分。',
  },
  configUI: {
    needsSuit: true,
  },
  resolve(engine, playerId, target) {
    if (!target.suit) return;
    engine.dispatch({ type: 'APPLY_ANNIHILATE', suit: target.suit, by: playerId });
  },
};
