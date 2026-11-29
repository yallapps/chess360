import type { EngineTransport } from './EngineClient';

/**
 * Transport that buffers outgoing commands until the host page reports that the
 * engine worker exists, then forwards them through the platform-specific sender.
 */
export class BufferedTransport implements EngineTransport {
  private sender: ((command: string) => void) | null = null;
  private pending: string[] = [];
  private listeners = new Set<(line: string) => void>();

  send(command: string): void {
    if (this.sender) this.sender(command);
    else this.pending.push(command);
  }

  onLine(listener: (line: string) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  attach(sender: (command: string) => void): void {
    this.sender = sender;
    const queued = this.pending;
    this.pending = [];
    queued.forEach((c) => sender(c));
  }

  detach(): void {
    this.sender = null;
  }

  emit(line: string): void {
    this.listeners.forEach((l) => l(line));
  }
}

export type HostMessage = { type: 'ready' } | { type: 'line'; line: string } | { type: 'error'; message: string };

export function parseHostMessage(data: unknown): HostMessage | null {
  if (typeof data !== 'string') return null;
  try {
    const msg = JSON.parse(data) as Partial<HostMessage>;
    if (msg.type === 'ready') return { type: 'ready' };
    if (msg.type === 'line' && typeof msg.line === 'string') return { type: 'line', line: msg.line };
    if (msg.type === 'error' && typeof msg.message === 'string') return { type: 'error', message: msg.message };
    return null;
  } catch {
    // Not one of our messages (e.g. another script posting to the window).
    return null;
  }
}
