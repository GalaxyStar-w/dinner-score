import { useState } from 'react';
import './App.css';
import {
  CardPool,
  BombSystem,
  createPlayer,
  getHandPoints,
  getTotalPoints,
  getTotalDraws,
  PHASE_NAMES,
  PHASE_ACTIONS,
  type GamePhase,
  type Player
} from './core/GameCore';
import { SKILLS, type SkillId } from './core/Skills';
import { getCardValue, cardToString, createCardPool } from './types/cards';
import type { Card } from './types/cards';

const availableCards = createCardPool();

function App() {
  const [phase, setPhase] = useState<GamePhase>('setup');
  const [players, setPlayers] = useState<Player[]>([]);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [cardPool] = useState(() => new CardPool());
  const [bombSystem] = useState(() => new BombSystem());

  const [drawCount, setDrawCount] = useState(1);
  const [selectedSkill, setSelectedSkill] = useState<SkillId>('none');

  const addPlayer = () => {
    if (!newPlayerName.trim()) return;
    const player = createPlayer(`p${players.length + 1}`, newPlayerName.trim());
    setPlayers([...players, player]);
    setNewPlayerName('');
  };

  const removePlayer = (id: string) => {
    setPlayers(players.filter(p => p.id !== id));
  };

  const setBombCard = (playerId: string, card: Card) => {
    bombSystem.setBombCard(playerId, card);
    setPlayers(prev => prev.map(p => p.id === playerId ? { ...p, bombCard: card } : p));
  };

  const handleDraw = () => {
    setPlayers(prev => prev.map(p => {
      const drawn = cardPool.drawMultiple(drawCount);
      let bonus = 0, exploded = p.bombExploded, dinnerCards = p.dinnerCards;
      const newHand = [...p.hand, ...drawn];

      for (const card of drawn) {
        if (p.bombCard && card.id === p.bombCard.id && !p.bombExploded) {
          const result = bombSystem.checkSelfBomb(p.id);
          if (result.triggered) { bonus += result.bonus; exploded = true; dinnerCards += 1; }
        }
      }

      const drawKey = phase as keyof Player['draws'];
      return {
        ...p, hand: newHand, bombExploded: exploded, dinnerCards,
        draws: { ...p.draws, [drawKey]: (p.draws[drawKey] || 0) + drawCount },
        bonus: { ...p.bonus, self: p.bonus.self + bonus }
      };
    }));
  };

  const handleBuySkill = () => {
    if (selectedSkill === 'none') return;
    const skill = SKILLS[selectedSkill];
    setPlayers(prev => prev.map(p => {
      const handPoints = getHandPoints(p);
      if (handPoints < skill.cost) { alert(`${p.name} 积分不足`); return p; }
      let remaining = skill.cost;
      const newHand: Card[] = [];
      for (const card of [...p.hand].reverse()) {
        if (remaining > 0) remaining -= getCardValue(card);
        else newHand.push(card);
      }
      return {
        ...p, hand: newHand.reverse(),
        skills: { ...p.skills, owned: [...p.skills.owned, selectedSkill] as (typeof p.skills.owned) },
        costSpent: p.costSpent + skill.cost
      };
    }));
    setSelectedSkill('none');
  };

  const handleReset = () => {
    cardPool.reset();
    bombSystem.reset();
    setPlayers(prev => prev.map(p => ({
      ...p, hand: [], bombExploded: false, dinnerCards: 0,
      draws: { original: 0, skills: 0, gameA: 0, gameB: 0, gameC: 0, gameD: 0 },
      skills: { owned: [], active: [], blessingRound: null },
      costSpent: 0, bonus: { self: 0, explosion: 0 }, annihilatedSuits: []
    })));
  };

  const currentAction = PHASE_ACTIONS[phase];
  const sorted = [...players].sort((a, b) => getTotalPoints(b) - getTotalPoints(a));
  const enjoyers = sorted.slice(0, 4);
  const providers = sorted.slice(4);

  return (
    <div className="app">
      <header>
        <h1>免费晚餐争夺战 - 计分系��</h1>
        <div>{PHASE_NAMES[phase]}</div>
        <div>{currentAction === 'draw' ? '抽卡获得积分' : currentAction === 'cost' ? '消耗积分购买技能' : ''}</div>
      </header>

      <div className="phase-select">
        {(Object.keys(PHASE_NAMES) as GamePhase[]).map(key => (
          <button key={key} onClick={() => setPhase(key)} className={phase === key ? 'active' : ''}>{PHASE_NAMES[key]}</button>
        ))}
      </div>

      {phase === 'setup' && (
        <section>
          <h2>玩家管理</h2>
          <div className="add-player">
            <input value={newPlayerName} onChange={e => setNewPlayerName(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPlayer()} placeholder="输入玩家名称" />
            <button onClick={addPlayer}>添加玩家</button>
          </div>

          {players.map((p, i) => (
            <div key={p.id} className="player-card">
              <div>{i + 1}. {p.name}</div>
              <div>手牌: {p.hand.map(c => cardToString(c)).join(', ') || '无'}</div>
              <div>积分: {getHandPoints(p)} | 抽卡: {getTotalDraws(p)} | 晚餐卡: {p.dinnerCards}</div>
              <div>技能: {p.skills.owned.map(s => SKILLS[s].name).join(', ') || '无'}</div>
              <button onClick={() => removePlayer(p.id)}>删除</button>
            </div>
          ))}

          <h3>设置 Bomb Card</h3>
          {players.map(p => (
            <div key={p.id} className="bomb-item">
              <span>{p.name}</span>
              <select value={p.bombCard?.id || ''} onChange={e => { const card = availableCards.find(c => c.id === e.target.value); if (card) setBombCard(p.id, card); }}>
                <option value="">选择卡牌</option>
                {availableCards.map(c => <option key={c.id} value={c.id}>{cardToString(c)} ({getCardValue(c)}分)</option>)}
              </select>
            </div>
          ))}

          <div>
            <span>卡牌池: {cardPool.remaining()}张</span>
            <button onClick={() => cardPool.shuffle()}>洗牌</button>
            <button onClick={handleReset}>重置</button>
          </div>
        </section>
      )}

      {currentAction === 'draw' && (
        <section>
          <h2>{PHASE_NAMES[phase]}</h2>
          <div>
            <label>抽卡次数: <input type="number" value={drawCount} onChange={e => setDrawCount(Math.max(1, parseInt(e.target.value) || 1))} min="1" max="10" /></label>
            <button onClick={handleDraw}>为所有玩家抽{drawCount}张</button>
          </div>
          {players.map(p => (
            <div key={p.id} className="hand-section">
              <span>{p.name} - {getHandPoints(p)}分</span>
              <div>{p.hand.map((c, idx) => (
                <span key={idx} className={`card ${p.bombCard?.id === c.id ? 'bomb' : ''} ${p.annihilatedSuits.includes(c.suit) ? 'zero' : ''}`}>
                  {cardToString(c)}
                </span>
              ))}</div>
            </div>
          ))}
        </section>
      )}

      {currentAction === 'cost' && (
        <section>
          <h2>{PHASE_NAMES[phase]}</h2>
          <select value={selectedSkill} onChange={e => setSelectedSkill(e.target.value as SkillId)}>
            <option value="none">选择技能</option>
            {Object.values(SKILLS).filter(s => {
              if (phase === 'skills1_auction') return s.stage === 1;
              if (phase === 'skills2_auction') return s.stage === 2;
              if (phase === 'skills3_auction') return s.stage === 3;
              return false;
            }).map(s => <option key={s.id} value={s.id}>{s.name}: {s.description} (消耗:{s.cost})</option>)}
          </select>
          {selectedSkill !== 'none' && <button onClick={handleBuySkill}>购买技能</button>}
          {players.map(p => (
            <div key={p.id}>{p.name}: ��分 {getHandPoints(p)}, 已消耗 {p.costSpent}, 技能 {p.skills.owned.map(s => SKILLS[s as unknown as SkillId].name).join(', ')}</div>
          ))}
        </section>
      )}

      {phase === 'final' && (
        <section>
          <h2>🎉 盛宴享受者</h2>
          {enjoyers.map((p, i) => <div key={p.id}>{i + 1}. {p.name} - {getTotalPoints(p)}分 - 晚餐卡:{p.dinnerCards}</div>)}
          <h3>盛宴供应者</h3>
          {providers.map((p, i) => <div key={p.id}>{i + 5}. {p.name} - {getTotalPoints(p)}分</div>)}
        </section>
      )}

      <section>
        <h2>积分榜</h2>
        <table>
          <thead><tr><th>#</th><th>玩家</th><th>原始</th><th>技能</th><th>A</th><th>B</th><th>C</th><th>D</th><th>手牌</th><th>+5</th><th>消耗</th><th>晚餐卡</th><th>总分</th></tr></thead>
          <tbody>
            {sorted.map((p, i) => (
              <tr key={p.id}><td>{i + 1}</td><td>{p.name}</td><td>{p.draws.original}</td><td>{p.draws.skills}</td>
                <td>{p.draws.gameA}</td><td>{p.draws.gameB}</td><td>{p.draws.gameC}</td><td>{p.draws.gameD}</td>
                <td>{getHandPoints(p)}</td><td>+{p.bonus.self}</td><td>-{p.costSpent}</td><td>{p.dinnerCards}</td>
                <td>{getTotalPoints(p)}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default App;