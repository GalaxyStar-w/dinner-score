import { useState } from 'react';
import { useGame } from '../state/GameContext';
import { cardLabel } from '../core/cards';
import type { Card } from '../core/cards';

export function SetupPanel() {
  const { engine, state } = useGame();
  const [newName, setNewName] = useState('');

  const addPlayer = () => {
    if (!newName.trim()) return;
    const id = `p${Date.now()}`;
    engine.beginTransaction(`添加玩家 ${newName}`);
    engine.dispatch({ type: 'ADD_PLAYER', playerId: id, name: newName.trim() });
    engine.commit();
    setNewName('');
  };

  const removePlayer = (id: string) => {
    engine.beginTransaction(`移除玩家`);
    engine.dispatch({ type: 'REMOVE_PLAYER', playerId: id });
    engine.commit();
  };

  const setBomb = (playerId: string, cardId: string) => {
    engine.beginTransaction(`设置bomb`);
    engine.dispatch({ type: 'SET_BOMB', playerId, cardId });
    engine.commit();
  };

  const toggleDrawMode = () => {
    const newMode = state.settings.drawMode === 'random' ? 'manual' : 'random';
    engine.beginTransaction(`抽卡模式切换: ${newMode}`);
    engine.dispatch({ type: 'SET_DRAW_MODE', mode: newMode });
    engine.commit();
  };

  // 所有金卡（池 + 弃置区 + 所有玩家手牌），用于 bomb 选择
  const allGoldCards: Card[] = [
    ...state.deck.pool.filter(c => c.color === 'gold'),
    ...state.deck.discarded.filter(c => c.color === 'gold'),
    ...state.players.flatMap(p => p.handGold),
  ];
  const uniqueById = new Map<string, Card>();
  for (const c of allGoldCards) uniqueById.set(c.id, c);
  const availableCards = Array.from(uniqueById.values()).sort((a, b) => {
    if (a.suit !== b.suit) return a.suit.localeCompare(b.suit);
    return a.value - b.value;
  });

  const getBombCardId = (playerId: string): string | null => {
    for (const [cardId, rec] of Object.entries(state.bomb.bombs)) {
      if (rec.ownerIds.includes(playerId)) return cardId;
    }
    return null;
  };

  return (
    <section>
      <h2>玩家管理 & 设置</h2>

      <div className="row" style={{ marginBottom: 12 }}>
        <strong>抽卡模式：</strong>
        <button className="secondary" onClick={toggleDrawMode}>
          {state.settings.drawMode === 'random' ? '系统随机发 🎲' : '玩家手动输入 ✍️'}
        </button>
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <input
          placeholder="输入玩家名"
          value={newName}
          onChange={e => setNewName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && addPlayer()}
        />
        <button onClick={addPlayer}>添加玩家</button>
        <span style={{ color: 'var(--muted)' }}>共 {state.players.length} 人（建议 6-10 人）</span>
      </div>

      <h3>玩家 & Bomb Card</h3>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>
        提示：多位玩家可以设同一张 bomb card（只会爆炸一次）。只能从金卡中选。
      </div>
      {state.players.map((p, i) => {
        const bombId = getBombCardId(p.id);
        const bombCard = bombId ? findBombInAll(state, bombId) : null;
        return (
          <div key={p.id} className="row" style={{ marginBottom: 8 }}>
            <span style={{ width: 30 }}>{i + 1}.</span>
            <span style={{ width: 80, fontWeight: 600 }}>{p.name}</span>
            <select
              value={bombId || ''}
              onChange={e => setBomb(p.id, e.target.value)}
              style={{ minWidth: 180 }}
            >
              <option value="">选择 bomb card</option>
              {availableCards.map(c => (
                <option key={c.id} value={c.id}>
                  {cardLabel(c)}（{c.value}分）{findCardLocation(state, c.id)}
                </option>
              ))}
            </select>
            {bombCard && <span className="card-chip bomb gold">{cardLabel(bombCard)}</span>}
            <button className="ghost" onClick={() => removePlayer(p.id)}>删除</button>
          </div>
        );
      })}
    </section>
  );
}

function findBombInAll(state: ReturnType<typeof useGame>['state'], cardId: string): Card | null {
  for (const p of state.players) {
    const c = p.handGold.find(cc => cc.id === cardId) || p.handSilver.find(cc => cc.id === cardId);
    if (c) return c;
  }
  return state.deck.pool.find(c => c.id === cardId) || state.deck.discarded.find(c => c.id === cardId) || null;
}

function findCardLocation(state: ReturnType<typeof useGame>['state'], cardId: string): string {
  if (state.deck.pool.some(c => c.id === cardId)) return ' · 池中';
  if (state.deck.discarded.some(c => c.id === cardId)) return ' · 弃置区';
  for (const p of state.players) {
    if (p.handGold.some(c => c.id === cardId)) return ` · ${p.name}手中`;
  }
  return '';
}
