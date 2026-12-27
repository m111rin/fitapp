import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'tests', 'public'] },
  ...tseslint.configs.recommendedTypeChecked,
  {
    files: ['**/*.ts'],
    languageOptions: {
      parserOptions: { project: ['./tsconfig.json', './tsconfig.sw.json', './tsconfig.node.json'] },
    },
    rules: { '@typescript-eslint/no-explicit-any': 'error', eqeqeq: ['error', 'always', { null: 'ignore' }] },
  },
  { files: ['**/*.js'], ...tseslint.configs.disableTypeChecked },
);
