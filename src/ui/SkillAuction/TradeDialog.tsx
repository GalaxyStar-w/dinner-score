import { useState, useMemo, useEffect } from 'react';
import { useGame } from '../../state/GameContext';
import { cardLabel } from '../../core/cards';
import type { Card } from '../../core/cards';

/**
 * 交易技能
 * 规则：
 * 1. 玩家先在自己手牌中选定【待交易】卡
 * 2. 系统随机打乱所有其他玩家的顺序作为候选对象
 * 3. 对当前候选者，从对方全部卡中随机抽 1 张展示
 * 4. 玩家 接受（交换）/ 拒绝（换下一位） / 放弃
 * 5. 直到成交或耗尽候选（每人只能被试一次）
 */
export function TradeDialog({
  playerId, onClose, onDone,
}: {
  playerId: string;
  onClose: () => void;
  onDone: () => void;
}) {
  const { engine, state } = useGame();
  const me = state.players.find(p => p.id === playerId)!;
  const myAll = [...me.handGold, ...me.handSilver];

  // 候选对象随机顺序（只初始化一次）
  const candidates = useMemo(() => {
    const others = state.players.filter(p => p.id !== playerId);
    // Fisher-Yates 洗牌
    const shuffled = [...others];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.map(p => p.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playerId]);

  // 阶段 1：选待交易卡
  const [giveCardId, setGiveCardId] = useState<string>('');
  // 阶段 2：抽卡 & 交互
  const [step, setStep] = useState(0);
  const [pickedCardId, setPickedCardId] = useState<string | null>(null);
  const [finished, setFinished] = useState<'none' | 'exhausted' | 'abandoned'>('none');

  // 当进入新 step 时，自动为当前对象随机抽一张（useEffect 中调用，安全）
  useEffect(() => {
    if (!giveCardId) return;
    if (finished !== 'none') return;
    if (step >= candidates.length) {
      setFinished('exhausted');
      return;
    }
    const target = state.players.find(p => p.id === candidates[step]);
    if (!target) { setStep(step + 1); return; }
    const targetAll = [...target.handGold, ...target.handSilver];
    if (targetAll.length === 0) {
      // 对方无卡自动跳过
      const t = setTimeout(() => setStep(step + 1), 400);
      return () => clearTimeout(t);
    }
    const pick = targetAll[Math.floor(Math.random() * targetAll.length)];
    setPickedCardId(pick.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, giveCardId, finished]);

  // 阶段 1 UI
  if (!giveCardId) {
    return (
      <Modal>
        <h3>交易 · 选定【待交易】卡</h3>
        <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 10 }}>
          从你手牌中选择一张作为【待交易】卡交换出去。
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {myAll.map(c => (
            <button
              key={c.id}
              className="secondary"
              onClick={() => setGiveCardId(c.id)}
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              {cardLabel(c)} ({c.value})
            </button>
          ))}
          {myAll.length === 0 && (
            <span style={{ color: 'var(--muted)', fontSize: 12 }}>（你没有可交易的卡）</span>
          )}
        </div>
        <button className="ghost" onClick={() => { onDone(); onClose(); }} style={{ marginTop: 10 }}>
          放弃交易
        </button>
      </Modal>
    );
  }

  const giveCard = myAll.find(c => c.id === giveCardId)!;

  if (finished === 'exhausted') {
    return (
      <Modal>
        <h3>交易结束</h3>
        <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 10 }}>
          已尝试所有 {candidates.length} 位玩家，均拒绝或无卡，本次交易未成交。
        </div>
        <button onClick={() => { onDone(); onClose(); }}>确定</button>
      </Modal>
    );
  }

  const target = state.players.find(p => p.id === candidates[step]);
  const targetAll = target ? [...target.handGold, ...target.handSilver] : [];
  const pickedCard: Card | null = pickedCardId
    ? (targetAll.find(c => c.id === pickedCardId) || null)
    : null;

  const accept = () => {
    if (!pickedCard || !target) return;
    engine.beginTransaction(`${me.name} 与 ${target.name} 交易`);
    engine.dispatch({
      type: 'APPLY_TRADE',
      fromPlayerId: playerId,
      toPlayerId: target.id,
      giveCardId,
      receiveCardId: pickedCard.id,
    });
    engine.commit();
    onDone();
    onClose();
  };

  const reject = () => {
    setPickedCardId(null);
    setStep(step + 1);
  };

  return (
    <Modal>
      <h3>交易 · 尝试第 {step + 1}/{candidates.length} 位：{target?.name ?? '...'}</h3>

      <div style={{ margin: '10px 0', display: 'flex', gap: 20, alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>你给出</div>
          <div className={`card-chip ${giveCard.color}`} style={{ fontSize: 16, padding: '6px 12px', margin: 4 }}>
            {cardLabel(giveCard)} ({giveCard.value})
          </div>
        </div>
        <div style={{ fontSize: 20, color: 'var(--accent)' }}>⇄</div>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--muted)' }}>从对方 {targetAll.length} 张中随机抽到</div>
          {pickedCard ? (
            <div className={`card-chip ${pickedCard.color}`} style={{ fontSize: 16, padding: '6px 12px', margin: 4 }}>
              🎴 {cardLabel(pickedCard)} ({pickedCard.value})
            </div>
          ) : targetAll.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--muted)', padding: '10px' }}>（对方无卡，自动跳过）</div>
          ) : (
            <div style={{ fontSize: 12, color: 'var(--muted)', padding: '10px' }}>抽取中…</div>
          )}
        </div>
      </div>

      <div className="row" style={{ justifyContent: 'center', marginTop: 10 }}>
        <button onClick={accept} disabled={!pickedCard}>✓ 接受，成交</button>
        <button className="secondary" onClick={reject}>✗ 拒绝，换下一位</button>
        <button className="ghost" onClick={() => { setFinished('abandoned'); onDone(); onClose(); }}>
          放弃交易
        </button>
      </div>
    </Modal>
  );
}

function Modal({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 100,
    }}>
      <div style={{
        background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8,
        padding: 16, maxWidth: 540, minWidth: 380,
      }}>
        {children}
      </div>
    </div>
  );
}
