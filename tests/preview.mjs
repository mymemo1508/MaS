import { chromium } from 'playwright-core'
import { mkdirSync } from 'node:fs'
import { once } from 'node:events'
process.env.MAS_DATA_DIR = 'test-output/preview-' + Date.now()
const { makeServer } = await import('../server.mjs')
mkdirSync('test-output', { recursive: true })
const server = makeServer().listen(0, '127.0.0.1')
await once(server, 'listening')
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.on('pageerror', console.error)
  page.on('console', (msg) => {
    if (msg.type() === 'error') console.error(msg.text())
  })
  await page.goto('http://127.0.0.1:' + server.address().port)
  await page.waitForSelector('.paper', { timeout: 5000 })
  for (const [width, height] of [
    [1440, 960],
    [1280, 800],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: 'test-output/' + width + '.png' })
  }
  await page.setViewportSize({ width: 1366, height: 840 })
  await page.getByText('연간 일정', { exact: true }).click()
  await page.screenshot({ path: 'test-output/year.png' })
} finally {
  await browser.close()
  server.close()
}
