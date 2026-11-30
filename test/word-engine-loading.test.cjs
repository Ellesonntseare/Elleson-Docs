'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { PDFDocument } = require('pdf-lib');
const { Document, Paragraph, Packer } = require('docx');
const { start } = require('../server.cjs');
const { connectPhone } = require('./menu-helper.cjs');

const enginePaths = ['/vendor/jszip/jszip.min.js', '/vendor/docx/docx-preview.min.js'];
const documentBytes = text => Packer.toBuffer(new Document({ sections:[{ children:[new Paragraph(text)] }] }));
function trackEngines(page){
  const requests = [];
  page.on('request', request => {
    const path = new URL(request.url()).pathname;
    if(enginePaths.includes(path)) requests.push(path);
  });
  return requests;
}

test('Word engines are skipped for PDF and load once on desktop and paired phone', {timeout:90000}, async () => {
  const host = await start();
  let browser;
  try {
    browser = await chromium.launch({channel:'msedge'});
    const desktop = await browser.newContext({viewport:{width:1220,height:870}});
    const mobile = await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    for (const context of [desktop, mobile]){
      await context.route('**/*', route => new URL(route.request().url()).origin === host.address ? route.continue() : route.abort());
    }
    const pc = await desktop.newPage(), phone = await mobile.newPage();
    const pcEngines = trackEngines(pc), phoneEngines = trackEngines(phone);
    const errors = [];
    for (const page of [pc, phone]) page.on('pageerror', error => errors.push(error.message));

    const pdf = await PDFDocument.create();
    pdf.addPage([500,680]).drawText('Synthetic cold PDF', {x:40,y:615,size:18});
    await host.open('fixture.pdf', Buffer.from(await pdf.save()));
    await pc.goto(host.address + '/#owner=' + host.owner);
    await pc.locator('#selection-layer').getByText('Synthetic cold PDF', {exact:true}).waitFor();
    assert.deepEqual(pcEngines, []);

    await host.open('first.docx', await documentBytes('First synthetic Word text'));
    await pc.locator('#word-sheet .docx').getByText('First synthetic Word text', {exact:true}).waitFor();
    assert.deepEqual(pcEngines, enginePaths);

    await host.open('second.docx', await documentBytes('Second synthetic Word text'));
    await pc.locator('#word-sheet .docx').getByText('Second synthetic Word text', {exact:true}).waitFor();
    assert.deepEqual(pcEngines, enginePaths);

    await connectPhone(pc, phone, host.address);
    await phone.locator('#word-sheet[data-shared-layout="0"] .docx')
      .getByText('Second synthetic Word text', {exact:true}).waitFor();
    assert.deepEqual(phoneEngines, enginePaths);
    assert.deepEqual(errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => host.server.close(resolve));
  }
});
