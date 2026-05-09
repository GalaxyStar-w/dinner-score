import type { SkillModule } from '../types';

export const Divine: SkillModule = {
  meta: {
    id: 'divine',
    name: '神赐',
    stage: 3,
    activationPriority: 3,
    description: '从剩余抽奖池中抽取 3 张加入自己的手牌。',
  },
  configUI: {},
  resolve(engine, playerId) {
    const state = engine.getState();
    // 从牌池顶取 3 张（不触发 bomb，因为是技能获得）
    const top3 = state.deck.pool.slice(0, 3);
    engine.dispatch({ type: 'APPLY_DIVINE', playerId, cards: top3 });
  },
};
