const { getDefaultConfig } = require('expo/metro-config');

process.env.EXPO_UNSTABLE_METRO_OPTIMIZE_GRAPH ??= '1';
process.env.EXPO_UNSTABLE_TREE_SHAKING ??= '1';

module.exports = getDefaultConfig(__dirname);
