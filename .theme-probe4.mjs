import { chromium } from 'playwright'

const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  colorScheme: 'light',
})
const page = await context.newPage()
await page.addInitScript(() => {
  localStorage.setItem(
    'odin-ai-theme',
    JSON.stringify({ state: { theme: 'dark' }, version: 0 }),
  )
})
await page.goto('http://localhost:4173/', { waitUntil: 'domcontentloaded' })
await page.waitForTimeout(1500)

const dump = await page.evaluate(() => {
  const aside = document.querySelector('aside')
  const chain = []
  let el = aside
  while (el && el !== document.documentElement) {
    chain.push({
      tag: el.tagName,
      cls: (el.className.baseVal ?? el.className ?? '').toString().slice(0, 60),
      bg: getComputedStyle(el).backgroundColor,
    })
    el = el.parentElement
  }
  return {
    inline: document.documentElement.style.colorScheme || '(none)',
    computedScheme: getComputedStyle(document.documentElement).colorScheme,
    chain,
  }
})
console.log('initial:', JSON.stringify(dump, null, 1))

const afterManual = await page.evaluate(() => {
  document.documentElement.style.colorScheme = 'dark'
  const navColumn = document.querySelector('aside')?.parentElement
  return {
    inline: document.documentElement.style.colorScheme,
    computedScheme: getComputedStyle(document.documentElement).colorScheme,
    navBg: navColumn ? getComputedStyle(navColumn).backgroundColor : '(none)',
  }
})
console.log('after manual inline dark:', JSON.stringify(afterManual))
await browser.close()
process.exit(0)
