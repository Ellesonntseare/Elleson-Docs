# Elleson Docs 0.5.0 — Studio preview

Windows and Android share the navy and mint editor. The File menu includes open tabs and save commands. Tools has a searchable command list and workspace preferences. On a phone, tap Edit again to show the Word ribbon. Tap the file status for saving.

- PDF supports double-click editing, automatic wrapping within a clear area, OCR and review before removing blank pages. Blank detection deliberately skips pages with annotations or text.
- Word mail merge reads UTF-8 CSV headers and double-brace fields like {{Name}} and downloads a ZIP. Page and table styling creates a new DOCX. DOCX pagination depends on the document, its stored page breaks and available fonts.
- A second reference can be a rendered PDF or the text of a DOCX. Long screenshots are sliced into A4 PDF pages. Android voice input uses the installed recognizer. Android app lock uses OS authentication, with device credentials available on supported phones. It is an app-wide lock, not separate encryption for individual files.
- Windows supports version-checked PDF byte ranges. The viewer bounds the mobile cache, pre-renders an upcoming thumbnail and defers polling in the background. Recovery avoids duplicate checkpoints and retries transient edit failures. Library maintenance uses the configured version limit.

## LAN transport

For HTTPS, set both ELLESON_DOCS_TLS_CERT and ELLESON_DOCS_TLS_KEY to PEM paths before starting Windows. Use a certificate trusted by the phone with a matching IP subject alternative name. Electron uses a separate local loopback listener in this mode. Without the variables, LAN access continues to use HTTP on trusted networks. No certificate is bundled.

## Android installations

Use scripts/build-android.ps1 with -SideBySide to build za.co.elleson.docs.studio. This separate package has its own storage and signing identity. Transfer saved documents through exported files. Retain the original package and signing material for any existing private data.

## Validation

The Studio browser tests exercise range responses, blank review, PDF editing, filter tools, multi-run mail merge placeholders and CSV parsing. Older end-to-end tests for retired menus still need migration. Physical camera, biometric, dictation and cross-device scenarios need separate checks.


# Elleson Docs 0.4.23

- Files searches saved PDF and Word content, with tags and file filters.
- PDF form tools support field creation, required-field review, confirmed profile autofill and OCR-based field suggestions on scanned pages.
- Privacy Inspector prepares and rechecks clean copies. PDF optimization preserves searchable text and interactive elements, with optional resizing of supported JPEGs.
- Paired phones can append scans to the active PC PDF, add camera photos to Word, or place signatures in shared documents. First-time pairing requires PC approval.
- Word adds paragraph styles, a heading outline, linked contents lists, hyperlinks, footnotes, section page settings and adjacent-cell merging.
- Live collaboration supports named editors on a trusted LAN, independent navigation, activity history and explicit edit conflicts.
- Local verification covered Electron startup, standalone Android web assets and paired browser workflows. Physical Android camera and Wi-Fi operation still need device validation.

# Elleson Docs 0.4.21

- Windows startup shows a workspace loading window; launching again shows and restores the existing window. Startup errors no longer silently leave a destroyed-window instance running. Hidden-window reopening passed an Electron integration check.
- Add picture supports Word and PDF. Tap newly inserted pictures for position, dimensions, proportional resizing, drag Move/Resize, replacement and deletion. PDF pictures are independent annotations, so moving them preserves surrounding text. Word pictures use floating anchors. Undo is supported.
- Added compact pen controls, freehand lasso selection, signature naming/removal and reusable signature insertion in Word.
- Selected-page filters accept ranges such as 1, 3-5. Automatic scan edge detection and draggable crop corners remain available; scan warnings now cover lighting, low detail, bright areas and possible cut-off edges.
- Physical-device gestures, arbitrary pre-existing pictures, and all DOCX layout variants require further real-document validation.

# Elleson Docs 0.4.20

