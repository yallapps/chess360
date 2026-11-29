// Learn more: https://docs.expo.dev/guides/customizing-metro/
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// The Stockfish host page (assets/engine/stockfish-host.html) is shipped as a
// binary asset and loaded at runtime into a WebView (native) or iframe (web).
config.resolver.assetExts.push('html');

// <project>/vendor/ holds the raw engine sources used by scripts/build-engine-host.mjs;
// they must never be bundled as JavaScript modules. Anchored to this project so
// that node_modules folders named "vendor" (e.g. inside react-native) are unaffected.
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
config.resolver.blockList = [new RegExp(`^${escapeRegExp(path.join(__dirname, 'vendor'))}[\\\\/].*`)];

module.exports = config;
