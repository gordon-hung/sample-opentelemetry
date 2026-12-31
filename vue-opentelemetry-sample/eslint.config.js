import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import globals from 'globals'

export default [
  { ignores: ['dist/**', 'coverage/**'] },
  js.configs.recommended,
  ...vue.configs['flat/essential'],
  { files: ['src/**'], languageOptions: { globals: globals.browser } },
  { files: ['tests/**'], languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { files: ['*.config.js'], languageOptions: { globals: globals.node } }
]
