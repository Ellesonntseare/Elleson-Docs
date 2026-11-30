const { test } = require('node:test')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { start } = require('../server.cjs')

test('scan review keeps pages, prevents a second export and supports a retry', { timeout: 90000 }, async () => {
  const host = await start()
  let browser, releaseExport
  try {
    browser = await chromium.launch(process.env.ELLESON_BROWSER_EXECUTABLE
      ? { executablePath: process.env.ELLESON_BROWSER_EXECUTABLE }
      : { channel: 'msedge' })
    const screen = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true })
    const errors = []
    screen.on('pageerror', error => errors.push(error.message))
    await screen.goto(host.address + '/#owner=' + host.owner)
    await screen.locator('#welcome').waitFor()
    const png = await screen.evaluate(() => {
      const canvas = Object.assign(document.createElement('canvas'), { width: 280, height: 360 })
      const ctx = canvas.getContext('2d')
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 280, 360)
      ctx.fillStyle = '#000'; ctx.fillText('Synthetic scan', 20, 50)
      return canvas.toDataURL().split(',')[1]
    })
    const file = name => ({ name, mimeType: 'image/png', buffer: Buffer.from(png, 'base64') })
    await screen.locator('#scan-file').setInputFiles([file('first.png'), file('second.png')])
    const dialog = screen.getByRole('dialog', { name: 'Scan pages' })
    await dialog.getByRole('button', { name: 'Page 2', exact: true }).waitFor()
    assert.equal(await dialog.getByRole('region', { name: '2. Review this page' }).locator('.scan-compare-frame').count(), 1)
    await dialog.getByRole('button', { name: 'Move earlier', exact: true }).click()
    await dialog.locator('#scan-pages button[aria-pressed=true]').filter({ hasText: /^Page 1$/ }).waitFor()
    await dialog.getByRole('button', { name: 'Keep draft & close', exact: true }).click()
    await dialog.waitFor({ state: 'hidden' })
    await screen.reload()
    await screen.locator('#resume-scan').waitFor({ state: 'attached' })
    await screen.waitForFunction(() => !document.querySelector('#resume-scan').hidden)
    await screen.locator('#resume-scan').evaluate(node => node.click())
    await dialog.getByRole('button', { name: 'Page 2', exact: true }).waitFor()
    assert.equal(await dialog.locator('#scan-pages button[aria-pressed=true]').innerText(), 'Page 1')
    let requests = 0
    const delay = new Promise(resolve => { releaseExport = resolve })
    await screen.route('**/api/open', async route => {
      requests++
      await delay
      await route.fulfill({ status: 500, contentType: 'application/json', body: '{"error":"Temporary export failure"}' })
    })
    const create = dialog.getByRole('button', { name: 'Create PDF', exact: true })
    await create.click()
    assert.equal(await create.isDisabled(), true)
    await screen.keyboard.press('Escape')
    assert.equal(await dialog.isVisible(), true)
    await create.evaluate(node => node.click())
    releaseExport()
    await dialog.getByText('Temporary export failure', { exact: true }).waitFor()
    assert.equal(requests, 1)
    assert.equal(await create.isEnabled(), true)
    await screen.unroute('**/api/open')
    await create.click()
    await dialog.waitFor({ state: 'hidden' })
    await screen.getByText('PDF ready', { exact: true }).waitFor()
    const state = await (await fetch(host.address + '/api/state', { headers: { Authorization: 'Bearer ' + host.owner } })).json()
    assert.equal(state.document.pages, 2)
    assert.deepEqual(errors, [])
  } finally {
    releaseExport?.()
    await browser?.close()
    host.server.closeAllConnections()
    await new Promise(resolve => host.server.close(resolve))
  }
})
