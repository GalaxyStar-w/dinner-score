// 技能系统

// 技能类型
export type SkillId =
  | 'parasite'
  | 'blessing'
  | 'double'
  | 'annihilate'
  | 'discard'
  | 'trade'
  | 'share'
  | 'steal'
  | 'divine'
  | 'none';

// 技能定义
export interface Skill {
  id: SkillId;
  name: string;
  stage: number;
  description: string;
  cost: number;
}

export const SKILLS: Record<SkillId, Skill> = {
  parasite: { id: 'parasite', name: '寄生', stage: 1, description: '选择宿主，宿主抽卡时你也获得等量', cost: 0 },
  blessing: { id: 'blessing', name: '增福', stage: 1, description: '选择一轮为增福，获胜时三倍', cost: 0 },
  double: { id: 'double', name: '双选', stage: 1, description: '抽卡时抽2选1', cost: 0 },
  annihilate: { id: 'annihilate', name: '堙灭', stage: 2, description: '选择花色，该花色计0分', cost: 5 },
  discard: { id: 'discard', name: '弃点', stage: 2, description: '公示2张卡，相同点数弃卡', cost: 2 },
  trade: { id: 'trade', name: '交易', stage: 2, description: '与玩家交换卡', cost: 6 },
  share: { id: 'share', name: '均益', stage: 3, description: '获得3人平均积分', cost: 1 },
  steal: { id: 'steal', name: '窃贼', stage: 3, description: '从3人各抽1张', cost: 4 },
  divine: { id: 'divine', name: '神赐', stage: 3, description: '额外抽3张', cost: 3 },
  none: { id: 'none', name: '无', stage: 0, description: '', cost: 0 }
};

// 玩家技能状态
export interface PlayerSkills {
  owned: SkillId[];
  active: { skill: SkillId; target?: string; suit?: string; round?: number }[];
  blessingRound: number | null;
}