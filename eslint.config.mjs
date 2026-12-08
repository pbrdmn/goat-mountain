import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist/', 'node_modules/'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      // tsc (noUnusedLocals/noUnusedParameters) is the source of truth for
      // unused code; this only catches what slips through, with the _ habit.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['src/**/*.ts'],
    rules: {
      // TypeScript already reports undefined identifiers.
      'no-undef': 'off',
    },
  },
  {
    // The art pipeline is plain Node scripts.
    files: ['tools/**/*.mjs'],
    languageOptions: {
      globals: globals.node,
    },
  }
);
