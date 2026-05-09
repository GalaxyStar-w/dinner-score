import type { Card } from './cards';
import { createSilverCard, splitChange } from './cards';
import { drawFromPool, returnCardsToPool, removeCardById, createDeckState } from './deck';
import { createBombState, setBomb, getBombRecord, markExploded, clearPlayerBomb } from './bomb';
import type { GameEvent, DrawSource } from './events';
import { nextEventId } from './events';
import type { GameState, Player } from '../state/GameState';
import { createPlayer } from '../state/GameState';

export function createInitialState(): GameState {
  return {
    phase: 'setup',
    players: [],
    deck: createDeckState(),
    bomb: createBombState(),
    annihilate: { suits: [] },
    eventLog: [],
    settings: { drawMode: 'random' },
  };
}

// Reducer：纯函数，单个事件 → 新状态
export function applyEvent(state: GameState, event: GameEvent): GameState {
  switch (event.type) {
    case 'ADD_PLAYER': {
      if (state.players.some(p => p.id === event.playerId)) return state;
      return { ...state, players: [...state.players, createPlayer(event.playerId, event.name)] };
    }
    case 'REMOVE_PLAYER': {
      return {
        ...state,
        players: state.players.filter(p => p.id !== event.playerId),
        bomb: clearPlayerBomb(state.bomb, event.playerId),
      };
    }
    case 'SET_BOMB': {
      // 查找卡（可能在池中或在某玩家手里）
      const card = findCardAnywhere(state, event.cardId);
      if (!card) return state;
      return { ...state, bomb: setBomb(state.bomb, event.playerId, card) };
    }
    case 'TRANSITION_PHASE': {
      return { ...state, phase: event.to };
    }
    case 'DRAW_CARDS': {
      // 金卡进入玩家手牌（如果是银卡生成事件不会走这里）
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      const updatedPlayer: Player = {
        ...player,
        handGold: [...player.handGold, ...event.cards],
        drawsBySource: {
          ...player.drawsBySource,
          [event.source]: player.drawsBySource[event.source] + event.cards.length,
        },
      };
      return updatePlayer(state, updatedPlayer);
    }
    case 'BOMB_EXPLODE_SELF': {
      const player = state.players.find(p => p.id === event.ownerId);
      if (!player) return state;
      // 该 bomb 卡保留在玩家手中（自己抽到是 bonus +5，不损失卡，但规则书说"掉落 1 张晚餐卡"）
      // 实际上规则：自爆给 +5 分奖励 + 掉落 1 晚餐卡，卡本身仍作为手牌
      const updatedPlayer: Player = {
        ...player,
        bombSelfBonus: player.bombSelfBonus + 5,
        dinnerCards: player.dinnerCards + 1,
      };
      return { ...updatePlayer(state, updatedPlayer), bomb: markExploded(state.bomb, event.drawnCardId) };
    }
    case 'BOMB_EXPLODE_OTHER': {
      const owner = state.players.find(p => p.id === event.ownerId);
      const drawer = state.players.find(p => p.id === event.drawerId);
      if (!owner || !drawer) return state;
      // 1. drawer 刚抽到的 bomb 卡已在其手牌 (来自先前 DRAW_CARDS 事件)
      // 2. 从 drawer 手中移除 bomb 卡，回到池
      // 3. owner 按 event.discardedCardIds 弃置手牌到池
      let drawerGold = drawer.handGold;
      let drawerSilver = drawer.handSilver;
      let poolReturn: Card[] = [];
      // 从 drawer 移除 bomb
      const idxG = drawerGold.findIndex(c => c.id === event.drawnCardId);
      if (idxG >= 0) {
        poolReturn.push(drawerGold[idxG]);
        drawerGold = [...drawerGold.slice(0, idxG), ...drawerGold.slice(idxG + 1)];
      }
      // owner 弃置
      let ownerGold = owner.handGold;
      let ownerSilver = owner.handSilver;
      for (const cid of event.discardedCardIds) {
        const og = ownerGold.findIndex(c => c.id === cid);
        if (og >= 0) {
          poolReturn.push(ownerGold[og]);
          ownerGold = [...ownerGold.slice(0, og), ...ownerGold.slice(og + 1)];
          continue;
        }
        const os = ownerSilver.findIndex(c => c.id === cid);
        if (os >= 0) {
          poolReturn.push(ownerSilver[os]);
          ownerSilver = [...ownerSilver.slice(0, os), ...ownerSilver.slice(os + 1)];
        }
      }
      let nextState: GameState = {
        ...state,
        deck: returnCardsToPool(state.deck, poolReturn),
        bomb: markExploded(state.bomb, event.drawnCardId),
      };
      nextState = updatePlayer(nextState, { ...drawer, handGold: drawerGold, handSilver: drawerSilver });
      nextState = updatePlayer(nextState, { ...owner, handGold: ownerGold, handSilver: ownerSilver, dinnerCards: owner.dinnerCards + 1 });
      return nextState;
    }
    case 'PURCHASE_SKILL': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      // 移除所有付款金卡
      const paidCards: Card[] = [];
      let handGold = player.handGold;
      for (const cid of event.paidCardIds) {
        const idx = handGold.findIndex(c => c.id === cid);
        if (idx < 0) return state;
        paidCards.push(handGold[idx]);
        handGold = [...handGold.slice(0, idx), ...handGold.slice(idx + 1)];
      }
      const totalPaid = paidCards.reduce((sum, c) => sum + c.value, 0);
      const refundValue = totalPaid - event.cost;
      // 将 refundValue 拆成合法面值的若干银卡；花色继承第一张付款金卡
      let handSilver = player.handSilver;
      if (refundValue > 0 && event.refundCardIds.length > 0) {
        const srcSuit = paidCards[0].suit;
        const srcJoker = paidCards[0].jokerColor;
        const denominations = splitChange(refundValue);
        const newSilvers: Card[] = denominations.map((denom, i) => createSilverCard({
          suit: srcSuit,
          value: denom,
          jokerColor: denom === 20 ? srcJoker : undefined,
          id: event.refundCardIds[i] ?? `silver-auto-${Date.now()}-${i}`,
        }));
        handSilver = [...handSilver, ...newSilvers];
      }
      const updated: Player = {
        ...player,
        handGold,
        handSilver,
        skills: [...player.skills, {
          skillId: event.skillId,
          paidValue: event.cost,
          refundCardIds: event.refundCardIds,
          activated: false,
        }],
      };
      return updatePlayer(state, updated);
    }
    case 'SET_SKILL_TARGET': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      const skills = player.skills.map(s =>
        s.skillId === event.skillId ? { ...s, target: event.target } : s,
      );
      // 额外：寄生/增福/双选的即时效果
      let parasiteHost = player.parasiteHost;
      let blessingRound = player.blessingRound;
      let hasDoubleDraw = player.hasDoubleDraw;
      if (event.skillId === 'parasite' && event.target.playerIds?.[0]) {
        parasiteHost = event.target.playerIds[0];
      }
      if (event.skillId === 'blessing' && event.target.round) {
        blessingRound = event.target.round;
      }
      if (event.skillId === 'doubleDraw') {
        hasDoubleDraw = true;
      }
      return updatePlayer(state, { ...player, skills, parasiteHost, blessingRound, hasDoubleDraw });
    }
    case 'APPLY_ANNIHILATE': {
      if (state.annihilate.suits.includes(event.suit)) return state;
      return { ...state, annihilate: { suits: [...state.annihilate.suits, event.suit] } };
    }
    case 'APPLY_DISCARD_RANK': {
      // 从所有玩家手牌中移除对应 cardIds（弃入池）
      let deck = state.deck;
      let players = state.players;
      const discarded: Card[] = [];
      for (const cid of event.cardIds) {
        for (const p of players) {
          const gi = p.handGold.findIndex(c => c.id === cid);
          if (gi >= 0) {
            discarded.push(p.handGold[gi]);
            players = players.map(pp => pp.id === p.id ? { ...pp, handGold: [...pp.handGold.slice(0, gi), ...pp.handGold.slice(gi + 1)] } : pp);
            break;
          }
          const si = p.handSilver.findIndex(c => c.id === cid);
          if (si >= 0) {
            discarded.push(p.handSilver[si]);
            players = players.map(pp => pp.id === p.id ? { ...pp, handSilver: [...pp.handSilver.slice(0, si), ...pp.handSilver.slice(si + 1)] } : pp);
            break;
          }
        }
      }
      deck = returnCardsToPool(deck, discarded);
      return { ...state, players, deck };
    }
    case 'APPLY_TRADE': {
      const from = state.players.find(p => p.id === event.fromPlayerId);
      const to = state.players.find(p => p.id === event.toPlayerId);
      if (!from || !to) return state;
      const fromCard = findCardInPlayer(from, event.giveCardId);
      const toCard = findCardInPlayer(to, event.receiveCardId);
      if (!fromCard || !toCard) return state;
      const newFrom = addCardToPlayer(removeCardFromPlayer(from, fromCard.id), toCard);
      const newTo = addCardToPlayer(removeCardFromPlayer(to, toCard.id), fromCard);
      let next = updatePlayer(state, newFrom);
      next = updatePlayer(next, newTo);
      return next;
    }
    case 'APPLY_SHARE': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      return updatePlayer(state, { ...player, shareBonus: player.shareBonus + event.bonus });
    }
    case 'APPLY_STEAL': {
      let next = state;
      for (const { from, cardId } of event.stolen) {
        const fromP = next.players.find(p => p.id === from);
        const toP = next.players.find(p => p.id === event.playerId);
        if (!fromP || !toP) continue;
        const card = findCardInPlayer(fromP, cardId);
        if (!card) continue;
        const newFrom = removeCardFromPlayer(fromP, cardId);
        const newTo = addCardToPlayer(toP, card);
        next = updatePlayer(next, newFrom);
        next = updatePlayer(next, newTo);
      }
      return next;
    }
    case 'APPLY_DIVINE': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      // 同时从池中移除这些卡
      let deck = state.deck;
      for (const c of event.cards) {
        const res = removeCardById(deck, c.id);
        deck = res.state;
      }
      const updated = updatePlayer(state, {
        ...player,
        handGold: [...player.handGold, ...event.cards],
        drawsBySource: { ...player.drawsBySource, skill: player.drawsBySource.skill + event.cards.length },
      });
      return { ...updated, deck };
    }
    case 'SET_DRAW_MODE': {
      return { ...state, settings: { ...state.settings, drawMode: event.mode } };
    }
    case 'MARK_SKILL_ACTIVATED': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      return updatePlayer(state, {
        ...player,
        skills: player.skills.map(s => s.skillId === event.skillId ? { ...s, activated: true } : s),
      });
    }
    case 'MARK_SKILL_INVALID': {
      const player = state.players.find(p => p.id === event.playerId);
      if (!player) return state;
      return updatePlayer(state, {
        ...player,
        skills: player.skills.map(s => s.skillId === event.skillId ? { ...s, invalid: true } : s),
      });
    }
    case 'TRANSACTION_BOUNDARY':
      return state;
  }
  return state;
}

