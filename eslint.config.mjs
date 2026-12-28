import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '.docusaurus/**',
      'build/**',
      'node_modules/**',
      'static/**',
      'blog/**',
      'docs/**',
    ],
  },
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    // 站点配置、插件与构建脚本走 CommonJS，且需要 Node 全局对象
    files: ['*.js', 'src/plugins/**/*.js', 'scripts/**/*.js'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        __dirname: 'readonly',
        module: 'writable',
        require: 'readonly',
        process: 'readonly',
        URL: 'readonly',
        console: 'readonly',
      },
    },
    rules: {'@typescript-eslint/no-require-imports': 'off'},
  },
  {
    files: ['**/*.{ts,tsx}'],
    // 未定义标识符由 TypeScript 负责，重复的 no-undef 只会误报 JSX 全局
    rules: {'no-undef': 'off'},
  },
);
