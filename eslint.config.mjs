import js from '@eslint/js'
import tseslint from 'typescript-eslint'

const platformModules = {
  regex: '^(?![.]{1,2}/)',
  message: 'The shared learning core may only import its own modules.',
}
const workspaceSource = {
  regex: '(?:^@haru/[^/]+/|(?:^|/)(?:apps|packages)/)',
  message: 'Import shared code through public workspace package exports.',
}

export default tseslint.config(
  { ignores: ['**/dist/**', '**/.expo/**', '**/expo-env.d.ts', '**/node_modules/**', 'packages/content/generated/**'] },
  {
    files: ['apps/**/*.{ts,tsx}', 'packages/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
  },
  {
    files: ['apps/**/*.{ts,tsx}'],
    rules: { 'no-restricted-imports': ['error', { patterns: [workspaceSource] }] },
  },
  {
    files: ['packages/learning/src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [
        platformModules,
        { regex: String.raw`(?:^|/)(?:apps|infrastructure|presentation)(?:/|$)|^(?:\.\./){2}`, message: 'Application may import other use cases and domain modules.' },
      ] }],
    },
  },
  {
    files: ['packages/learning/src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [
        platformModules,
        { regex: String.raw`^\.\./`, message: 'Domain may only depend on other domain modules.' },
      ] }],
    },
  },
)