- Restore saved Word page breaks and visible page sections. Transfer geometry for all rendered paragraphs, including paragraphs without an editable source match, and avoid applying text indentation twice on the phone.
- Leaving Draw immediately restores text editing. Remote navigation pauses while a Word paragraph is focused. Prepare replacement Word layouts before swapping them into view, and clear temporary ink before saved drawing undo.
- Scanner filter processing uses a worker when supported. Smaller thumbnails and previews reduce work; Word filter previews use the converted PDF page proportions in the main document view instead of stretching over the editable Word page.
- Includes the bounded visible-area Word ink tiles and removal of persistent text/page outlines from 0.4.19.
- Physical-phone feel and legacy drawings saved against oversized continuous Word sections still require manual checking; original document bytes are not rewritten by preview pagination.

# Elleson Docs 0.4.19

- Physical phone inspection found a 9,083 px Word page allocating a 1,588 x 18,166 drawing canvas. Word ink now uses bounded visible-area tiles instead of a full-height canvas; stroke coordinates and saved vector data remain in document units.
- Long-page ink previews and saved drawing placements accept tall Word pages. The previous 5,000 px page limit prevented live previews on the inspected assessment.
- Removed persistent Word text outlines, PDF text target boxes and green page-tap outlines.
- Tiled ink tests verify bounded bitmap allocation and preserved coordinates; shared pinch and live Word drawing tests passed. Complex DOCX text overlap remains under investigation.

# Elleson Docs 0.4.18

- Phone drawing: serialize only the coalesced outgoing live preview, rather than every pointer event. Paint the pen tail and enqueue previews once per animation frame.
- Pause state refresh application during drawing and pinch navigation, including requests started before the gesture.
- Encode saved Word drawing PNGs asynchronously instead of using synchronous toDataURL.
- Focused coverage checks live phone-to-PC ink, exported signatures, shared Word/PDF pinch, undo, and coalesced preview serialization. These checks do not establish physical-phone latency or eliminate every source of lag.

# Elleson Docs 0.4.17

- Verification: all 81 regression checks passed. Signed APK assets match source. Native Windows retry passed PDF open/edit/save/reopen, external-change protection, cursor zoom, wheel scrolling and image-to-PDF checks; the first concurrent launch check timed out.

- Filters open as a collapsible bottom panel on the main document screen. Nine thumbnails show the current page. Compare overlays a draggable vertical Before/After divider directly on the page. Apply creates a filtered PDF copy; Cancel keeps the original.
- Camera preparation also includes filter thumbnails and the same comparison divider, with crop controls grouped separately.
- More uses the supplied cream-and-green reference with four labelled sections.
- Word drawings retain vector stroke metadata with a PNG fallback for other Word applications. New vector drawings support colour and thickness editing; partial erasing supports PDF ink and new Word ink. One eraser operation creates one undo entry.
- Source-byte caching avoids repeated downloads of unchanged documents. Writing mode and save-state indicators distinguish pending Word strokes from synced changes. Conflicting text versions are retained for review, with paragraph-structure checks before restoration.
- Physical phone drawing feel and complex Word layout fidelity remain unverified. Old Word drawings without stroke metadata remain raster images.

# Elleson Docs 0.4.16

- Bug review: Undo now removes the temporary live pen tip when cancelling an unfinished stroke. Eraser hit detection now includes single-dot strokes. Regression coverage exercises both actions.

- Connected Word layout transfers explicit font properties, including font size and font features. This fixes a reproduced case where an empty browser font shorthand caused large text to inherit smaller body text on the phone.
- Phone Word text uses contiguous runs instead of a positioned element per letter. Shared layout payloads are compacted to the same runs. Horizontal glyph squeezing was removed; original font sizes and natural glyph shapes are retained.
- Routine document polling is reduced from every 150 ms to every 500 ms and pauses during pinch navigation. Ink and navigation continue using their live stream.
- Regression checks verify a 32 px styled heading retains its height and width, text uses fewer elements, phone/PC glyph positions match, and Word editing, drawing, shared zoom and the tap toolbar continue working. This is not a claim that all Word compatibility or physical-phone lag is resolved.

# Elleson Docs 0.4.15

- Tap a picture or blank page area to select the page and reveal Add text, Draw, Sign and Tools near the document. Word pages offer Edit text. Pinching, scrolling and active handwriting do not trigger the toolbar.
- Choosing Sign writes directly on the selected page. Existing text fields, paragraph editing and saved drawing controls retain their own interactions.
- Physical Android installation and opening the existing document were verified for 0.4.14. Overlapping text was observed in the existing assessment DOCX on the phone; that document-layout issue remains under investigation and is not claimed fixed by this toolbar update.

