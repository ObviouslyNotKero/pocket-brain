const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    rules: { 'no-warning-comments': 'off', 'no-inline-comments': ['error', { ignorePattern: 'eslint-' }], 'line-comment-position': 'off' },
  },
  { ignores: ['dist/*', '.worktrees/*', '.expo/*', 'android/*', 'ios/*'] },
]);
