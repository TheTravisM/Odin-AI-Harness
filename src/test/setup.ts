import '@testing-library/jest-dom/vitest'
import { afterEach } from 'vitest'
import { cleanup } from '@testing-library/react'
import { stubMatchMedia } from './matchMedia'

// jsdom has no matchMedia; default the stub to the light scheme. Tests that
// simulate an OS scheme change re-stub with stubMatchMedia().
stubMatchMedia()

afterEach(cleanup)