# Elleson Docs 0.4.14

- Phone companion now offers Sign on page: write directly on a PDF or Word page, use two fingers to move and zoom, and resume writing without opening a separate signature pad.
- Authenticated live ink and view updates reach the other device without waiting for document polling. Preview requests coalesce under slow connections instead of replaying stale strokes. Polling remains the reconnect fallback.
- A live pen tip displays the newest sample immediately while completed curve segments remain on the canvas. Pen dots are retained. Phone and PC use document coordinates for placement and stroke width.
- Pending PDF strokes remain visible through save acknowledgement. Word previews remain visible until their saved image is rendered. Live strokes do not fade again when saved.
- Saved PDFs retain smooth curves and round ends rather than separate straight segments. Saved Word drawings use up to 4x raster resolution, capped at 4096 pixels per dimension.
- Verification: 22 focused regression checks passed, followed by 3 final live-ink/Word checks including a mid-stroke pause longer than preview expiry. Tests pause normal PC polling, observe ink before pen-up, check pinch cancellation and compare normalized ink bounds across phone and PC. Native Windows open/edit/save/reopen, file-conflict protection and picture-to-PDF checks passed. Physical phone Wi-Fi latency and drawing feel still require hands-on confirmation.

# Elleson Docs 0.4.13

- Connected Word text is positioned in one pass instead of exposing a partially rearranged paragraph every frame. Glyph measurements and corrections are batched to reduce repeated layout work.
- Verified shared glyph placement, Word editing and ink, standalone Word use, and PDF/Word pinch in five focused checks. Physical Android timing remains unverified.

# Elleson Docs 0.4.12

- Recovery Restore is disabled until the selected preview completes. Stale PDF previews are disposed, and preview navigation is serialized and bounded to existing pages.
- Drawing workspace colour, thickness and smoothing now share the active pen controls. Signature thickness supports custom pen sizes too.
- Starting a two-finger navigation gesture cancels the pending shape or selection gesture.
- Drawing and page tools distinguish confirmed changes from queued offline changes and rejected edits; rejected shapes never report success.
- Validation: 11 workspace, signing and shared-view checks passed. A focused recovery-delay, rapid-navigation and rejected-drawing check passed. Android build signature and alignment verified. Physical Android verification remains outstanding.

# Elleson Docs 0.4.11

- Multi-page scanner: capture or add photos from the gallery, review thumbnails, retake pages, drag to reorder and save one PDF. Scan drafts recover after closing the app.
- Automatic page detection separates a connected sheet from bright background objects. Perspective correction straightens the selected four corners. Review the crop before saving, particularly on low-contrast backgrounds.
- Pages workspace: preview thumbnails, drag or move pages, rotate, duplicate and remove pages. Apply the complete arrangement as one undoable change. App-added PDF ink stays editable after page changes. Duplicated form pages contain printed form entries; the original form page remains interactive.
- Combine documents: preview a PDF assembled from PDFs, supported pictures and Word files. Word layout conversion requires the Windows app, including from a connected phone. Form entries become printed content in the combined PDF; input files are preserved.
- Drawing tools: rectangular selection of multiple drawings, moving, resizing, duplication, deletion and recolouring in PDF and Word. PDF ink also supports changing stroke width. Saved Word ink is an image, so resize it to change its apparent thickness. Undo restores batch changes.
- Shapes: drag to draw straight lines, arrows, rectangles and ellipses in PDF and Word. Highlighter works in both formats. Drawing edits apply to marks made in Elleson Docs.
- Recovery history: preview PDF and DOCX checkpoints before restoring, create a checkpoint manually, and retain the current work before a restore. Changed documents get an additional checkpoint every minute while the primary editor is open. Crash recovery continues to save edits separately.
- Phone companion: a document-focused view with pen, signature and scanner shortcuts, undo and drawing settings. Connect over Wi-Fi to work on the PC's shared document.
- Verification: full regression 66/66 passed. After the final recovery and offline Word fixes, all 8 focused workspace checks passed. Native Windows open/edit/save/reopen, file-conflict protection, cursor zoom, scrolling and picture export passed. Phone-size Pages and Drawing tools were visually checked. Android signature, alignment and packaged assets were verified. Physical Android device testing remains outstanding.

