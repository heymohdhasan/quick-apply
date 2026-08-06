# Slice 5: Popup fill flow + content script filling logic

**Status: ✅ Completed** — confirmed working end-to-end by user, including on the LinkedIn Easy Apply modal. One gap found during testing: fields not covered by resume content (notice period, salary expectations, visa status, relocation) were correctly skipped rather than guessed, but that left them unfilled with no way to answer them. Fixed by adding a persistent "Additional Info" free-text field (`extension/lib/storage.js` `getAdditionalInfo`/`setAdditionalInfo`, a textarea in `options.html`/`options.js`), stored separately from the parsed resume profile so it survives re-uploads, merged into the profile object in `popup.js` before calling `/api/generate-answers`. Backend's `Profile.additional_info` field and the `answer_generator.py` prompt were updated to treat it as authoritative for these recurring questions.

## Goal
Full end-to-end round trip: click "Fill this form" in the popup → scan → backend generates answers → content script fills the DOM → popup reports filled/skipped counts.

## Files
- `extension/popup/popup.html` (finalize)
- `extension/popup/popup.js` (finalize)
- `extension/popup/popup.css`
- `extension/content.js` (extend with filling logic + `FILL_FIELDS` handler)
- `extension/adapters/index.js` (empty registry stub — no adapters yet, just the extension point)

## Steps
1. `content.js` additions:
   - `setNativeValue(el, value)`: use the native property setter from the element's prototype (bypasses React/Vue's overridden setter tracking) before dispatching events.
   - `fillTextLike(el, value)`: focus → `setNativeValue` → dispatch `input` + `change` (bubbles: true) → blur.
   - `fillSelect(el, value)`: `findBestOption(el.options, value)` (normalize: lowercase/trim → exact value/label match → substring containment → token-overlap fallback); set `.value`, dispatch `change`. Return false if no match.
   - `fillCheckbox(el, value)`: truthy check (`/^(yes|true|1|on)$/i`), `.click()` if state differs (not direct `.checked =`).
   - `fillRadioGroup(radios, value)`: `findBestOption` against radio labels/values, `.click()` the matched radio.
   - `fillContentEditable(el, value)`: focus → `execCommand('selectAll')` → `execCommand('insertText', false, value)` → dispatch `input`.
   - File-type fields: always skip, add to `skipped` list with reason `"file inputs can't be filled by script"`.
   - `FILL_FIELDS` handler: for each `{field_id: value}` in the message, look up the element(s) from the module-scope map built during `SCAN_FORM`, dispatch to the right fill function by type, collect `filled` count and `skipped: [{id, label, reason}]`; return the summary.
2. `popup.html`/`popup.js` (finalize the real flow):
   - States: idle → scanning → generating → filling → done/error (see plan's popup state list).
   - On click: `getProfile()` (block with "upload resume in Settings" link if missing) → inject `content.js` → `SCAN_FORM` → if empty, show "no fields found" and stop → `postJSON(generate-answers)` with `{fields, profile}` → `FILL_FIELDS` with the returned answers → render "Filled X/Y — N skipped" with the skipped labels listed.
   - Error handling: catch fetch failures ("backend unreachable"), catch backend error responses (surface `detail` message), catch `executeScript` failures (e.g. chrome:// pages → "can't run on this page").
3. `adapters/index.js`: export an empty `ADAPTERS = {}` map keyed by hostname pattern, and a `getAdapter(hostname)` lookup that returns `null` today. `content.js` calls `getAdapter(location.hostname)` before falling back to the generic scan — wire the call site now even though no adapters exist yet, so adding one later doesn't require touching the scan/fill entrypoints.

## Verify
1. With Slice 1–4 backend running and a profile already stored (Slice 2), open a simple test form (any HTML page with a few `<input>`/`<select>`/`<textarea>`).
2. Click "Fill this form" in the popup; confirm fields populate visibly and the popup reports an accurate filled/skipped count.
3. Check a `<select>` gets the right option chosen, a checkbox toggles correctly, and (if testing on a React-based form) the visible rendered value updates — not just the underlying DOM attribute.
4. Error-path spot checks: stop the backend and retry (expect "unreachable"); click fill on a page with no fields (expect "no fields found" before any backend call).
