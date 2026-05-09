/* 交易技能测试：验证 APPLY_TRADE reducer 正确性 */
import { GameEngine } from '../src/core/engine';

const engine = new GameEngine();
engine.dispatch({ type: 'ADD_PLAYER', playerId: 'p1', name: '丹' });
engine.dispatch({ type: 'ADD_PLAYER', playerId: 'p2', name: '博' });

// 手动给 p1、p2 各发 2 张金卡
engine.performDraw('p1', 2, 'original');
engine.performDraw('p2', 2, 'original');

const before = engine.getState();
console.log('p1 交易前手牌:', before.players[0].handGold.map(c => `${c.rank}${c.suit}(${c.value})`));
console.log('p2 交易前手牌:', before.players[1].handGold.map(c => `${c.rank}${c.suit}(${c.value})`));

const p1Card = before.players[0].handGold[0];
const p2Card = before.players[1].handGold[0];

engine.beginTransaction('trade test');
engine.dispatch({
  type: 'APPLY_TRADE',
  fromPlayerId: 'p1',
  toPlayerId: 'p2',
  giveCardId: p1Card.id,
  receiveCardId: p2Card.id,
});
engine.commit();

const after = engine.getState();
console.log('\n交易后:');
console.log('p1 手牌:', [...after.players[0].handGold, ...after.players[0].handSilver].map(c => `${c.rank}${c.suit}(${c.value})`));
console.log('p2 手牌:', [...after.players[1].handGold, ...after.players[1].handSilver].map(c => `${c.rank}${c.suit}(${c.value})`));

const p1HasP2Card = after.players[0].handGold.some(c => c.id === p2Card.id);
const p2HasP1Card = after.players[1].handGold.some(c => c.id === p1Card.id);
const p1DoesNotHaveOwnCard = !after.players[0].handGold.some(c => c.id === p1Card.id);
const p2DoesNotHaveOwnCard = !after.players[1].handGold.some(c => c.id === p2Card.id);

console.log('\n断言:');
console.log('  p1 收到 p2 的卡:', p1HasP2Card ? '✓' : '✗');
console.log('  p2 收到 p1 的卡:', p2HasP1Card ? '✓' : '✗');
console.log('  p1 不再持有自己的给出卡:', p1DoesNotHaveOwnCard ? '✓' : '✗');
console.log('  p2 不再持有自己的给出卡:', p2DoesNotHaveOwnCard ? '✓' : '✗');

if (p1HasP2Card && p2HasP1Card && p1DoesNotHaveOwnCard && p2DoesNotHaveOwnCard) {
  console.log('\n🎉 TRADE TEST PASSED');
} else {
  console.error('\n❌ TRADE TEST FAILED');
  process.exit(1);
}
