import { useState } from 'react';
import { useGame } from '../state/GameContext';
import { getSkillModule } from '../modules/registry';
import type { Player } from '../state/GameState';
import type { SkillId, SkillTarget } from '../core/events';
import type { Suit } from '../core/cards';
import { SkillConfigInline } from './SkillAuction/SkillConfigInline';
import { TradeDialog } from './SkillAuction/TradeDialog';

function nameOf(players: Player[], id: string): string {
  return players.find(p => p.id === id)?.name ?? id;
}

interface ActivatableItem {
  player: Player;
  skillId: SkillId;
  priority: number;
  activated: boolean;
  invalid?: boolean;
}

export function SkillActivationPanel() {
  const { engine, state } = useGame();

  const [configuring, setConfiguring] = useState<{ playerId: string; skillId: SkillId } | null>(null);
  const [tempTarget, setTempTarget] = useState<SkillTarget>({});
  const [tradeCtx, setTradeCtx] = useState<{ playerId: string } | null>(null);

  const items: ActivatableItem[] = [];
  for (const p of state.players) {
    for (const s of p.skills) {
      const mod = getSkillModule(s.skillId);
      if (!mod || mod.meta.activationPriority == null) continue;
      items.push({
        player: p,
        skillId: s.skillId as SkillId,
        priority: mod.meta.activationPriority,
        activated: s.activated,
        invalid: s.invalid,
      });
    }
  }
  items.sort((a, b) => a.priority - b.priority);

  const beginConfigure = (it: ActivatableItem) => {
    // 交易：直接弹出 TradeDialog，不走配置展开
    if (it.skillId === 'trade') {
      setTradeCtx({ playerId: it.player.id });
      return;
    }
    setConfiguring({ playerId: it.player.id, skillId: it.skillId });
    const owned = it.player.skills.find(s => s.skillId === it.skillId);
    setTempTarget(owned?.target || {});
  };

  const confirmAndActivate = () => {
    if (!configuring) return;
    const mod = getSkillModule(configuring.skillId);
    if (!mod || !mod.resolve) { setConfiguring(null); return; }

    engine.beginTransaction(`${nameOf(state.players, configuring.playerId)} 发动 ${mod.meta.name}`);
    if (Object.keys(tempTarget).length > 0) {
      engine.dispatch({
        type: 'SET_SKILL_TARGET',
        playerId: configuring.playerId,
        skillId: configuring.skillId,
        target: tempTarget,
      });
    }
    mod.resolve(engine, configuring.playerId, tempTarget);
    engine.dispatch({
      type: 'MARK_SKILL_ACTIVATED',
      playerId: configuring.playerId,
      skillId: configuring.skillId,
    });
    engine.commit();
    setConfiguring(null);
    setTempTarget({});
  };

  const skipInvalid = (it: ActivatableItem) => {
    engine.beginTransaction(`${it.player.name} 跳过无效技能`);
    engine.dispatch({
      type: 'MARK_SKILL_ACTIVATED',
      playerId: it.player.id,
      skillId: it.skillId,
    });
    engine.commit();
  };

  return (
    <section>
      <h2>技能发动（按角标顺序 1→6）</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>
        依次点击"发动"按钮 → 配置目标 → 确认执行。阶段一被动技能（寄生/增福/双选）已在购买时或对应环节生效。
      </p>
      {items.length === 0 && <div style={{ color: 'var(--muted)' }}>没有可发动的有角标技能</div>}
      {items.map(it => {
        const mod = getSkillModule(it.skillId)!;
        const isConfiguring = configuring?.playerId === it.player.id && configuring?.skillId === it.skillId;
        return (
          <div key={`${it.player.id}-${it.skillId}`} className="skill-card stage-2">
            <div className="row">
              <span className="skill-badge">{it.priority}</span>
              <strong style={{ textDecoration: it.invalid ? 'line-through' : 'none' }}>
                {mod.meta.name}
              </strong>
              <span style={{ color: 'var(--muted)' }}>— {it.player.name}</span>
              {it.invalid && <span style={{ color: 'var(--danger)', fontSize: 11 }}>（寄生代价·无效）</span>}
              {it.activated ? (
                <span style={{ color: 'var(--good)' }}>✓ 已处理</span>
              ) : it.invalid ? (
                <button className="ghost" onClick={() => skipInvalid(it)}>跳过</button>
              ) : (
                <button onClick={() => beginConfigure(it)}>{isConfiguring ? '收起' : '发动'}</button>
              )}
            </div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>{mod.meta.description}</div>
            {isConfiguring && (
              <div style={{ marginTop: 10, padding: 8, background: 'var(--bg)', borderRadius: 4 }}>
                <SkillConfigInline
                  skillId={it.skillId}
                  target={tempTarget}
                  onChange={setTempTarget}
                  excludePlayerId={it.player.id}
                />
                <div className="row" style={{ marginTop: 8 }}>
                  <button onClick={confirmAndActivate}>确认发动</button>
                  <button className="ghost" onClick={() => { setConfiguring(null); setTempTarget({}); }}>取消</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {tradeCtx && (
        <TradeDialog
          playerId={tradeCtx.playerId}
          onClose={() => setTradeCtx(null)}
          onDone={() => {
            // 若 TradeDialog 已在自己的事务内 dispatch 过 APPLY_TRADE，则此时已 commit；
            // 这里仅追加 MARK_SKILL_ACTIVATED，作为独立事件
            engine.beginTransaction(`${nameOf(state.players, tradeCtx.playerId)} 交易结束`);
            engine.dispatch({
              type: 'MARK_SKILL_ACTIVATED',
              playerId: tradeCtx.playerId,
              skillId: 'trade',
            });
            engine.commit();
            setTradeCtx(null);
          }}
        />
      )}
    </section>
  );
}

export type { SkillTarget, Suit };
