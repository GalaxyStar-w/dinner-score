import { GameProvider } from '../state/GameContext';
import { DrawModalProvider } from './DrawModalContext';
import { PhaseController } from './PhaseController';
import { SetupPanel } from './SetupPanel';
import { OriginalPanel } from './GamePanels/OriginalPanel';
import { GameAPanel } from './GamePanels/GameAPanel';
import { GameBPanel } from './GamePanels/GameBPanel';
import { GameCPanel } from './GamePanels/GameCPanel';
import { GameDPanel } from './GamePanels/GameDPanel';
import { AuctionPanel } from './SkillAuction/AuctionPanel';
import { SkillActivationPanel } from './SkillActivationPanel';
import { FinalPanel } from './FinalPanel';
import { ScoreBoard } from './ScoreBoard';
import { PlayerList } from './PlayerList';
import { EventLog } from './EventLog';
import { useGame } from '../state/GameContext';
import './App.css';

function Main() {
  const { state } = useGame();
  return (
    <div className="app">
      <header>
        <h1>🍽 Avalon 3.0 免费晚餐争夺战 · 计分系统</h1>
      </header>

      <PhaseController />

      <div className="layout">
        <div className="main-col">
          {state.phase === 'setup' && <SetupPanel />}
          {state.phase === 'original' && <OriginalPanel />}
          {state.phase === 'auction1' && <AuctionPanel stage={1} />}
          {state.phase === 'gameA' && <GameAPanel />}
          {state.phase === 'auction2' && <AuctionPanel stage={2} />}
          {state.phase === 'gameB' && <GameBPanel />}
          {state.phase === 'auction3' && <AuctionPanel stage={3} />}
          {state.phase === 'gameC' && <GameCPanel />}
          {state.phase === 'gameD' && <GameDPanel />}
          {state.phase === 'skillActivation' && <SkillActivationPanel />}
          {state.phase === 'final' && <FinalPanel />}

          <PlayerList />
        </div>
        <div className="side-col">
          <ScoreBoard />
          <EventLog />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <GameProvider>
      <DrawModalProvider>
        <Main />
      </DrawModalProvider>
    </GameProvider>
  );
}
