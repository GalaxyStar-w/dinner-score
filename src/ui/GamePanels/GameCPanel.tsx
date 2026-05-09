import { useState } from 'react';
import { useGame } from '../../state/GameContext';
import { GameC } from '../../modules/games/gameC';
import type { GameCConfig, EliminationRound } from '../../modules/games/gameC';
import { useRunGame } from './useRunGame';

export function GameCPanel() {
  const { engine, state } = useGame();
  const runGame = useRunGame();
  const [realSpeakerId, setReal] = useState('');
  const [fakeIds, setFakes] = useState<string[]>([]);
  const [juryIds, setJury] = useState<string[]>([]);
  const [round, setRound] = useState<EliminationRound>(0);
  const [fakeDist, setFakeDist] = useState<Record<string, number>>({});

  const toggle = (list: string[], setList: (v: string[]) => void, pid: string) => {
    setList(list.includes(pid) ? list.filter(x => x !== pid) : [...list, pid]);
  };

  const run = () => {
    const cfg: GameCConfig = {
      realSpeakerId, fakeSpeakerIds: fakeIds, juryIds,
      realEliminatedRound: round,
      fakeDistribution: fakeDist,
    };
    const instructions = GameC.play(engine, cfg);
    runGame(instructions, 'gameC', '游戏C结算');
  };

  const total = Object.values(fakeDist).reduce((a, b) => a + b, 0);

  return (
    <section>
      <h2>{GameC.meta.name}</h2>
      <p style={{ color: 'var(--muted)', fontSize: 12 }}>{GameC.meta.description}</p>
      <div className="row">
        <strong>真演说家:</strong>
        <select value={realSpeakerId} onChange={e => setReal(e.target.value)}>
          <option value="">选择</option>
          {state.players.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      <h3>假演说家（3 位）</h3>
      <div className="row">
        {state.players.filter(p => p.id !== realSpeakerId && !juryIds.includes(p.id)).map(p => (
          <label key={p.id} style={{ fontSize: 12, marginRight: 8 }}>
            <input type="checkbox" checked={fakeIds.includes(p.id)} onChange={() => toggle(fakeIds, setFakes, p.id)} />
            {p.name}
          </label>
        ))}
      </div>
      <h3>庭审团</h3>
      <div className="row">
        {state.players.filter(p => p.id !== realSpeakerId && !fakeIds.includes(p.id)).map(p => (
          <label key={p.id} style={{ fontSize: 12, marginRight: 8 }}>
            <input type="checkbox" checked={juryIds.includes(p.id)} onChange={() => toggle(juryIds, setJury, p.id)} />
            {p.name}
          </label>
        ))}
      </div>
      <div className="row" style={{ marginTop: 8 }}>
        <strong>真演说家淘汰轮次:</strong>
        <select value={round} onChange={e => setRound(parseInt(e.target.value) as EliminationRound)}>
          <option value={0}>未淘汰（真3，庭审每人2）</option>
          <option value={1}>第一轮被淘汰（假每人1）</option>
          <option value={2}>第二轮被淘汰（假每人2）</option>
          <option value={3}>第三轮被淘汰（假合计5，自分）</option>
        </select>
      </div>
      {round === 3 && (
        <div>
          <h3>假演说家合计 5 次抽卡分配（当前总: {total}/5）</h3>
          {fakeIds.map(fid => {
            const p = state.players.find(pp => pp.id === fid);
            if (!p) return null;
            return (
              <div key={fid} className="row">
                <span style={{ width: 100 }}>{p.name}</span>
                <input
                  type="number" min={0} max={5}
                  value={fakeDist[fid] || 0}
                  onChange={e => setFakeDist({ ...fakeDist, [fid]: parseInt(e.target.value) || 0 })}
                />
              </div>
            );
          })}
        </div>
      )}
      <button onClick={run} style={{ marginTop: 8 }}>执行抽卡</button>
    </section>
  );
}
