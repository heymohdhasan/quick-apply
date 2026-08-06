# Slice 2: Extension scaffold + options page + storage

**Status: ✅ Completed** — extension loads unpacked, options page uploads resume to backend, profile stored in chrome.storage.local and summary card renders correctly; confirmed working by user.

## Goal
A loadable Chrome extension whose options page uploads a resume to the Slice-1 backend, stores the returned profile in `chrome.storage.local`, and shows a read-only summary card.

## Files
- `extension/manifest.json`
- `extension/background.js`
- `extension/lib/storage.js`
- `extension/lib/api.js`
- `extension/options/options.html`
- `extension/options/options.js`
- `extension/options/options.css`
- `extension/icons/icon16.png`, `icon48.png`, `icon128.png` (placeholder icons)

## Steps
1. `manifest.json` (MV3): `permissions: ["storage","activeTab","scripting"]`, `host_permissions: ["http://localhost:8000/*"]`, `background.service_worker: "background.js"`, `options_page: "options/options.html"`, `action.default_popup` left pointing at a placeholder popup for now (built out in Slice 5).
2. `background.js`: `chrome.runtime.onInstalled` → if `reason === "install"`, `chrome.runtime.openOptionsPage()`.
3. `lib/storage.js`: `getProfile()`, `setProfile(profile)`, `clearProfile()`, `getSettings()`, `setSettings(settings)` wrapping `chrome.storage.local`.
4. `lib/api.js`: `postFormData(url, formData)` / `postJSON(url, body)` thin fetch wrappers that throw a normalized error on non-2xx or network failure.
5. `options.html`: file input (`accept=".pdf,.docx"`), "Upload Resume" button, backend URL text input (default `http://localhost:8000`), status/error banner area, summary card container, "Clear profile" button.
6. `options.js`: on upload click — build `FormData`, POST to `${backendUrl}/api/parse-resume`, on success `setProfile(profile)` + render summary card (name/email/phone/experience list/education list/skills chips/links); on failure show inline error banner and leave any existing stored profile untouched. On load, if a profile already exists in storage, render the summary card immediately. "Clear profile" calls `clearProfile()` and re-renders empty state.

## Verify
1. `chrome://extensions` → Developer Mode → "Load unpacked" → select `extension/`.
2. Open the extension's options page, upload your real resume (with Slice-1 backend running).
3. Confirm the summary card matches the resume; reload the options page and confirm the profile persists (loaded from storage, no re-upload needed).
4. Stop the backend, try uploading again, confirm a clear "backend unreachable" error banner (not a silent failure).
