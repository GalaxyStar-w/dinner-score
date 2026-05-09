import { useState, useEffect } from 'react';
import { useGame } from '../state/GameContext';
import type { GameDrawInstruction } from '../modules/games/types';
import type { DrawSource } from '../core/events';
import type { Card } from '../core/cards';
import { cardLabel } from '../core/cards';

export interface ManualDrawRequest {
  instructions: GameDrawInstruction[];
  source: DrawSource;
  label: string;
  onApply: () => void;     // 录入完成后调用的回调（此时所有 performDraw 已执行）
}

/**
 * 手动抽卡模态框：根据 instructions 顺序引导玩家为每位玩家选择每张卡
 */
export function ManualDrawModal({ request, onClose }: { request: ManualDrawRequest; onClose: () => void }) {
  const { engine, state } = useGame();
  // 展开：每一条 (playerId, ith) 作为一个子步骤
  const steps: { playerId: string; idx: number; total: number }[] = [];
  for (const ins of request.instructions) {
    for (let i = 0; i < ins.count; i++) {
      steps.push({ playerId: ins.playerId, idx: i + 1, total: ins.count });
    }
  }

  const [stepIdx, setStepIdx] = useState(0);
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    if (!hasStarted && steps.length > 0) {
      engine.beginTransaction(request.label);
      setHasStarted(true);
    }
  }, [hasStarted, engine, request.label, steps.length]);

  if (steps.length === 0) {
    // 没有任何抽卡指令，直接关
    useEffectNoop(() => { onClose(); request.onApply(); });
    return null;
  }

  const finish = () => {
    engine.commit();
    request.onApply();
    onClose();
  };

  if (stepIdx >= steps.length) {
    // 所有步骤完成
    finish();
    return null;
  }

  const cur = steps[stepIdx];
  const player = state.players.find(p => p.id === cur.playerId)!;
  const poolCards = state.deck.pool;

  const pickCard = (card: Card) => {
    engine.performDraw(cur.playerId, 1, request.source, [card]);
    setStepIdx(stepIdx + 1);
  };

  const skip = () => {
    setStepIdx(stepIdx + 1);
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 100,
    }}>
      <div style={{
        background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 8,
        padding: 16, maxWidth: 600, maxHeight: '80vh', overflow: 'auto',
      }}>
        <h3 style={{ marginTop: 0 }}>
          {request.label} — {player.name} 第 {cur.idx}/{cur.total} 张
        </h3>
        <div style={{ color: 'var(--muted)', fontSize: 12, marginBottom: 8 }}>
          已完成 {stepIdx}/{steps.length}。点击下方卡牌录入 {player.name} 抽到的实际卡。
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {poolCards.map(c => (
            <button
              key={c.id}
              className="secondary"
              onClick={() => pickCard(c)}
              style={{ fontSize: 11, padding: '4px 8px' }}
            >
              {cardLabel(c)} ({c.value})
            </button>
          ))}
        </div>
        <div style={{ marginTop: 12, display: 'flex', gap: 8 }}>
          <button className="ghost" onClick={skip}>跳过此抽（不抽到任何卡）</button>
          <button className="danger" onClick={() => { engine.undo(); onClose(); }}>取消整轮</button>
        </div>
      </div>
    </div>
  );
}

function useEffectNoop(fn: () => void) {
  useEffect(fn, []);
}
