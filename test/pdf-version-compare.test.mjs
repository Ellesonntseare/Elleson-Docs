import test from "node:test"
import assert from "node:assert/strict"
import { PDFDocument, StandardFonts } from "pdf-lib"
import { extract, extractComparisonPages } from "../pdf-edit.mjs"

test("one PDF pass preserves comparison text and the page cutoff", async () => {
  const doc = await PDFDocument.create()
  const regular = await doc.embedFont(StandardFonts.Helvetica)
  const bold = await doc.embedFont(StandardFonts.HelveticaBold)
  for (let n = 1; n <= 4; n++) {
    const page = doc.addPage()
    page.drawText("Section " + n, { x: 40, y: 700, font: bold, size: 16 })
    page.drawText("Body " + n + "  with spaces", { x: 40, y: 670, font: regular, size: 10 })
  }
  const bytes = await doc.save()
  const expected = [0, 1, 2].map(index =>
    "Page " + (index + 1) + "\n" + extract(bytes, index).map(span => span.text).join("\n")
  ).join("\n\n")
  assert.equal(extractComparisonPages(bytes, doc.getPageCount(), 3), expected)
  assert.match(extractComparisonPages(bytes, 999), /Page 4\nSection 4/)
})
