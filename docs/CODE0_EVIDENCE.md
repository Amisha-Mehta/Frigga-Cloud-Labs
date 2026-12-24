# Code0 evidence worksheet

Use this worksheet while CloudPulse is open in VS Code with Code0. Save a screenshot of each Code0 response in `docs/screenshots/code0-1.png` through `code0-4.png` if the panel shows no personal or secret information. Replace the bracketed fields with what actually happened. Do not record a suggested change as completed unless you applied and checked it.

Code0 was found installed locally as `frigga.code0` version `2.3.9`. This confirms installation only. The activity notes below are blank until real Code0 responses have been reviewed.

## Activity 1 — Trace an incident through MERN

**Paste into Code0:**

> In this CloudPulse repository, trace the create-incident workflow from the React form to the Express route and Mongoose model. Explain the request shape, validation, persistence path, and the user-visible result. Cite exact files and functions. Do not edit files. Call out any mismatch you find between the client and server.

**Where to check / facts you can verify:** In VS Code Explorer open `client/src/App.jsx` and inspect `saveIncident` and `IncidentModal` (around lines 56 and 119). Then open `server/src/app.js` and inspect `POST /api/incidents` (around line 27), and `server/src/models/Incident.js` for field rules. The form sends `title`, `service`, `severity`, `owner`, and `summary` as JSON to `/api/incidents`. The server keeps only its allowed fields and calls `IncidentModel.create`; Mongoose validates and saves the record. On success the API returns 201 and the UI adds the record to the list, closes the form, and shows “Incident created.” When the API is disconnected, the UI uses sample data and will not save changes.

**Record after reviewing the answer:**

- What Code0 helped explain: [fill in]
- What I checked independently (files/functions): I checked `IncidentModal` and `saveIncident` in `client/src/App.jsx` (lines 56 and 119–125), the POST route in `server/src/app.js` (lines 27–33), and the Mongoose fields/defaults in `server/src/models/Incident.js` (lines 3–15). I also checked `client/src/App.jsx` line 4, `server/src/index.js` lines 5–10, and confirmed there is no Vite config or client `.env` setting an API URL/proxy. The client defaults to same-origin requests, while Express listens on port 4000.
- Final outcome or issue found: Code0's create-flow trace matches the source. I independently found a client/API URL mismatch: with the documented default `npm run dev` setup, the client requests `/api` from Vite on port 5173, but no proxy forwards those requests to Express on port 4000. This can make the UI fall back to demo mode even when the API is running. The actual MongoDB-backed create flow remains unverified because MongoDB is not connected here. No source code was changed for this activity.
- Screenshot: `docs/screenshots/code0-1.png` [add only after capture]

## Activity 2 — Review validation and errors

**Paste into Code0:**

> Review CloudPulse API validation and error handling for creating and updating incidents. Check malformed JSON, missing required fields, invalid severity/status values, and a missing incident ID. Do not edit files. Cite the relevant code and identify any gap. Then suggest concrete API cases I should verify manually.

**Where to check / facts you can verify:** Open `server/src/app.js` at the JSON middleware and final error handler (around lines 10 and 61), and `server/src/models/Incident.js` for constraints. Open `server/src/app.test.js` and `server/src/validation.test.js` for automated coverage. The schema requires title, service, owner, and summary; severity and status are enums. Invalid Mongoose validation and cast errors map to 400, malformed JSON maps to 400, and a valid-format ID with no record maps to 404. PATCH enables Mongoose update validators. One gap to notice: unknown status/severity query-filter values are silently ignored. The route tests use a stub model, so they do not prove real MongoDB persistence or Mongoose update validation at the HTTP layer. The current `npm test` result is 7 passing tests; do not say the suite tested a case it does not cover.

**Record after reviewing the answer:**

- What Code0 helped identify: [fill in]
- What I checked independently: [fill in]
- Test/API result and final outcome: [fill in]
- Screenshot: `docs/screenshots/code0-2.png` [add only after capture]

## Activity 3 — Explain the MongoDB model and filtering

**Paste into Code0:**

> Explain the CloudPulse Incident Mongoose schema, its validation/defaults/indexes, and how GET /api/incidents applies q, status, and severity filters. Do not edit files. Cite the schema and route code. Distinguish behavior verified from code from behavior that requires a live MongoDB connection.

**Where to check / facts you can verify:** Open `server/src/models/Incident.js` and `GET /api/incidents` in `server/src/app.js` (around line 16). Status defaults to `Investigating`, severity defaults to `Medium`, Mongoose timestamps add `createdAt` and `updatedAt`, and an index covers status, severity, and descending `updatedAt`. The list route matches exact allowed status/severity values, searches title/service/owner with a case-insensitive regex capped at 80 characters, sorts newest-updated first, and returns up to 100. These behaviors are visible in code; actual database reads/writes need a successful MongoDB connection. Current local DB check fails because MongoDB is not listening at `127.0.0.1:27017`.

**Record after reviewing the answer:**

- What Code0 helped explain: [fill in]
- What I checked independently: [fill in]
- Final outcome (include whether live MongoDB was available): [fill in]
- Screenshot: `docs/screenshots/code0-3.png` [add only after capture]

## Activity 4 — Review a real interface issue

Use this reproducible issue: the date in the dashboard heading is hard-coded, so it becomes wrong on another day. In `client/src/App.jsx`, find the heading text `THURSDAY, DECEMBER 24, 2026` (around line 90). Paste this prompt:

> I reproduced this CloudPulse issue: the dashboard heading always displays “THURSDAY, DECEMBER 24, 2026” because that date is hard-coded in `client/src/App.jsx`. Inspect the relevant code and explain the cause. Propose the smallest fix to display the current date dynamically, and name a verification step. Do not edit anything yet. Cite the file and line or component involved.

After you review Code0's proposal, send a follow-up asking it to implement the date fix. Inspect the diff yourself. Then run `npm.cmd run build` in the VS Code terminal and refresh the app; check that the displayed date matches today's date. Record the actual result, even if you decide not to accept the fix.

**Record after reviewing the answer:**

- Reproducible issue: [fill in]
- What Code0 suggested or changed: [fill in]
- What I independently checked and command/result: [fill in]
- Final outcome: [fill in]
- Screenshot: `docs/screenshots/code0-4.png` [add only after capture]

## Screenshot steps

1. In VS Code, open the Code0 chat and run one prompt at a time. Wait for its answer.
2. Use Windows Snipping Tool (`Win+Shift+S`) to capture the Code0 answer and, when relevant, the code or terminal result beside it. Keep the screenshot focused on the activity; do not include passwords, API keys, database URIs, or unrelated personal information.
3. Save the four Code0 screenshots with these exact names: `docs/screenshots/code0-1.png`, `code0-2.png`, `code0-3.png`, and `code0-4.png`.
4. For app proof after MongoDB is connected, save the dashboard as `docs/screenshots/dashboard.png` and an opened incident detail drawer as `docs/screenshots/incident-details.png`. These are separate from the Code0 screenshots.

## Submission check

- [ ] Four entries describe real Code0 sessions and include independently checked outcomes.
- [ ] Screenshots exist and show the relevant Code0 activity without exposing credentials or private data.
- [ ] Any Code0-proposed code change was reviewed and tested before being described as complete.
- [ ] README links to the completed evidence and does not describe pending work as done.
