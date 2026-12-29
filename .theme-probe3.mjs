import { chromium } from 'playwright'

const browser = await chromium.launch()

async function readState(page) {
  return page.evaluate(() => {
    const html = document.documentElement
    const navColumn = document.querySelector('aside')?.parentElement
    const img = document.querySelector('main picture img')
    return {
      inline: html.style.colorScheme || '(none)',
      computedScheme: getComputedStyle(html).colorScheme,
      navBg: navColumn ? getComputedStyle(navColumn).backgroundColor : '(none)',
      imgDark: img ? img.className.includes('Dark') : '(no img)',
      label: document.querySelector('[aria-label^="Theme:"]')?.getAttribute('aria-label'),
    }
  })
}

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
  console.log(`${label} (OS=${osScheme}, saved=${savedTheme}):`, JSON.stringify(await readState(page)))
  await context.close()
}

await probe('A', 'light', 'dark')
await probe('B', 'dark', 'light')
await probe('C', 'light', 'system')
await probe('D', 'dark', 'system')
await browser.close()
process.exit(0)