function updatePlayer(state: GameState, updated: Player): GameState {
  return { ...state, players: state.players.map(p => p.id === updated.id ? updated : p) };
}

function findCardInPlayer(p: Player, cardId: string): Card | null {
  return p.handGold.find(c => c.id === cardId) || p.handSilver.find(c => c.id === cardId) || null;
}

function removeCardFromPlayer(p: Player, cardId: string): Player {
  return {
    ...p,
    handGold: p.handGold.filter(c => c.id !== cardId),
    handSilver: p.handSilver.filter(c => c.id !== cardId),
  };
}

function addCardToPlayer(p: Player, card: Card): Player {
  if (card.color === 'gold') return { ...p, handGold: [...p.handGold, card] };
  return { ...p, handSilver: [...p.handSilver, card] };
}

function findCardAnywhere(state: GameState, cardId: string): Card | null {
  const inPool = state.deck.pool.find(c => c.id === cardId);
  if (inPool) return inPool;
  const inDisc = state.deck.discarded.find(c => c.id === cardId);
  if (inDisc) return inDisc;
  for (const p of state.players) {
    const c = findCardInPlayer(p, cardId);
    if (c) return c;
  }
  return null;
}

// Engine：管理事件流、事务、撤销
export class GameEngine {
  private state: GameState;
  private transactions: { start: number; label: string }[] = [];
  private listeners: ((state: GameState) => void)[] = [];

