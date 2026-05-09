import type { GameEngine } from '../core/engine';
import type { DrawSource } from '../core/events';
import type { GameDrawInstruction } from '../modules/games/types';

/**
 * 根据寄生/增福效果展开原始指令，得到完整的抽卡指令列表。
 * 不做实际抽卡，只返回"要为谁抽几张"。
 */
export function expandInstructions(
  engine: GameEngine,
  baseInstructions: GameDrawInstruction[],
  source: DrawSource,
): GameDrawInstruction[] {
  const state = engine.getState();
  const result: GameDrawInstruction[] = [...baseInstructions];

  // 增福：该玩家的 blessingRound 匹配当前 source，则三倍
  // （已拥有 count，需要再追加 count * 2）
  for (const p of state.players) {
    if (p.blessingRound && phaseMatchesSource(p.blessingRound, source)) {
      const mine = baseInstructions.find(ins => ins.playerId === p.id);
      if (mine && mine.count > 0) {
        result.push({ playerId: p.id, count: mine.count * 2 });
      }
    }
  }

  // 寄生：若宿主有抽卡，寄生者同等获得
  for (const p of state.players) {
    if (!p.parasiteHost) continue;
    const host = baseInstructions.find(ins => ins.playerId === p.parasiteHost);
    if (host && host.count > 0) {
      result.push({ playerId: p.id, count: host.count });
    }
  }

  return result;
}

/**
 * 执行一批抽卡指令（random 模式）。
 * 若为 manual 模式，调用方应使用 ManualDrawModal。
 */
export function executeDrawsRandom(
  engine: GameEngine,
  baseInstructions: GameDrawInstruction[],
  source: DrawSource,
  label: string,
) {
  engine.beginTransaction(label);
  const expanded = expandInstructions(engine, baseInstructions, source);
  for (const { playerId, count } of expanded) {
    if (count > 0) engine.performDraw(playerId, count, source);
  }
  engine.commit();
}

function phaseMatchesSource(phase: string, source: DrawSource): boolean {
  return phase === source;
}
