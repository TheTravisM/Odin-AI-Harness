import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { stubMatchMedia } from './matchMedia'

// The node-environment tests (api/, adapter SSE parsing) run without a DOM;
// the stubs below are only meaningful where window exists.
if (typeof window !== 'undefined') {
  // jsdom has no matchMedia; default the stub to the light scheme. Tests that
  // simulate an OS scheme change re-stub with stubMatchMedia().
  stubMatchMedia()

  // Radix Popper (Tooltip.Content) measures its anchor with ResizeObserver,
  // which jsdom does not implement; a no-op stub is enough for tests.
  class ResizeObserverStub {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }
  globalThis.ResizeObserver = ResizeObserverStub

  afterEach(cleanup)
}