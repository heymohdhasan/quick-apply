# Quick Apply

A browser extension that auto-fills job application forms from your resume. Upload your resume once, and Quick Apply parses it into a structured profile, scans any application form you're on, and fills it in — using an LLM to answer fields your resume doesn't directly cover.

The project has two parts:

- **`extension/`** — a Manifest V3 browser extension (the UI and form-filling logic)
- **`backend/`** — a FastAPI service that parses resumes and generates field answers via an LLM

## How it works

1. Install the extension. On first install, the Options page opens automatically.
2. In Options, upload your resume (PDF or DOCX). It's sent to the backend, parsed into a structured profile (name, contact info, experience, education, skills, etc.), and stored locally in the browser — the backend itself is stateless.
3. Optionally add answers to "Additional Info" — recurring questions your resume won't cover (notice period, salary expectations, visa status, relocation, etc.).
4. On a job application page, open the popup and click **Fill this form**. The extension scans the page for fillable fields, sends them to the backend along with your profile, and fills in the answers it's confident about. Low-confidence guesses show up in a review panel where you can accept, edit, or save them as new Additional Info entries.

## Backend

Built with FastAPI, using LangChain to talk to either OpenAI or Groq.

### Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Health check |
| `POST` | `/api/parse-resume` | Accepts a PDF/DOCX file upload, extracts text, and returns a structured profile |
| `POST` | `/api/generate-answers` | Accepts form fields + profile, returns confident `answers` and low-confidence `suggestions` |

### Setup

```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set OPENAI_API_KEY or GROQ_API_KEY
uvicorn main:app --reload --port 8000
```

### Environment variables

```env
OPENAI_API_KEY=
MODEL_PARSE=gpt-4o-mini
MODEL_ANSWERS=gpt-4o-mini

# Used only if OPENAI_API_KEY is blank
GROQ_API_KEY=
MODEL_PARSE_GROQ=llama-3.3-70b-versatile
MODEL_ANSWERS_GROQ=llama-3.3-70b-versatile
```

Set `OPENAI_API_KEY` to use OpenAI, or leave it blank and set `GROQ_API_KEY` to fall back to Groq. At least one must be set.

### Docker

```bash
cd backend
docker build -t quick-apply-backend .
docker run -p 8000:8000 --env-file .env quick-apply-backend
```

The container reads `$PORT` (defaults to `8000`), so it works as-is on Render or similar platforms.

## Extension

A Manifest V3 extension with no build step — load it directly as an unpacked extension.

### Load it locally

1. Download just the `extension/` folder — either clone this repo, or grab it directly as a zip via [this link](https://download-directory.github.io/?url=https%3A%2F%2Fgithub.com%2Fheymohdhasan%2Fquick-apply%2Ftree%2Fmain%2Fextension). Unzip it.
2. Go to `chrome://extensions`, enable **Developer mode**.
3. Click **Load unpacked** and select the `extension/` folder.
4. The Options page opens automatically — upload your resume there.

### Backend URL

The extension defaults to the deployed backend at `https://quick-apply-wask.onrender.com`. To point it at a local backend instead, open the extension's **Settings** (Options page) and change the Backend URL field to `http://localhost:8000`.

### Structure

- `background.js` — service worker; opens the Options page on install
- `content.js` — injected into the active tab to scan and fill form fields
- `adapters/` — registry for site-specific form-filling adapters (currently empty)
- `lib/api.js` — fetch wrapper for calling the backend
- `lib/storage.js` — wraps `chrome.storage.local` for the profile, additional info, and settings
- `options/` — settings page (backend URL, resume upload, profile summary, additional info)
- `popup/` — the action popup used to trigger a fill on the current page

## Notes

- The backend is stateless — no database. All user data (profile, additional info, settings) lives in the browser via `chrome.storage.local`.
- File inputs on target pages can't be filled programmatically and are always skipped.
