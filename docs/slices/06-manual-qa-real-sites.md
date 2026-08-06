# Slice 6: Manual QA on real ATS sites

**Status: ✅ Completed (scoped down)** — user validated the full flow on LinkedIn's Easy Apply modal (including its Shadow DOM fields) during Slice 3/5 testing and considers that sufficient for now. Greenhouse/Lever/Workday passes were not run; revisit this doc if a real application on one of those platforms surfaces field-detection or fill issues.

## Goal
Validate the full system against real-world job application forms and decide whether any generic-heuristic tweaks (not full site-specific adapters) are worth making.

## No new files expected
Only edits to `extension/content.js` heuristics (label resolution, option matching) if QA surfaces problems — still generic, no adapter code added unless a site truly can't be handled generically.

## Steps / Checks
1. **Greenhouse** (public `boards.greenhouse.io/.../jobs/...` posting): fill, verify name/email/phone/resume-link fields, a dropdown ("How did you hear about us"), and an open-ended textarea (e.g. cover letter) all populate correctly and visibly (Greenhouse's newer forms are React-controlled — this confirms the event-dispatch approach actually works, not just writes a DOM attribute nobody sees).
2. **Lever** (`jobs.lever.co/.../apply`): fill, pay particular attention to the EEO radio-group section — confirm group-based matching picks sensible options.
3. **Third site** (Workday, or a plain HTML company careers page): expect partial failure (Workday is known for shadow DOM / non-standard custom controls). Use this run to confirm the "skipped fields" list in the popup is clear and actionable, not silently dropping fields. Decide here whether a Workday-specific adapter (via `adapters/index.js`) is worth building as a future slice — do not build it now unless trivial.
4. **Regression pass**: if any heuristic in `content.js` was changed during steps 1–3, re-run the earlier sites to confirm the fix for one didn't break another.
5. **Error paths** (final confirmation): backend stopped → "unreachable" message; invalid `OPENAI_API_KEY` → clean 502 surfaced in popup; page with zero fields → "no fields found".

## Definition of done
All three sites tested, skipped-field reporting confirmed accurate, no silent failures, and any heuristic fixes verified not to regress the other two sites.
