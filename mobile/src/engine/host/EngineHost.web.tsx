import { createElement, useEffect, useRef } from 'react';

import { parseHostMessage } from '../BufferedTransport';
import type { EngineHostProps } from './types';

/** Web variant: the same host page runs in a hidden iframe (bundled, trusted content). */
export function EngineHost({ html, transport, onError }: EngineHostProps) {
  const ref = useRef<HTMLIFrameElement | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== ref.current?.contentWindow) return;
      const data = (event.data as { chess360Engine?: unknown } | null)?.chess360Engine;
      const msg = parseHostMessage(data);
      if (!msg) return;
      if (msg.type === 'line') transport.emit(msg.line);
      else if (msg.type === 'error') onError(new Error(msg.message));
      else transport.attach((command) => ref.current?.contentWindow?.postMessage({ chess360: command }, '*'));
    };
    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      transport.detach();
    };
  }, [transport, onError]);

  return createElement('iframe', {
    ref,
    srcDoc: html,
    title: 'engine',
    'aria-hidden': true,
    style: { display: 'none' },
  });
}
