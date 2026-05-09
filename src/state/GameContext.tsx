import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { GameEngine } from '../core/engine';
import type { GameState } from './GameState';

interface Ctx {
  engine: GameEngine;
  state: GameState;
}

const GameContext = createContext<Ctx | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const engine = useMemo(() => new GameEngine(), []);
  const [state, setState] = useState<GameState>(engine.getState());

  useEffect(() => engine.subscribe(setState), [engine]);

  return (
    <GameContext.Provider value={{ engine, state }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): Ctx {
  const ctx = useContext(GameContext);
  if (!ctx) throw new Error('useGame must be used within GameProvider');
  return ctx;
}