# Elleson Docs 0.4.10

- Open PNG, JPEG, WebP, GIF and BMP from the standard file picker or the operating system. Pictures open as one-page working PDFs. File > Save as PDF writes a separate PDF and preserves the source picture.
- Windows uses the redesigned editor shell. Scroll with the mouse wheel and hold Ctrl to zoom around the cursor. Right-click a page, title, tab or saved file for document actions.
- Tap saved PDF or Word ink to edit it. An Android client can download signed updates from the PC over Wi-Fi.
- GIF import uses a single frame. The Android build still needs a physical-device check.

Verification: The full automated run passed 58 of 59 tests. The remaining Word selection test passed after waiting for the editor to finish rendering. Native Windows checks passed opening, editing, saving, reopening, external-change protection, mouse-wheel navigation and PNG-to-PDF export. Android 0.4.10 compiled and passed APK signature and alignment verification; physical-device behavior remains unverified.

## Elleson Docs 0.4.0

- Shared page-relative viewport: phone and PC follow scroll, page and zoom in both directions. Remote movement is suppressed from echoing back.
- Pinch navigation works in Word viewing/editing, PDF viewing/editing, continuous reading and the signature pad. Fixed zoom caps were removed. Rendering resolution remains bounded to protect canvas memory.
- Drawing settings expose pen colour and thickness for Word/PDF and signing, retain selections and share them with the connected view.
- Android document text scaling is fixed at 100 percent to preserve alignment with page-relative ink.
- Physical Android installation and network behavior remain to be checked on a device.

## Earlier build additions

- Word drawing previews stream to the other connected device before pen-up. Completed strokes automatically embed into the same shared DOCX, including strokes queued during an earlier upload. Save writes the external file.
- Two-finger zoom works over Word ink and the signature pad without leaving stray strokes. Signature Undo responds directly to touch taps. Ink uses smoothed paths, and new incoming writing briefly fades in without fading out existing content.
- Android permits the exact GitHub release API needed by the updater; network failures give a useful message. A published newer release is still required for update availability.
- Physical Android installation, discovery, camera and file-provider checks remain outstanding.

## Preview 3 additions

- Word pages preserve their natural dimensions and scale to the viewport, with fit-width and zoom controls. Document paragraph styling is isolated from generic app paragraph spacing.
- Word opens in editing mode. Selectable PDF text opens its editing control directly; form fields stay interactive.
- Edit > Draw / sign records touch strokes over Word pages. Save drawing embeds transparent PNG ink as an anchored drawing inside the DOCX. Draft strokes are retained on the device before upload. Save writes the external file.
- Same-Wi-Fi clients connect using the local connection route without codes or approval. Android selects the first discovered PC and remembers its address. The previous pairing routes remain for compatibility.
- More > Check for updates checks published GitHub releases. Android verifies the checksum, package identity, newer version and signing certificate before opening Android installation. Windows downloads and verifies an update ZIP for extraction; it does not silently replace running program files.
- Physical Android discovery, file-provider saving, update installation and camera behavior remain unverified.

### Earlier preview 2 notes

The app-wide review findings have been addressed in source and packaged for Windows x64 and Android. This remains a preview; physical Android camera, file-provider saving, Wi-Fi interruption, and printer behavior still require device checks.

- Input drafts are stored locally before the typing debounce, overlaid while offline, and reconciled after reload. Completed host edits are checkpointed before acknowledgement. File replacements flush a temporary file before publishing it. Save still explicitly writes the original file; recovery storage protects work between saves.
- Stale Word paragraph edits are rejected after structural changes, retained locally, and offered for manual placement. Paragraph splits move objects instead of duplicating them; unsupported tracked-change/field/content-control splits are rejected before changing the document.
- Word selection formatting follows the active paragraph and selection. Paragraph alignment/list/spacing applies when words are selected. Paragraph ownership excludes nested textboxes consistently on Windows and standalone Android.
- PDF radio buttons and choice lists, including multiple selections, are editable and exported with their values. Continuous reading retries after a temporary failure.
- Captured scans survive failed creation and reload. Resume captured scan reopens the retained draft; successful creation or explicit Cancel clears it.
- Android retains original and pending private recovery copies before writing an external file. Native file-provider and sudden power-loss behavior still need physical-device validation.
- Built Windows Word-to-PDF conversion produced a readable PDF with a table; its rendered page was visually inspected. This is not a guarantee of arbitrary Microsoft Word layout fidelity.

