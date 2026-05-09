import type { SkillModule } from '../types';

export const Discard: SkillModule = {
  meta: {
    id: 'discard',
    name: '弃点',
    stage: 2,
    activationPriority: 2,
    description: '从手牌公示 2 张不同点数晚餐积分卡，然后弃入积分池。所有持有相同点数的玩家均需弃置对应相同点数的晚餐积分卡。',
  },
  configUI: {
    needsRanks: { count: 2, label: '选择 2 个不同点数' },
  },
  resolve(engine, _playerId, target) {
    if (!target.ranks || target.ranks.length === 0) return;
    // 从所有玩家的手牌找出匹配的 cardIds
    const ids: string[] = [];
    const state = engine.getState();
    for (const p of state.players) {
      for (const c of [...p.handGold, ...p.handSilver]) {
        if (target.ranks.includes(String(c.value))) ids.push(c.id);
      }
    }
    engine.dispatch({ type: 'APPLY_DISCARD_RANK', cardIds: ids });
  },
};
