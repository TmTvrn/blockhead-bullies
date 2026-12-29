// The rules of game/eslint.config.js for this level. Run: node test/check.mjs lint   (the tools come from game/node_modules)
import { createRequire } from 'node:module';

const fromGame = createRequire(new URL('../../game/package.json', import.meta.url));
const js = fromGame('@eslint/js');
const globals = fromGame('globals');

// What can be played without a picture knows nothing about pictures.
const RULES_OF_PLAY = [
  'sim/**/*.js',
  'foes/**/*.js',
  'parts/index.js',
  'parts/*/{*-play,play,path}.js',
  'parts/!(hall)/places.js',
  'test/bot.js',
];
const noPictures = {
  patterns: [
    { regex: '^three', message: 'The simulation knows nothing about pictures.' },
    { regex: '/view/|/(decor|things)\\.js$', message: 'The simulation never reads from the view.' },
  ],
};

export default [
  { ignores: ['dist/**'] },
  js.configs.recommended,
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    // Red is what finds real faults; the rest is advice.
    rules: {
      'no-var': 'error',
      'prefer-const': 'warn',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'all', ignoreRestSiblings: true },
      ],
      'no-empty': ['error', { allowEmptyCatch: false }],
      'no-sequences': 'warn',
      'no-void': 'warn',
      'no-shadow': 'warn',
    },
  },
  { files: RULES_OF_PLAY, rules: { 'no-restricted-imports': ['error', noPictures] } },
];