The dated notes below describe the earlier preview checkpoint. The final test evidence and current limitations are supplied with the fixed build.

---

## Earlier update - 13 November 2026

This is an in-progress update, not a claim that every requested improvement is complete.

## Implemented in source

- New Word or PDF documents, with optional starting text.
- PC Save As, Rename without replacing an existing destination, and native converter Save As with output-folder reveal. Android document-name changes explicitly require Save As to create a renamed external file.
- Share As opens the converter with the current edited document. Android converter outputs use the native sharing chooser. Windows falls back to saving and revealing the output.
- Converter: up to 20 input files/100 MB, ordering, PDF combination, image/text/DOCX-to-PDF, image/text/PDF-to-DOCX, text extraction, selected PDF pages, PDF pages to PNG/JPG, image-based PDF compression, OCR review, progress/cancellation, per-result saving and ZIP output with duplicate-name handling.
- A4/Letter/custom pages, margins, landscape, image fit/fill, JPEG quality and render resolution. Page settings apply to newly constructed pages, not copied PDF pages.
- Seven scanner presets plus the previous document cleanup mode, brightness/contrast/sharpness/whitening, processed preview, reset and apply-filter-to-all.
- Drawing Done button waits for pending operations; two-finger navigation cancels incomplete strokes and suppresses residual finger input until released.
- Continuous reading view of exported PDF pages, lazy nearby rendering, fit-width and zoom controls, local reading position, and return to editing. This is a snapshot: exit and reopen reading to see subsequent edits from another device.
- Desktop/phone shell spacing, compact mobile More menu, home actions, document tabs and bottom tool groups.
- Thumbnail-based page reordering alongside existing rotate/delete/extract/combine.
- AES-256 password-protected PDF copy, confirmation and validation; password is never stored in document metadata or URLs.
- Android LAN PC discovery via UDP 16944, remembered address startup, PC-approved first pairing without typing a code. Manual code/address fallback remains. Discovery depends on LAN/firewall configuration.

## Still open

- Physical Android installation, camera/provider behavior, real multi-touch, Wi-Fi discovery/interruption and native sharing. User has now asked to use wireless debugging; pairing details are pending.
- Full Microsoft Word-style ribbon and richer home/recent-file previews; current shell is an incremental redesign.
- Precise-layout Word-to-PDF/PDF-to-Word, legacy DOC conversion inside converter, RTF/HTML/Markdown formatting, TIFF/HEIC import, extracting embedded images, and searchable-PDF OCR layers. The UI exposes the supported subset rather than claiming all formats.
- Image compression rasterizes pages; interactive fields, searchable text and links become fixed pixels. The output can be larger, and the UI reports actual size before saving.
- Word/PDF text conversion does not preserve arbitrary layouts, images or tables. Unicode PDF generation needs embedded fonts and currently rejects unsupported text with guidance to export Word/text instead.
- Dragging scan crop corners, scan quality warnings, retake/scan ordering, full theme/focus controls, expanded search snippets and field navigation.
- Continuous reading should eventually support live updates, selectable text and gestures directly, rather than a read-only exported snapshot.
- Opening password-protected copies in Elleson Docs itself needs a password-opening workflow; compatible external PDF viewers can open them now.

## Checks so far

- Baseline 22 tests passed after initial integration.
- Added conversion/filter/encryption checks, PC-approval authentication check and browser checks for creation/rename/conversion/continuous reading/drawing Done and two-finger navigation.
- Android Java compile passed. Physical-device checks have not been performed.
- Latest full suite: 28 tests passed, 0 failed. Files navigation was updated for the new More menu.
- The packaged Windows executable passed launch, open/edit, native Save a Copy, reopen, original-file Save, and cancellation when another application changed the file.
- Android preview 0.4.0-preview.1 built with versionCode 4; APK v2/v3 signatures and package metadata verified. Device installation remains pending wireless pairing.
