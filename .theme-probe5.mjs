import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: 'dark', // OS dark; saved theme is light (the reported bug)
})
const page = await context.newPage()
await page.addInitScript(() => {
  localStorage.setItem(
    'odin-ai-theme',
    JSON.stringify({ state: { theme: 'light' }, version: 0 }),
  )
})
const navBg = () =>
  page.evaluate(() => {
    const navColumn = document.querySelector('aside')?.parentElement
    const img = document.querySelector('main picture img')
    return {
      inline: document.documentElement.style.colorScheme || '(none)',
      navBg: navColumn ? getComputedStyle(navColumn).backgroundColor : '(none)',
      imgDark: img ? img.className.includes('Dark') : '(no img)',
    }
  })

await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1200)
console.log('initial (OS dark, saved light):', JSON.stringify(await navBg()))
await page.getByRole('button', { name: /^Theme:/ }).click()
await page.getByRole('menuitemradio', { name: 'Dark' }).click()
await page.waitForTimeout(400)
console.log('after -> Dark:', JSON.stringify(await navBg()))
await page.getByRole('button', { name: /^Theme:/ }).click()
await page.getByRole('menuitemradio', { name: 'Light' }).click()
await page.waitForTimeout(400)
console.log('after -> Light:', JSON.stringify(await navBg()))
await browser.close()
process.exit(0)
