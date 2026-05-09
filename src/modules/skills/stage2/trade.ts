import type { SkillModule } from '../types';

export const Trade: SkillModule = {
  meta: {
    id: 'trade',
    name: '交易',
    stage: 2,
    activationPriority: 6,
    description: '使用你的一张【待交易】卡与一位玩家进行交易（从其全部卡中随机抽取）。不满意可持续与下一位玩家交易（玩家不可重复）直至成交或无玩家可交易。',
  },
  configUI: {},  // 交易不走通用配置表单，由专门的 TradeDialog 处理
  // resolve 由 UI 层（SkillActivationPanel → TradeDialog）直接处理
};
