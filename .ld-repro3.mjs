import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'

const browser = await chromium.launch()
const context = await browser.newContext({ colorScheme: 'light' })
const page = await context.newPage()
page.on('console', (msg) => console.log(msg.text()))
await page.setContent(readFileSync('.ld-repro3.html', 'utf8'))
await page.waitForTimeout(1600)
await browser.close()
process.exit(0)
