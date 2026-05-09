import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { getSkillsByStage } from '../../modules/registry';
import { cardLabel, splitChange } from '../../core/cards';
import type { SkillId, Phase, SkillTarget } from '../../core/events';
import type { Player } from '../../state/GameState';

// Stage 1 的寄生/增福需要在购买时就配置（被动/常态生效）
const IMMEDIATE_CONFIG_SKILLS: SkillId[] = ['parasite', 'blessing'];

const PHASES_FOR_BLESSING: { id: Phase; name: string }[] = [
  { id: 'original', name: '原始财富' },
  { id: 'gameA', name: '游戏A' },
  { id: 'gameB', name: '游戏B' },
  { id: 'gameC', name: '游戏C' },
  { id: 'gameD', name: '游戏D' },
];

export function AuctionPanel({ stage }: { stage: 1 | 2 | 3 }) {
  const { engine, state } = useGame();
  const skills = getSkillsByStage(stage);
  const [buyerId, setBuyerId] = useState('');
  const [skillId, setSkillId] = useState<SkillId | ''>('');
  const [paidCardIds, setPaidCardIds] = useState<string[]>([]);
  const [cost, setCost] = useState(0);
  const [immediateTarget, setImmediateTarget] = useState<SkillTarget>({});

  const buyer: Player | undefined = state.players.find(p => p.id === buyerId);
  const skillMod = skillId ? skills.find(s => s.meta.id === skillId) : undefined;

  const paidCards = buyer ? buyer.handGold.filter(c => paidCardIds.includes(c.id)) : [];
  const totalPaid = paidCards.reduce((sum, c) => sum + c.value, 0);
  const refundValue = totalPaid - cost;
  const canPurchase = buyer && skillId && paidCardIds.length > 0 && totalPaid >= cost && cost >= 0;

  const togglePaidCard = (cid: string) => {
    setPaidCardIds(paidCardIds.includes(cid)
      ? paidCardIds.filter(x => x !== cid)
      : [...paidCardIds, cid]);
  };

  const needsImmediateConfig = skillId && IMMEDIATE_CONFIG_SKILLS.includes(skillId as SkillId);

  const purchase = () => {
    if (!buyer || !skillId || paidCardIds.length === 0) return;
    if (totalPaid < cost) { alert('支付卡总面值不足'); return; }
    if (cost < 0) return;

    // Stage 1 即时配置技能的目标校验
    if (needsImmediateConfig) {
      if (skillId === 'parasite' && !immediateTarget.playerIds?.length) {
        alert('寄生必须选择宿主');
        return;
      }
      if (skillId === 'blessing' && !immediateTarget.round) {
        alert('增福必须选择一轮');
        return;
      }
    }

    engine.beginTransaction(`${buyer.name} 购买 ${skillMod?.meta.name}`);
    const refundDenoms = refundValue > 0 ? splitChange(refundValue) : [];
    const refundCardIds = refundDenoms.map((_, i) => `silver-${Date.now()}-${i}`);
    engine.dispatch({
      type: 'PURCHASE_SKILL',
      playerId: buyer.id,
      skillId: skillId as SkillId,
      paidCardIds,
      cost,
      refundCardIds,
    });
    // 寄生代价：该玩家在后续（stage 2、3）购买的技能视为无效
    const hasParasiteBefore = buyer.skills.some(s => s.skillId === 'parasite');
    if (hasParasiteBefore && stage > 1) {
      engine.dispatch({
        type: 'MARK_SKILL_INVALID',
        playerId: buyer.id,
        skillId: skillId as SkillId,
      });
    }
    // 即时配置（Stage 1）
    if (needsImmediateConfig && Object.keys(immediateTarget).length > 0) {
      engine.dispatch({
        type: 'SET_SKILL_TARGET',
        playerId: buyer.id,
        skillId: skillId as SkillId,
        target: immediateTarget,
      });
    }
    engine.commit();
    setBuyerId(''); setSkillId(''); setPaidCardIds([]); setCost(0); setImmediateTarget({});
  };

  return (
    <section>
      <h2>技能拍卖 · 阶段 {stage}</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
        {skills.map(s => (
          <div key={s.meta.id} className={`skill-card stage-${stage}`}>
            <div style={{ fontWeight: 600, color: 'var(--gold)' }}>
              {s.meta.activationPriority != null && (
                <span className="skill-badge">{s.meta.activationPriority}</span>
              )}
              {s.meta.name}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>{s.meta.description}</div>
          </div>
        ))}
      </div>

      <h3>录入拍卖结果</h3>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 6 }}>
        有角标的技能在【技能发动】阶段再配置目标（花色/玩家/点数等）
      </div>
      <div className="row">
        <select value={buyerId} onChange={e => { setBuyerId(e.target.value); setPaidCardIds([]); setImmediateTarget({}); }}>
          <option value="">买家</option>
          {state.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select value={skillId} onChange={e => { setSkillId(e.target.value as SkillId); setImmediateTarget({}); }}>
          <option value="">选技能</option>
          {skills.map(s => <option key={s.meta.id} value={s.meta.id}>{s.meta.name}</option>)}
        </select>
        <span>成交价:</span>
        <input type="number" min={0} value={cost} onChange={e => setCost(Math.max(0, parseInt(e.target.value) || 0))} />
      </div>

      {buyer && (
        <div style={{ marginTop: 8 }}>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>
            选择用于支付的金卡（可多选，总面值 ≥ 成交价）：
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {buyer.handGold.map(c => {
              const selected = paidCardIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  className={selected ? '' : 'secondary'}
                  onClick={() => togglePaidCard(c.id)}
                  style={{ fontSize: 11, padding: '4px 8px' }}
                >
                  {selected && '✓ '}{cardLabel(c)} ({c.value})
                </button>
              );
            })}
            {buyer.handGold.length === 0 && (
              <span style={{ color: 'var(--muted)', fontSize: 12 }}>（无金卡可支付）</span>
            )}
          </div>
          {paidCardIds.length > 0 && (
            <div style={{ marginTop: 6, fontSize: 12, color: refundValue < 0 ? 'var(--danger)' : 'var(--muted)' }}>
              已选 {paidCardIds.length} 张，总面值 {totalPaid}，成交价 {cost}
              {refundValue > 0 && (
                <>
                  {' → 找零 '}
                  {splitChange(refundValue).map((d, i) => (
                    <span key={i} className="card-chip silver" style={{ fontSize: 11 }}>
                      {paidCards[0]?.suit === 'joker' ? 'Joker' : ''}{d}
                    </span>
                  ))}
                  <span> (共 {refundValue} 分银卡)</span>
                </>
              )}
              {refundValue === 0 && ` → 无找零`}
              {refundValue < 0 && ` → 面值不足！`}
            </div>
          )}
        </div>
      )}

      {needsImmediateConfig && buyer && (
        <div style={{ marginTop: 10, padding: 8, background: 'var(--bg)', borderRadius: 4 }}>
          <div style={{ fontSize: 12, color: 'var(--gold)' }}>立即配置（此技能为被动/常态）：</div>
          {skillId === 'parasite' && (
            <div className="row">
              <span>宿主:</span>
              <select
                value={immediateTarget.playerIds?.[0] || ''}
                onChange={e => setImmediateTarget({ playerIds: e.target.value ? [e.target.value] : [] })}
              >
                <option value="">选择</option>
                {state.players.filter(p => p.id !== buyer.id).map(p =>
                  <option key={p.id} value={p.id}>{p.name}</option>
                )}
              </select>
            </div>
          )}
          {skillId === 'blessing' && (
            <div className="row">
              <span>增福轮次:</span>
              <select
                value={immediateTarget.round || ''}
                onChange={e => setImmediateTarget({ round: e.target.value as Phase })}
              >
                <option value="">选择</option>
                {PHASES_FOR_BLESSING.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </div>
          )}
        </div>
      )}

      <button onClick={purchase} style={{ marginTop: 10 }} disabled={!canPurchase}>
        完成购买
      </button>
    </section>
  );
}
