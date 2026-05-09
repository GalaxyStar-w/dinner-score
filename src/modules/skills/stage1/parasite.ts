import type { SkillModule } from '../types';

export const Parasite: SkillModule = {
  meta: {
    id: 'parasite',
    name: '寄生',
    stage: 1,
    activationPriority: null,
    description: '选择 1 位不可更改的玩家作为宿主。宿主后续抽卡时你同等获得等量晚餐积分卡。代价：后续技能拍卖中获得的技能视作无效。',
  },
  configUI: {
    needsPlayers: { min: 1, max: 1, label: '宿主' },
  },
};
