// The rules for studies/: an error is a real fault, everything else is advice.
// How a line looks is nobody's business here. From this folder: npm run lint:studies
import js from '@eslint/js';
import globals from 'globals';

const advice = ['no-unused-vars', 'no-useless-assignment', 'no-empty', 'no-setter-return', 'no-cond-assign', 'no-constant-binary-expression'];

export default [
  { ignores: ['**/dist/**', '**/node_modules/**'] },
  {
    files: ['**/*.js', '**/*.mjs', '**/*.cjs'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: { ...js.configs.recommended.rules, ...Object.fromEntries(advice.map((rule) => [rule, 'warn'])) },
  },
  { files: ['**/*.cjs'], languageOptions: { sourceType: 'commonjs' } },
  // Tools and benches talk to the page they have opened: these names live there.
  {
    files: ['**/*.mjs', '**/*.cjs', '**/bench/**'],
    languageOptions: { globals: { go: 'readonly', gc: 'readonly', CAST: 'readonly', K: 'readonly', snap: 'readonly' } },
  },
];
