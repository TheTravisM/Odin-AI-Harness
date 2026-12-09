import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

// Step 30 end-to-end coverage. The app runs on the keyword-driven mock
// adapter, so every flow here is deterministic and offline; selectors
// follow the step suggestion — role and accessible name, never CSS classes
// or test ids. Each test gets a fresh browser context, so localStorage
// (threads, theme, stars) never leaks between them.

async function sendMessage(page: Page, text: string) {
  await page.getByRole('textbox', { name: 'Message' }).fill(text)
  await page.getByRole('button', { name: 'Send message' }).click()
}

// Seeds the persisted theme before any app script runs (zustand persist
// rehydrates synchronously from localStorage), so each axe scan starts from
// a known scheme instead of the OS default.
async function openWithTheme(page: Page, theme: 'light' | 'dark') {
  await page.addInitScript((seed) => {
    localStorage.setItem(
      'odin-ai-theme',
      JSON.stringify({ state: { theme: seed }, version: 0 }),
    )
  }, theme)
  await page.goto('/')
}

// The step's bar: no serious or critical axe violations. Moderate and minor
// findings (if any) are reported in the failure message for triage.
async function expectNoSeriousViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze()
  const blocking = results.violations.filter(
    (violation) => violation.impact === 'serious' || violation.impact === 'critical',
  )
  expect(
    blocking.map(
      (violation) =>
        `${violation.id} (${violation.impact}): ${violation.nodes
          .map((node) => node.html)
          .join(' | ')}`,
    ),
  ).toEqual([])
}

test('sends a message and streams a reply', async ({ page }) => {
  await page.goto('/')
  await sendMessage(page, 'hello')
  await expect(page.getByText('hello', { exact: true })).toBeVisible()
  await expect(page.getByText(/Hello!/)).toBeVisible()
})

test('stops a run mid-stream and marks the reply partial', async ({ page }) => {
  await page.goto('/')
  // `wait` stalls before its first word, so Stop is clickable while a run
  // is genuinely in flight.
  await sendMessage(page, 'wait')
  const stop = page.getByRole('button', { name: 'Stop generating' })
  await expect(stop).toBeVisible()
  await stop.click()
  await expect(page.getByText(/this reply is partial/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Send message' })).toBeVisible()
})

test('surfaces an error and retries the failed turn', async ({ page }) => {
  await page.goto('/')
  await sendMessage(page, 'error')
  const staleAlert = page.getByRole('alert')
  await expect(staleAlert).toContainText(
    /Mock error: the error scenario always fails\./,
  )
  // Hold the stale element itself: a locator re-resolves, and the fresh
  // alert of the failed retry is also role="alert", so it never reports
  // detached. Identity is what the unit test asserts, so use that here.
  const staleHandle = await staleAlert.elementHandle()
  await staleAlert.getByRole('button', { name: 'Retry' }).click()
  // The retried attempt fails again (the scenario always does); the stale
  // alert detaches while the retry is in flight.
  await expect
    .poll(async () => staleHandle?.evaluate((el) => el.isConnected))
    .toBe(false)
  await expect(page.getByRole('alert')).toContainText(
    /Mock error: the error scenario always fails\./,
  )
  // Both attempts stay walkable as sibling branches.
  await expect(page.getByText('2/2')).toBeVisible()
})

test('restores the conversation after a reload', async ({ page }) => {
  await page.goto('/')
  await sendMessage(page, 'hello')
  await expect(page.getByText(/Hello!/)).toBeVisible()
  // The active thread rides in the URL, so a reload can find it again.
  await expect(page).toHaveURL(/thread=/)
  // Adapter writes go through a mutation queue and land asynchronously
  // after the run settles; wait for the reply to reach storage before
  // reloading, or the restore races the flush.
  await page.waitForFunction(() =>
    Object.keys(localStorage).some(
      (key) =>
        key.startsWith('odin:messages:') &&
        (localStorage.getItem(key) ?? '').includes('Hello!'),
    ),
  )
  await page.reload()
  await expect(page.getByText('hello', { exact: true })).toBeVisible()
  await expect(page.getByText(/Hello!/)).toBeVisible()
})

test('deletes a conversation from the thread list', async ({ page }) => {
  await page.goto('/')
  await sendMessage(page, 'hello')
  await expect(page.getByText(/Hello!/)).toBeVisible()
  // The thread list lives under the History nav item.
  await page.getByRole('button', { name: 'History' }).click()
  // Start a second conversation so the list holds two rows.
  await page.getByRole('button', { name: 'New thread' }).click()
  await sendMessage(page, 'world')
  const helloDelete = page.getByRole('button', {
    name: 'Delete conversation: hello',
  })
  const worldDelete = page.getByRole('button', {
    name: 'Delete conversation: world',
  })
  await expect(helloDelete).toBeVisible()
  await expect(worldDelete).toBeVisible()
  await helloDelete.click()
  const dialog = page.getByRole('dialog', { name: 'Delete conversation?' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Delete' }).click()
  // The deleted row is gone; the other conversation and the open thread survive.
  await expect(helloDelete).toBeHidden()
  await expect(worldDelete).toBeVisible()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(/thread=/)
  await expect(
    page.getByRole('main').getByText('world', { exact: true }),
  ).toBeVisible()
})

test('holds a risky tool call until Approve, then proceeds', async ({ page }) => {
  await page.goto('/')
  await sendMessage(page, 'Approve the risky action.')
  const approve = page.getByRole('button', { name: 'Approve' })
  await expect(approve).toBeVisible()
  await approve.click()
  await expect(page.getByText(/archive has been erased/)).toBeVisible()
})

test('switches to the dark theme from the menu', async ({ page }) => {
  await page.goto('/')
  const trigger = page.getByRole('button', { name: 'Theme: system' })
  await expect(trigger).toBeVisible()
  await trigger.click()
  await page.getByRole('menuitemradio', { name: 'Dark' }).click()
  // applyTheme flips color-scheme inside a view transition, so poll.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.style.colorScheme))
    .toBe('dark')
  await expect(page.getByRole('button', { name: 'Theme: dark' })).toBeVisible()
})

test('axe: no serious or critical violations in light', async ({ page }) => {
  await openWithTheme(page, 'light')
  await sendMessage(page, 'hello')
  await expect(page.getByText(/Hello!/)).toBeVisible()
  await expectNoSeriousViolations(page)
})

test('axe: no serious or critical violations in dark', async ({ page }) => {
  await openWithTheme(page, 'dark')
  await sendMessage(page, 'hello')
  await expect(page.getByText(/Hello!/)).toBeVisible()
  await expectNoSeriousViolations(page)
})