import type { SkillModule } from '../types';

export const DoubleDraw: SkillModule = {
  meta: {
    id: 'doubleDraw',
    name: '双选',
    stage: 1,
    activationPriority: null,
    description: '每当抽取晚餐积分卡的机会时，改为抽取两张选择其一的方式获得。',
  },
  configUI: {},
};
