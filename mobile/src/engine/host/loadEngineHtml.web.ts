import { Asset } from 'expo-asset';

const ENGINE_HOST = require('../../../assets/engine/stockfish-host.html');

export async function loadEngineHtml(): Promise<string> {
  const asset = Asset.fromModule(ENGINE_HOST);
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error(`Engine asset request failed: HTTP ${response.status}`);
  return response.text();
}
