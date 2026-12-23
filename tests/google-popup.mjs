import { chromium } from 'playwright-core'
import { once } from 'node:events'
import { mkdtempSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const live = process.argv.includes('--live')
mkdirSync('test-output', { recursive: true })
process.env.MAS_DATA_DIR = mkdtempSync('test-output/popup-')
const { makeServer } = await import('../server.mjs')
const server = live ? null : makeServer().listen(0, '127.0.0.1')
if (server) await once(server, 'listening')
const url = live ? 'https://mymemo1508.github.io/MaS/' : 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: process.env.MAS_BROWSER || 'chrome' })
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage(
      mobile ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {},
    )
    page.setDefaultTimeout(20000)
    const errors = []
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 120))
    })
    await page.goto(url)
    const trigger = page.getByRole('button', { name: 'Google로 로그인' })
    await trigger.waitFor()
    await page.screenshot({
      path: 'test-output/' + (live ? 'live' : 'local') + (mobile ? '-small' : '') + '.png',
    })
    const promise = page.waitForEvent('popup')
    await trigger.click()
    const pop = await promise
    try {
      await pop.waitForURL((url) => url.hostname === 'accounts.google.com', {
        timeout: 20000,
        waitUntil: 'commit',
      })
      assert.equal(new URL(pop.url()).hostname, 'accounts.google.com')
      await pop
        .locator('input[type="email"], input[name="identifier"]')
        .first()
        .waitFor({ timeout: 15000 })
      console.log('OK ' + (mobile ? 'mobile' : 'desktop') + ' OAuth handoff to accounts.google.com')
    } catch {
      console.log(
        'Popup host:',
        pop.isClosed() ? 'closed' : new URL(pop.url()).hostname,
        'errors:',
        errors.map((x) => x.replace(/AIza[\w-]+/g, '[key]')),
      )
      throw Error('Could not verify Google handoff')
    }
    await page.context().close()
  }
} finally {
  await browser.close()
  server?.close()
}
