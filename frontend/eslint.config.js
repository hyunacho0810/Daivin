import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import prettier from 'eslint-config-prettier'   // ★ 포맷 규칙 끄기
import { globalIgnores } from 'eslint/config'

export default tseslint.config([
  // 0) 검사 제외 경로
  globalIgnores(['dist', 'build', 'node_modules']),

  // 1) 공통 대상 파일 + 언어 옵션
  {
    files: ['**/*.{ts,tsx,js,jsx}'],
    languageOptions: {
      ecmaVersion: 'latest',          // 최신 문법 인식
      sourceType: 'module',
      globals: globals.browser,   // window/document 등을 전역으로 인정
    },
  },

  // 2) 추천 규칙들
  js.configs.recommended,            // JS 기본 추천
  ...tseslint.configs.recommended,   // TS 추천(Flat config는 스프레드가 필요)
  reactHooks.configs['recommended-latest'], // React Hooks 규칙
  reactRefresh.configs.vite,               // Vite Fast Refresh 규칙

  // 3) 우리 팀 규칙
  {
    rules: {
      // 세미콜론 강제(+ 중복 세미콜론 방지)
      semi: ['error', 'always'],
      'no-extra-semi': 'error',

      // Fast Refresh 권장 패턴(컴포넌트 export 관련) – 과한 경우 warn 정도로
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
           '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
    },
  },

  // 4) Prettier와 겹치는 포맷 규칙은 전부 off (항상 마지막에)
  prettier,
])
