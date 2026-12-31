import { fileURLToPath } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

// The collector only accepts browser requests from http://localhost:8082.
const server = { port: 8082, strictPort: true }

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
  },
  server,
  preview: server,
  build: {
    // ZoneContextManager cannot follow native async/await, so it is compiled to generators.
    target: 'es2016',
    sourcemap: true
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.spec.js'],
    setupFiles: ['tests/setup.js'],
    restoreMocks: true,
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{js,vue}'],
      // Paths in lcov.info start at the repository root, where Sonar and Codecov read them.
      reporter: ['text', ['lcovonly', { projectRoot: '..' }]]
    }
  }
})
