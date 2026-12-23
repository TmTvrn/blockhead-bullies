import js from '@eslint/js';
import globals from 'globals';

// Who may ask whom. A folder in src/ reads from the folders in its list and
// from nobody else. That is what keeps the game playable without a picture and
// the picture replaceable without touching the game.
const LAYERS = {
  core: [],
  game: ['core'],
  pilot: ['core', 'game'],
  modes: ['core', 'game', 'pilot', 'audio'],
  audio: ['core', 'game'],
  actors: ['core', 'game', 'three'],
  print: ['core', 'game', 'actors', 'three'],
  view: ['core', 'game', 'actors', 'print', 'three'],
  ui: ['core', 'game', 'print'],
  app: ['core', 'game', 'pilot', 'modes', 'view'],
};
const layer = ([folder, may]) => {
  const others = Object.keys(LAYERS).filter((name) => name !== folder && !may.includes(name));
  const patterns = [{ regex: `^(\\.\\./)+(${others.join('|')})/`, message: `${folder}/ may only read from: ${may.join(', ') || 'nothing'}.` }];
  if (!may.includes('three')) patterns.push({ regex: '^three', message: `${folder}/ knows nothing about pictures.` });
  return { files: [`src/${folder}/**/*.js`], rules: { 'no-restricted-imports': ['error', { patterns }] } };
};

export default [
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  js.configs.recommended,
  {
    rules: {
      'no-var': 'error',
      'prefer-const': 'warn',
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-unused-vars': [
        'error',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrors: 'all',
          ignoreRestSiblings: true,
        },
      ],
      'no-empty': ['error', { allowEmptyCatch: false }],
      'no-sequences': 'error',
      'no-shadow': 'warn',
      semi: ['warn', 'always'],
      quotes: ['warn', 'single', { avoidEscape: true, allowTemplateLiterals: true }],
    },
  },
  {
    files: ['src/**/*.js'],
    languageOptions: {
      globals: globals.browser,
    },
  },
  ...Object.entries(LAYERS).map(layer),
  {
    files: ['scripts/*.mjs', 'test/**/*.js', 'eslint.config.js'],
    languageOptions: {
      globals: globals.node,
    },
    rules: {
      'no-console': 'off',
    },
  },
];
