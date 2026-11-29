#!/usr/bin/env node
/**
 * Builds assets/engine/stockfish-host.html from the vendored Stockfish.js
 * "lite single-threaded" build (vendor/stockfish).
 *
 * The page is self-contained: the engine JS and its WASM binary are inlined so
 * it can be loaded from a string into a WebView (iOS/Android) or an iframe
 * (web) with no network access and no file:// fetch permissions.
 *
 * Protocol (both directions are plain JSON messages):
 *   host -> app : {type:'ready'} | {type:'line', line} | {type:'error', message}
 *   app  -> host: window.__chess360Send('<uci command>')   (native)
 *                 postMessage({chess360: '<uci command>'}) (web iframe)
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const vendor = join(root, 'vendor', 'stockfish');
const engineJs = readFileSync(join(vendor, 'stockfish-19-lite-single.js'), 'utf8');
const engineWasm = readFileSync(join(vendor, 'stockfish-19-lite-single.wasm'));

const WASM_NAME = 'chess360-engine.wasm';

// Runs inside the Web Worker before the engine. The engine fetches its WASM by
// URL; we intercept that fetch and serve the inlined bytes instead.
const workerPrelude = `
var __bin = atob(__WASM_B64), __bytes = new Uint8Array(__bin.length);
for (var i = 0; i < __bin.length; i++) __bytes[i] = __bin.charCodeAt(i);
__bin = null;
var __fetch = self.fetch;
self.fetch = function (url) {
  if (String(url).indexOf(${JSON.stringify(WASM_NAME)}) !== -1) {
    return Promise.resolve(new Response(__bytes, { status: 200, headers: { 'Content-Type': 'application/wasm' } }));
  }
  return __fetch.apply(self, arguments);
};
if (typeof WebAssembly.instantiateStreaming !== 'function') {
  WebAssembly.instantiateStreaming = function (resp, imports) {
    return Promise.resolve(resp).then(function (r) { return r.arrayBuffer(); })
      .then(function (buf) { return WebAssembly.instantiate(buf, imports); });
  };
}
`;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body><script>
(function () {
  var WASM_B64 = ${JSON.stringify(engineWasm.toString('base64'))};
  var ENGINE_SRC = ${JSON.stringify(engineJs)};
  var PRELUDE = ${JSON.stringify(workerPrelude)};

  function emit(msg) {
    var data = JSON.stringify(msg);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(data);
    else if (window.parent && window.parent !== window) window.parent.postMessage({ chess360Engine: data }, '*');
  }

  var worker;
  try {
    var src = 'var __WASM_B64 = "' + WASM_B64 + '";\\n' + PRELUDE + '\\n' + ENGINE_SRC;
    var url = URL.createObjectURL(new Blob([src], { type: 'text/javascript' }));
    worker = new Worker(url + '#' + encodeURIComponent(${JSON.stringify(WASM_NAME)}));
  } catch (e) {
    emit({ type: 'error', message: 'Worker creation failed: ' + (e && e.message ? e.message : String(e)) });
    return;
  }
  worker.onmessage = function (ev) {
    if (typeof ev.data === 'string') emit({ type: 'line', line: ev.data });
  };
  worker.onerror = function (ev) {
    emit({ type: 'error', message: (ev && ev.message) || 'Engine worker error' });
  };
  window.__chess360Send = function (cmd) { worker.postMessage(cmd); };
  window.addEventListener('message', function (ev) {
    if (ev && ev.data && typeof ev.data.chess360 === 'string') worker.postMessage(ev.data.chess360);
  });
  emit({ type: 'ready' });
})();
</script></body></html>
`;

const outDir = join(root, 'assets', 'engine');
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, 'stockfish-host.html'), html);
const sha = createHash('sha256').update(html).digest('hex').slice(0, 16);
console.log(`stockfish-host.html written (${(html.length / 1024 / 1024).toFixed(2)} MB, sha256 ${sha})`);
