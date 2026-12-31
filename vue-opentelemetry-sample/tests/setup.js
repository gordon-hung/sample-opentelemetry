import { vi } from 'vitest'

// Tests stay isolated: any request that is not replaced by a mock fails at once.
const blocked = () => {
  throw new Error('Network access is not allowed in tests')
}
vi.stubGlobal('fetch', blocked)
vi.stubGlobal('XMLHttpRequest', class { constructor() { blocked() } })

// Element Plus observes element sizes, which jsdom does not implement.
vi.stubGlobal('ResizeObserver', class {
  observe() {}
  unobserve() {}
  disconnect() {}
})
