'use strict';

const js = require('@eslint/js');

const nodeGlobals = Object.fromEntries(
  ['require', 'module', 'process', 'console', '__dirname', 'Buffer', 'URL',
    'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'setImmediate', 'structuredClone']
    .map((name) => [name, 'readonly']),
);
const jestGlobals = Object.fromEntries(
  ['describe', 'test', 'it', 'expect', 'jest', 'beforeEach', 'afterEach', 'beforeAll', 'afterAll']
    .map((name) => [name, 'readonly']),
);

module.exports = [
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: { ecmaVersion: 2022, sourceType: 'commonjs', globals: nodeGlobals },
    rules: { 'no-unused-vars': ['error', { argsIgnorePattern: '^_|next', ignoreRestSiblings: true }] },
  },
  { files: ['tests/**/*.js'], languageOptions: { globals: jestGlobals } },
];
