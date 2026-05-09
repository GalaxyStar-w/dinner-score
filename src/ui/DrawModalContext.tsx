import { createContext, useContext, useState, type ReactNode } from 'react';
import type { ManualDrawRequest } from './ManualDrawModal';
import { ManualDrawModal } from './ManualDrawModal';

interface Ctx {
  openManualDraw: (req: ManualDrawRequest) => void;
}

const DrawModalContext = createContext<Ctx | null>(null);

export function DrawModalProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<ManualDrawRequest | null>(null);

  return (
    <DrawModalContext.Provider value={{ openManualDraw: setRequest }}>
      {children}
      {request && <ManualDrawModal request={request} onClose={() => setRequest(null)} />}
    </DrawModalContext.Provider>
  );
}

export function useDrawModal(): Ctx {
  const ctx = useContext(DrawModalContext);
  if (!ctx) throw new Error('useDrawModal must be inside DrawModalProvider');
  return ctx;
}