  constructor(initial?: GameState) {
    this.state = initial || createInitialState();
  }

  getState(): GameState { return this.state; }

  subscribe(fn: (state: GameState) => void): () => void {
    this.listeners.push(fn);
    return () => { this.listeners = this.listeners.filter(l => l !== fn); };
  }

  private emit(): void {
    for (const l of this.listeners) l(this.state);
  }

  dispatch(event: GameEvent | Omit<GameEvent, 'id'>): GameEvent {
    const full = 'id' in event ? event : ({ ...event, id: nextEventId() } as GameEvent);
    this.state = applyEvent(this.state, full);
    this.state = { ...this.state, eventLog: [...this.state.eventLog, full] };
    this.emit();
    return full;
  }

  beginTransaction(label: string): void {
    this.transactions.push({ start: this.state.eventLog.length, label });
    this.dispatch({ type: 'TRANSACTION_BOUNDARY', label });
  }

  commit(): void {
    this.transactions.pop();
  }

  // 撤销最近一个事务（回到最近一次 TRANSACTION_BOUNDARY 之前）
  undo(): void {
    const log = this.state.eventLog;
    if (log.length === 0) return;
    // 向前找最近的 TRANSACTION_BOUNDARY
    let boundaryIdx = -1;
    for (let i = log.length - 1; i >= 0; i--) {
      if (log[i].type === 'TRANSACTION_BOUNDARY') { boundaryIdx = i; break; }
    }
    const keepUntil = boundaryIdx >= 0 ? boundaryIdx : 0;
    const newLog = log.slice(0, keepUntil);
    // 从初始状态重放
    let newState = createInitialState();
    newState = { ...newState, settings: this.state.settings };
    for (const ev of newLog) {
      newState = applyEvent(newState, ev);
    }
    this.state = { ...newState, eventLog: newLog };
    this.emit();
  }

