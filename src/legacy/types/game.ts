// 游戏阶段
export type GameStage = 'original' | 'gameA' | 'gameB' | 'gameC' | 'gameD' | 'final';

// 游戏模块接口 - 可插拔的游戏逻辑
export interface GameModule {
  id: string;
  name: string;
  stage: GameStage;
  description: string;
  // 执行游戏，返回各玩家的抽卡次数（由抽卡系统转换为积分）
  play(players: string[], config?: GameConfig): Promise<GameResult>;
  // 获取模块配置Schema（可选）
  getConfigSchema?(): GameConfigSchema;
}

// 游戏配置
export interface GameConfig {
  [key: string]: any;
}

// 游戏配置Schema
export interface GameConfigSchema {
  type: string;
  properties: Record<string, { type: string; description?: string }>;
}

// 游戏结果
export interface GameResult {
  // map playerId -> 抽卡次数
  draws: Record<string, number>;
  // 额外信息
  metadata?: Record<string, any>;
}

// 技能模块接口
export interface SkillModule {
  id: string;
  name: string;
  stage: 1 | 2 | 3;
  description: string;
  cost: number; // 拍卖价格（金色积分卡）
  // 技能效果
  apply(context: SkillContext): SkillResult;
}

// 技能上下文
export interface SkillContext {
  playerId: string;
  targetPlayerIds?: string[]; // 目标玩家
  cardSuit?: string; // 花色（堙灭用）
  cardRank?: string; // 点数（弃点用）
  round?: number; // 轮次（增福用）
}

// 技能结果
export interface SkillResult {
  // 积分变化
  scoreChange: number;
  // 手牌变化
  handChanges: HandChange[];
  // 其他效果
  effects?: Record<string, any>;
}

// 手牌变化
export interface HandChange {
  playerId: string;
  cardsAdded: number;  // 增加的卡牌数
  cardsRemoved: number; // 移除的卡牌数
  scorePenalty?: number; // 积分损失（堙灭等）
  scoreGain?: number;   // 积分增益
}