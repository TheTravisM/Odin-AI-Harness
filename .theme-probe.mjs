import { chromium } from 'playwright'

const browser = await chromium.launch()

async function probe(label, osScheme, savedTheme) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    colorScheme: osScheme,
  })
  const page = await context.newPage()
  await page.addInitScript((theme) => {
    localStorage.setItem(
      'odin-ai-theme',
      JSON.stringify({ state: { theme }, version: 0 }),
    )
  }, savedTheme)
  await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' })
  await page.waitForTimeout(1500)
  const state = await page.evaluate(() => {
    const html = document.documentElement
    const sidebar = document.querySelector('aside')
    const img = document.querySelector('main picture img')
    return {
      inlineColorScheme: html.style.colorScheme || '(none)',
      computedColorScheme: getComputedStyle(html).colorScheme,
      sidebarBg: sidebar ? getComputedStyle(sidebar).backgroundColor : '(no aside)',
      imgDarkClass: img ? img.className.includes('Dark') : '(no img)',
      toggleLabel: document.querySelector('[aria-label^="Theme:"]')?.getAttribute('aria-label'),
    }
  })
  console.log(`${label} (OS=${osScheme}, saved=${savedTheme}):`, JSON.stringify(state))
  await context.close()
}

await probe('A', 'light', 'dark')
await probe('B', 'dark', 'light')
await probe('C', 'light', 'system')
await probe('D', 'dark', 'system')
await browser.close()
process.exit(0)
