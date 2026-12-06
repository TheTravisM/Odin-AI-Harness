// jsdom does not implement window.matchMedia. This utility installs a
// controllable stub so theme logic works in tests and OS color-scheme
// changes can be simulated.

class FakeMediaQueryList extends EventTarget implements MediaQueryList {
  readonly media = '(prefers-color-scheme: dark)'
  matches = false
  onchange: MediaQueryList['onchange'] = null

  // The change event we dispatch carries the MediaQueryListEvent extras
  // (matches, media), so narrowing to EventListener is safe.
  addListener(callback: MediaQueryList['onchange']): void {
    if (callback) this.addEventListener('change', callback as EventListener)
  }

  removeListener(callback: MediaQueryList['onchange']): void {
    if (callback) this.removeEventListener('change', callback as EventListener)
  }
}

export function stubMatchMedia(prefersDark = false): {
  setPrefersDark: (dark: boolean) => void
} {
  const list = new FakeMediaQueryList()
  list.matches = prefersDark
  window.matchMedia = () => list

  return {
    setPrefersDark(dark: boolean) {
      list.matches = dark
      const event = new Event('change')
      Object.defineProperty(event, 'matches', { value: dark })
      list.dispatchEvent(event)
    },
  }
}