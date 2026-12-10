import { expect, test, type Page } from '@playwright/test'

// Step 32 (suggestion pass): browser-level coverage of the real-API path.
// This project's webServer runs with VITE_USE_MOCK=false, so the app picks
// apiAdapter; every /api/chat call is intercepted here and answered with a
// canned SSE stream, keeping the test offline and deterministic.

const SSE_BODY = [
  'data: {"choices":[{"delta":{"content":"Skald "}}]}\n\n',
  'data: {"choices":[{"delta":{"content":"answers."}}]}\n\n',
  'data: [DONE]\n\n',
].join('')

const SSE_HEADERS = { 'Content-Type': 'text/event-stream' }

async function sendFirstMessage(page: Page) {
  await page.goto('/')
  await page.getByRole('textbox', { name: 'Message' }).fill('hello skald')
  await page.getByRole('button', { name: 'Send message' }).click()
}

test('streams a reply from the /api/chat endpoint', async ({ page }) => {
  await page.route('**/api/chat', async (route) => {
    await route.fulfill({ status: 200, headers: SSE_HEADERS, body: SSE_BODY })
  })
  await sendFirstMessage(page)
  // The status line names the active adapter (step 32 suggestion pass).
  await expect(page.getByText('Live API')).toBeVisible()
  await expect(page.getByText('hello skald', { exact: true })).toBeVisible()
  await expect(page.getByText(/Skald answers\./)).toBeVisible()
})

test('forwards the conversation as plain text messages', async ({ page }) => {
  let posted: unknown
  await page.route('**/api/chat', async (route) => {
    posted = route.request().postDataJSON()
    await route.fulfill({ status: 200, headers: SSE_HEADERS, body: SSE_BODY })
  })
  await sendFirstMessage(page)
  await expect(page.getByText(/Skald answers\./)).toBeVisible()
  expect(posted).toEqual({ messages: [{ role: 'user', content: 'hello skald' }] })
})