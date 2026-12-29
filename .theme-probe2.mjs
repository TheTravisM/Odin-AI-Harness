import { chromium } from 'playwright'

const browser = await chromium.launch()

async function readState(page) {
  return page.evaluate(() => {
    const html = document.documentElement
    const img = document.querySelector('main picture img')
    return {
      inline: html.style.colorScheme || '(none)',
      sidebarToken: getComputedStyle(html).getPropertyValue('--color-sidebar').trim(),
      imgDark: img ? img.className.includes('Dark') : '(no img)',
      label: document.querySelector('[aria-label^="Theme:"]')?.getAttribute('aria-label'),
    }
  })
}

async function probe(label, osScheme, savedTheme, target) {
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
  await page.waitForTimeout(1200)
  console.log(`${label} before toggle:`, JSON.stringify(await readState(page)))
  await page.getByRole('button', { name: /^Theme:/ }).click()
  await page.getByRole('menuitemradio', { name: target }).click()
  await page.waitForTimeout(600)
  console.log(`${label} after -> ${target}:`, JSON.stringify(await readState(page)))
  await context.close()
}

await probe('A', 'light', 'dark', 'Light')
await probe('B', 'dark', 'light', 'Dark')
await probe('C', 'light', 'dark', 'System')
await browser.close()
process.exit(0)
