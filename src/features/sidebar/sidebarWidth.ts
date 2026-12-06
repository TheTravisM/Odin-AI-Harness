// tokens.css owns the sidebar width tokens; the collapse animates in pixels,
// so the tokens are read and converted. Fallbacks keep this usable where
// computed styles are unavailable (e.g. jsdom).
function readTokenPx(property: string, fallbackRem: number): number {
  const rootStyles = getComputedStyle(document.documentElement)
  const remPx = Number.parseFloat(rootStyles.fontSize) || 16
  const rem = Number.parseFloat(rootStyles.getPropertyValue(property)) || fallbackRem
  return rem * remPx
}

export function getSidebarWidthPx(): number {
  return readTokenPx('--sidebar-width', 17.5)
}

export function getSidebarCollapsedWidthPx(): number {
  return readTokenPx('--sidebar-collapsed-width', 3)
}