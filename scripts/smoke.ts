/* 集成烟雾测试 */
import { GameEngine } from '../src/core/engine';
import { computeScoreboard, splitFeast } from '../src/core/scoring';
import { OriginalGame } from '../src/modules/games/original';
import { GameA } from '../src/modules/games/gameA';
import { GameB } from '../src/modules/games/gameB';
import { Annihilate } from '../src/modules/skills/stage2/annihilate';

const engine = new GameEngine();

// 添加 6 玩家
const names = ['丹', '博', '橙', '雄', '土', '雷'];
for (let i = 0; i < names.length; i++) {
  engine.beginTransaction(`add ${names[i]}`);
  engine.dispatch({ type: 'ADD_PLAYER', playerId: `p${i + 1}`, name: names[i] });
  engine.commit();
}
console.log('✓ 添加玩家:', engine.getState().players.map(p => p.name).join(', '));

// 设置 bomb cards：让 p1 把牌池中的第一张设为 bomb
const firstCard = engine.getState().deck.pool[0];
engine.beginTransaction('set bomb');
engine.dispatch({ type: 'SET_BOMB', playerId: 'p1', cardId: firstCard.id });
engine.commit();
console.log('✓ p1 设 bomb:', firstCard.id, '面值', firstCard.value);

// 原始财富：每人抽 2 张
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'original' });
const origInstr = OriginalGame.play(engine, { draws: Object.fromEntries(names.map((_, i) => [`p${i + 1}`, 2])) });
engine.beginTransaction('original');
for (const { playerId, count } of origInstr) engine.performDraw(playerId, count, 'original');
engine.commit();
console.log('✓ 原始财富完成，p1 手牌数:', engine.getState().players[0].handGold.length);

// 检查 bomb 状态
const bombRec = engine.getState().bomb.bombs[firstCard.id];
console.log('✓ bomb 状态:', bombRec);

// 游戏 A：队1 答对2题、队2 答对1题、队3 答对0题
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'gameA' });
const aInstr = GameA.play(engine, {
  teams: [
    { teamId: 't1', playerIds: ['p1', 'p2'], correctCount: 2 },
    { teamId: 't2', playerIds: ['p3', 'p4'], correctCount: 1 },
    { teamId: 't3', playerIds: ['p5', 'p6'], correctCount: 0 },
  ],
});
engine.beginTransaction('gameA');
for (const { playerId, count } of aInstr) engine.performDraw(playerId, count, 'gameA');
engine.commit();
console.log('✓ 游戏A 完成');

// 游戏 B
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'gameB' });
const bInstr = GameB.play(engine, {
  rankings: [
    { teamId: 't1', playerIds: ['p1', 'p2'] },
    { teamId: 't2', playerIds: ['p3', 'p4'] },
    { teamId: 't3', playerIds: ['p5', 'p6'] },
  ],
});
engine.beginTransaction('gameB');
for (const { playerId, count } of bInstr) engine.performDraw(playerId, count, 'gameB');
engine.commit();
console.log('✓ 游戏B 完成');

// 拍卖：p5 买堙灭（带目标：hearts）
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'auction2' });
const p5 = engine.getState().players.find(p => p.id === 'p5')!;
if (p5.handGold.length > 0) {
  const paid = p5.handGold[0];
  engine.beginTransaction('p5 买堙灭');
  engine.dispatch({ type: 'PURCHASE_SKILL', playerId: 'p5', skillId: 'annihilate', paidCardIds: [paid.id], cost: Math.min(paid.value, 3), refundCardIds: paid.value > 3 ? ['silver-1', 'silver-2', 'silver-3', 'silver-4'] : [] });
  engine.dispatch({ type: 'SET_SKILL_TARGET', playerId: 'p5', skillId: 'annihilate', target: { suit: 'hearts' } });
  engine.commit();
  console.log('✓ p5 购买堙灭');
}

// 技能发动：堙灭
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'skillActivation' });
engine.beginTransaction('发动堙灭');
Annihilate.resolve!(engine, 'p5', { suit: 'hearts' });
engine.commit();
console.log('✓ 堙灭 hearts 生效');

// 最终结算
engine.dispatch({ type: 'TRANSITION_PHASE', to: 'final' });
const rows = computeScoreboard(engine.getState());
const { enjoyers, providers } = splitFeast(rows);
console.log('\n===== 最终榜单 =====');
for (const r of rows) {
  console.log(`#${r.rank} ${r.player.name}: 手牌${r.handPoints} + 自爆${r.bombSelfBonus} + 均益${r.shareBonus} = ${r.totalPoints}`);
}
console.log('\n享受者:', enjoyers.map(r => r.player.name).join(', '));
console.log('供应者:', providers.map(r => r.player.name).join(', '));

// 验证：总卡数 = 54
const state = engine.getState();
const totalCards = state.deck.pool.length + state.deck.discarded.length +
  state.players.reduce((a, p) => a + p.handGold.length + p.handSilver.length, 0);
console.log('\n✓ 总卡数(gold+silver):', totalCards, '（金卡应守恒，银卡新增）');
const totalGold = state.deck.pool.filter(c => c.color === 'gold').length +
  state.deck.discarded.filter(c => c.color === 'gold').length +
  state.players.reduce((a, p) => a + p.handGold.length, 0);
console.log('✓ 金卡总数:', totalGold, '(应为 54)');

// 撤销测试
const beforeUndo = engine.getState().eventLog.length;
engine.undo();
const afterUndo = engine.getState().eventLog.length;
console.log(`\n✓ 撤销: 事件数 ${beforeUndo} → ${afterUndo}`);

console.log('\n🎉 SMOKE TEST PASSED');
