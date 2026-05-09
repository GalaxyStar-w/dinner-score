import type { SkillModule } from '../types';

export const Blessing: SkillModule = {
  meta: {
    id: 'blessing',
    name: '增福',
    stage: 1,
    activationPriority: null,
    description: '暗自选择一轮为"增福"。该轮若获胜而获得晚餐积分卡时，三倍获得。',
  },
  configUI: {
    needsRound: true,
  },
};
