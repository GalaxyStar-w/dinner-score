import type { SkillModule } from '../types';

export const Steal: SkillModule = {
  meta: {
    id: 'steal',
    name: '窃贼',
    stage: 3,
    activationPriority: 4,
    description: '选择 3 位玩家，从他们持有卡牌中各抽取 1 张加入自己的手牌。',
  },
  configUI: {
    needsPlayers: { min: 3, max: 3, label: '选择 3 位玩家' },
  },
  resolve(engine, playerId, target) {
    if (!target.playerIds) return;
    const state = engine.getState();
    const stolen: { from: string; cardId: string }[] = [];
    for (const fromId of target.playerIds) {
      const p = state.players.find(pp => pp.id === fromId);
      if (!p) continue;
      const all = [...p.handGold, ...p.handSilver];
      if (all.length === 0) continue;
      const picked = all[Math.floor(Math.random() * all.length)];
      stolen.push({ from: fromId, cardId: picked.id });
    }
    engine.dispatch({ type: 'APPLY_STEAL', playerId, stolen });
  },
};
