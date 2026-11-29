import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { BufferedTransport } from './BufferedTransport';
import { EngineClient, type EngineStatus } from './EngineClient';
import { EngineHost } from './host/EngineHost';
import { loadEngineHtml } from './host/loadEngineHtml';

interface EngineContextValue {
  client: EngineClient | null;
  status: EngineStatus;
  error: Error | null;
  restart: () => void;
}

const EngineContext = createContext<EngineContextValue | null>(null);

/**
 * Owns the single Stockfish instance of the app. The engine is started once and
 * shared by game and analysis screens; `restart` recreates it after a failure.
 */
export function EngineProvider({ children }: { children: ReactNode }) {
  const [html, setHtml] = useState<string | null>(null);
  const [generation, setGeneration] = useState(0);
  const [status, setStatus] = useState<EngineStatus>('starting');
  const [error, setError] = useState<Error | null>(null);
  const [client, setClient] = useState<EngineClient | null>(null);
  const htmlRef = useRef<string | null>(null);

  const fail = useCallback((e: Error) => {
    console.error('[engine]', e);
    setError(e);
    setStatus('error');
  }, []);

  // Loads the host page once; retried on restart if the first load failed.
  useEffect(() => {
    if (htmlRef.current) return;
    let alive = true;
    loadEngineHtml()
      .then((h) => {
        htmlRef.current = h;
        if (alive) setHtml(h);
      })
      .catch((e: unknown) => alive && fail(e instanceof Error ? e : new Error(String(e))));
    return () => {
      alive = false;
    };
  }, [fail, generation]);

  // A new transport + client per generation; the EngineHost is remounted with it.
  const transport = useMemo(() => {
    void generation;
    return new BufferedTransport();
  }, [generation]);

  useEffect(() => {
    if (!html) return;
    const c = new EngineClient(transport);
    let alive = true;
    setStatus('starting');
    setError(null);
    c.init()
      .then(() => {
        if (!alive) return;
        setClient(c);
        setStatus('ready');
      })
      .catch((e: unknown) => alive && fail(e instanceof Error ? e : new Error(String(e))));
    return () => {
      alive = false;
      c.dispose();
      setClient(null);
    };
  }, [html, transport, fail]);

  const restart = useCallback(() => setGeneration((g) => g + 1), []);

  const value = useMemo(() => ({ client, status, error, restart }), [client, status, error, restart]);

  return (
    <EngineContext.Provider value={value}>
      {children}
      {html ? <EngineHost key={generation} html={html} transport={transport} onError={fail} /> : null}
    </EngineContext.Provider>
  );
}

export function useEngine(): EngineContextValue {
  const ctx = useContext(EngineContext);
  if (!ctx) throw new Error('useEngine must be used inside <EngineProvider>');
  return ctx;
}
