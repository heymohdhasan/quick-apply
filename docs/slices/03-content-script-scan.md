# Slice 3: Content script scan-only (SCAN_FORM)

**Status: ✅ Completed** — scanning works on a plain page and on LinkedIn's Easy Apply modal. Had to extend the scanner beyond the original plan: LinkedIn renders the modal's form fields inside an open Shadow DOM, which plain `document.querySelectorAll` can't see. Added `deepQueryAll`/`collectRoots` helpers that recursively walk shadow roots, and switched label resolution (`label[for]`, `aria-labelledby`) and radio-group lookups to search within each element's own root (`el.getRootNode()`) rather than always `document`, so labels co-located in the same shadow root are still found correctly.

## Goal
Injectable content script that scans the active page's form fields and returns a structured field list. No backend call, no filling yet — verified via console log.

## Files
- `extension/content.js`
- `extension/popup/popup.html` (temporary minimal version: a "Scan Form" button that logs results)
- `extension/popup/popup.js` (temporary: inject + SCAN_FORM only)

## Steps
1. `content.js`:
   - Query `input, select, textarea, [contenteditable="true"]`; filter out `type=hidden|submit|button`, `disabled`, `readonly`, and elements with `offsetParent === null` or zero `getBoundingClientRect()` size.
   - Label resolution, in priority order: `<label for>` matching `id` → wrapping `<label>` ancestor (`closest('label')`) → `aria-label`/`aria-labelledby` → `placeholder` → nearest preceding text within a small ancestor radius (climb up to 3 levels, take first text-bearing sibling/child before the field) → humanized `name` attribute.
   - Build `FieldDescriptor[]` (`id`, `label`, `type`, `options` for select/radio-groups, `currentValue`, `required`, `name`, `placeholder`). Group radios by `name` into a single descriptor with `type: "radio"`.
   - Keep a module-scope `Map<id, element>` (or `Map<id, element[]>` for radio groups) for later use by Slice 5's `FILL_FIELDS` handler.
   - Register `chrome.runtime.onMessage` handler: `SCAN_FORM` → build and return `{ fields }`.
2. `popup.js` (temporary): on button click, `chrome.scripting.executeScript` to inject `content.js` into the active tab, then `chrome.tabs.sendMessage(tabId, {type:"SCAN_FORM"})`, `console.log(fields)` and render a simple count ("Found N fields") in the popup.

## Verify
1. Open a real job application form (e.g. a public Greenhouse or Lever posting).
2. Open DevTools console on that tab, click "Scan Form" in the popup.
3. Inspect the logged `fields` array — confirm every visible field on the page appears, with a sensible (not obviously wrong) label. Note any mislabeled fields for later heuristic tweaks (don't fix yet unless trivial — full QA happens in Slice 6).
