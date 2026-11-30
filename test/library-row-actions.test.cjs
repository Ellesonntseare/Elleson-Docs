const { test } = require('node:test')
const assert = require('node:assert/strict')
const { chromium } = require('playwright')
const { PDFDocument } = require('pdf-lib')
const { start } = require('../server.cjs')

test('a filtered library row can remove only its own saved document', { timeout: 90000 }, async () => {
  const host = await start()
  let browser
  try {
    browser = await chromium.launch(process.env.ELLESON_BROWSER_EXECUTABLE
      ? { executablePath: process.env.ELLESON_BROWSER_EXECUTABLE }
      : { channel: 'msedge' })
    const pdf = async text => {
      const document = await PDFDocument.create()
      document.addPage().drawText(text, { x: 30, y: 700 })
      return Buffer.from(await document.save())
    }
    const target = await host.open('Target-scan.pdf', await pdf('First revision'))
    await host.markSaved(target.id, 0, { filename: 'Target-scan.pdf', bytes: await pdf('Second revision') })
    await host.open('Keep-this.pdf', await pdf('Unrelated document'))
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    await page.goto(host.address + '/#owner=' + host.owner)
    await page.getByText('PDF ready', { exact: true }).waitFor()
    const list = async () => (await fetch(host.address + '/api/library', { headers: { Authorization: 'Bearer ' + host.owner } })).json()
    const records = await list()
    assert.equal(records[0].filename, 'Keep-this.pdf')
    await page.locator('#library').evaluate(node => node.click())
    await page.locator('#library-list').getByRole('button', { name: 'Keep-this.pdf', exact: true }).waitFor()
    const search = page.getByRole('search')
    await search.locator('input[type=search]').fill('Target-scan')
    await search.getByRole('button', { name: 'Search', exact: true }).click()
    await page.locator('#library-list').getByRole('button', { name: 'Keep-this.pdf', exact: true }).waitFor({ state: 'detached' })
    const row = page.locator('.library-row').filter({ hasText: 'Target-scan.pdf' })
    const remove = row.getByRole('button', { name: 'Remove from library', exact: true, includeHidden: true })
    assert.equal(await remove.isVisible(), false)
    await row.locator('summary[aria-label="Manage Target-scan.pdf"]').click()
    await remove.waitFor()
    await row.getByRole('button', { name: 'Compare versions', exact: true }).click()
    const compare = page.locator('#compare-dialog')
    await compare.getByRole('button', { name: 'Compare', exact: true }).click()
    await compare.getByText('First revision', { exact: true }).waitFor()
    await compare.getByText('Second revision', { exact: true }).waitFor()
    await compare.getByRole('button', { name: 'Close', exact: true }).click()

    assert.equal(await page.locator('.library-row').count(), 1)
    page.once('dialog', async dialog => { await dialog.accept() })
    const response = page.waitForResponse(r => r.request().method() === 'DELETE')
    await remove.click()
    const deletion = await response
    assert.equal(new URL(deletion.url()).pathname, '/api/library/' + records[1].id)
    assert.deepEqual((await list()).map(r => r.filename), ['Keep-this.pdf'])
    await page.getByText('No matching saved files.', { exact: true }).waitFor()
  } finally {
    await browser?.close()
    host.server.closeAllConnections()
    await new Promise(resolve => host.server.close(resolve))
  }
})
