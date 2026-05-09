import { useGame } from '../state/GameContext';
import { getSkillModule } from '../modules/registry';
import { cardLabel } from '../core/cards';
import type { Card } from '../core/cards';
import type { GameEvent } from '../core/events';
import type { GameState } from '../state/GameState';

function nameOf(state: GameState, playerId: string): string {
  return state.players.find(p => p.id === playerId)?.name ?? playerId;
}

function fmtCards(cards: Card[]): string {
  return cards.map(c => `${cardLabel(c)}(${c.value})`).join(' · ');
}

function fmtCardById(state: GameState, cardId: string): string {
  for (const p of state.players) {
    const c = p.handGold.find(cc => cc.id === cardId) || p.handSilver.find(cc => cc.id === cardId);
    if (c) return `${cardLabel(c)}(${c.value})`;
  }
  const inPool = state.deck.pool.find(c => c.id === cardId)
    || state.deck.discarded.find(c => c.id === cardId);
  if (inPool) return `${cardLabel(inPool)}(${inPool.value})`;
  return cardId;
}

function skillName(skillId: string): string {
  return getSkillModule(skillId as never)?.meta.name ?? skillId;
}

function describe(ev: GameEvent, state: GameState): string {
  switch (ev.type) {
    case 'ADD_PLAYER':
      return `➕ 添加玩家 ${ev.name}`;
    case 'REMOVE_PLAYER':
      return `➖ 移除玩家 ${nameOf(state, ev.playerId)}`;
    case 'SET_BOMB':
      return `💣 ${nameOf(state, ev.playerId)} 设置 bomb = ${fmtCardById(state, ev.cardId)}`;
    case 'TRANSITION_PHASE':
      return `⇨ 切换阶段：${ev.to}`;
    case 'DRAW_CARDS':
      return `🎴 ${nameOf(state, ev.playerId)} 抽 ${ev.cards.length} 张 [${ev.source}]：${fmtCards(ev.cards)}`;
    case 'BOMB_EXPLODE_SELF':
      return `💥 ${nameOf(state, ev.ownerId)} 自爆 bomb=${fmtCardById(state, ev.drawnCardId)} +5 分 掉落 1 晚餐卡`;
    case 'BOMB_EXPLODE_OTHER': {
      const discardStr = ev.discardedCardIds.map(id => fmtCardById(state, id)).join(' · ') || '无';
      return `🔥 ${nameOf(state, ev.drawerId)} 抽中 ${nameOf(state, ev.ownerId)} 的 bomb=${fmtCardById(state, ev.drawnCardId)}；${nameOf(state, ev.ownerId)} 弃置：${discardStr}`;
    }
    case 'PURCHASE_SKILL': {
      const paidStr = ev.paidCardIds.map(id => fmtCardById(state, id)).join(' + ') || '无';
      const refundStr = ev.refundCardIds.length
        ? ` 找零 ${ev.refundCardIds.length} 张银卡`
        : '';
      return `🛒 ${nameOf(state, ev.playerId)} 购 ${skillName(ev.skillId)} 成交价=${ev.cost}；支付 ${paidStr}${refundStr}`;
    }
    case 'SET_SKILL_TARGET': {
      const t = ev.target;
      const parts: string[] = [];
      if (t.playerIds?.length) parts.push(`玩家=${t.playerIds.map(id => nameOf(state, id)).join(',')}`);
      if (t.suit) parts.push(`花色=${t.suit}`);
      if (t.ranks?.length) parts.push(`点数=${t.ranks.join(',')}`);
      if (t.round) parts.push(`轮次=${t.round}`);
      return `🎯 ${nameOf(state, ev.playerId)} 设置 ${skillName(ev.skillId)} 目标：${parts.join('; ') || '无'}`;
    }
    case 'APPLY_ANNIHILATE':
      return `🌑 堙灭 ${ev.suit} 花色（由 ${nameOf(state, ev.by)} 发动）— 全场该花色最终结算计 0 分`;
    case 'APPLY_DISCARD_RANK': {
      const cards = ev.cardIds.map(id => fmtCardById(state, id)).join(' · ');
      return `🗑 弃点：弃置 ${ev.cardIds.length} 张卡 → ${cards || '无'}`;
    }
    case 'APPLY_TRADE':
      return `🔄 交易：${nameOf(state, ev.fromPlayerId)} 的 ${fmtCardById(state, ev.giveCardId)} ⇄ ${nameOf(state, ev.toPlayerId)} 的 ${fmtCardById(state, ev.receiveCardId)}`;
    case 'APPLY_SHARE': {
      const names = ev.targetIds.map(id => nameOf(state, id)).join(', ');
      return `⚖️ ${nameOf(state, ev.playerId)} 均益 +${ev.bonus} 分（取自 ${names} 的平均）`;
    }
    case 'APPLY_STEAL': {
      const details = ev.stolen.map(s => `从 ${nameOf(state, s.from)} 抽 ${fmtCardById(state, s.cardId)}`).join('；');
      return `🦹 ${nameOf(state, ev.playerId)} 窃贼：${details || '无'}`;
    }
    case 'APPLY_DIVINE':
      return `✨ ${nameOf(state, ev.playerId)} 神赐，抽 ${ev.cards.length} 张：${fmtCards(ev.cards)}`;
    case 'SET_DRAW_MODE':
      return `⚙️ 抽卡模式切换：${ev.mode === 'random' ? '系统随机' : '手动输入'}`;
    case 'MARK_SKILL_ACTIVATED':
      return `✓ ${nameOf(state, ev.playerId)} 的 ${skillName(ev.skillId)} 已发动`;
    case 'MARK_SKILL_INVALID':
      return `✗ ${nameOf(state, ev.playerId)} 的 ${skillName(ev.skillId)} 因寄生代价失效`;
    case 'TRANSACTION_BOUNDARY':
      return `── ${ev.label} ──`;
  }
}

export function EventLog() {
  const { engine, state } = useGame();

  return (
    <section>
      <h2>
        事件日志
        <button className="ghost" style={{ float: 'right', fontSize: 11 }} onClick={() => engine.undo()}>
          ↶ 撤销上一操作
        </button>
      </h2>
      <div className="event-log">
        {state.eventLog.slice(-120).reverse().map(ev => (
          <div
            key={ev.id}
            className={`entry ${ev.type === 'TRANSACTION_BOUNDARY' ? 'boundary' : ''}`}
          >
            {describe(ev, state)}
          </div>
        ))}
      </div>
    </section>
  );
}
