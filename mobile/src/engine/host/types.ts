import type { BufferedTransport } from '../BufferedTransport';

export interface EngineHostProps {
  html: string;
  transport: BufferedTransport;
  onError: (error: Error) => void;
}
