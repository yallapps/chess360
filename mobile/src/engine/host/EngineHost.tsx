import { useRef, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';

import { parseHostMessage } from '../BufferedTransport';
import type { EngineHostProps } from './types';

// react-native-webview declares `WebView<P = undefined>` with props `WebViewProps & P`,
// which collapses to `never` under strict TypeScript; re-type it once here.
const TypedWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebView<object>> }>;

/**
 * Invisible WebView running Stockfish (WASM) in a Web Worker. Engine work runs
 * off the React Native JS thread, so the UI never blocks while it thinks.
 */
export function EngineHost({ html, transport, onError }: EngineHostProps) {
  const ref = useRef<WebView<object>>(null);

  const onMessage = (event: WebViewMessageEvent) => {
    const msg = parseHostMessage(event.nativeEvent.data);
    if (!msg) return;
    if (msg.type === 'line') transport.emit(msg.line);
    else if (msg.type === 'error') onError(new Error(msg.message));
    else
      transport.attach((command) => {
        ref.current?.injectJavaScript(`window.__chess360Send(${JSON.stringify(command)});true;`);
      });
  };

  return (
    <View style={styles.hidden} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <TypedWebView
        ref={ref}
        source={{ html, baseUrl: 'https://engine.chess360.local/' }}
        originWhitelist={['*']}
        javaScriptEnabled
        onMessage={onMessage}
        onError={(e) => onError(new Error(`Engine WebView error: ${e.nativeEvent.description}`))}
        onContentProcessDidTerminate={() => onError(new Error('Engine process was terminated by the system'))}
        onRenderProcessGone={() => onError(new Error('Engine process was terminated by the system'))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, opacity: 0, left: -10, top: -10 },
});