  // 工具方法：执行抽卡（自动处理 bomb 触发）
  // specificCards：若提供，则从池中精确移除这些卡（用于手动输入模式）
  performDraw(playerId: string, count: number, source: DrawSource, specificCards?: Card[]): Card[] {
    let drawn: Card[];
    if (specificCards && specificCards.length > 0) {
      let deck = this.state.deck;
      drawn = [];
      for (const c of specificCards) {
        const res = removeCardById(deck, c.id);
        if (res.card) {
          drawn.push(res.card);
          deck = res.state;
        }
      }
      this.state = { ...this.state, deck };
    } else {
      const r = drawFromPool(this.state.deck, count);
      drawn = r.drawn;
      this.state = { ...this.state, deck: r.state };
    }
    // 发 DRAW_CARDS 事件
    const evt = this.dispatch({ type: 'DRAW_CARDS', playerId, cards: drawn, source });
    // 检查每张抽到的卡是否是 bomb
    for (const card of drawn) {
      const rec = getBombRecord(this.state.bomb, card.id);
      if (!rec || rec.exploded) continue;
      const isSelf = rec.ownerIds.includes(playerId);
      if (isSelf) {
        this.dispatch({ type: 'BOMB_EXPLODE_SELF', ownerId: playerId, drawnCardId: card.id });
      } else {
        // 对于每位 owner，按其 bomb 面值扣
        const ownerId = rec.ownerIds[0];
        const owner = this.state.players.find(p => p.id === ownerId);
        if (!owner) continue;
        const discardedIds = pickCardsForBombPenalty(owner, card.value);
        this.dispatch({ type: 'BOMB_EXPLODE_OTHER', ownerId, drawerId: playerId, drawnCardId: card.id, discardedCardIds: discardedIds });
        break;  // bomb 只爆炸一次
      }
    }
    return drawn;
    void evt;
  }
}

function pickCardsForBombPenalty(owner: Player, targetValue: number): string[] {
  // 按顺序弃卡直到面值足够（不足则全部）
  const ids: string[] = [];
  let acc = 0;
  const all = [...owner.handGold, ...owner.handSilver];
  for (const c of all) {
    if (acc >= targetValue) break;
    ids.push(c.id);
    acc += c.value;
  }
  return ids;
}
