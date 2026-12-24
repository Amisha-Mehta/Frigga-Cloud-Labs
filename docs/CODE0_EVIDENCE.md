# Code0 evidence worksheet

Use this worksheet while CloudPulse is open in VS Code with Code0. Save a screenshot of each Code0 response in `docs/screenshots/code0-1.png` through `code0-4.png` if the panel shows no personal or secret information. Replace the bracketed fields with what actually happened. Do not record a suggested change as completed unless you applied and checked it.

Code0 was found installed locally as `frigga.code0` version `2.3.9`. This confirms installation only. The activity notes below are blank until real Code0 responses have been reviewed.

## Activity 1 — Trace an incident through MERN

**Paste into Code0:**

> In this CloudPulse repository, trace the create-incident workflow from the React form to the Express route and Mongoose model. Explain the request shape, validation, persistence path, and the user-visible result. Cite exact files and functions. Do not edit files. Call out any mismatch you find between the client and server.

**Where to check / facts you can verify:** In VS Code Explorer open `client/src/App.jsx` and inspect `saveIncident` and `IncidentModal` (around lines 56 and 119). Then open `server/src/app.js` and inspect `POST /api/incidents` (around line 27), and `server/src/models/Incident.js` for field rules. The form sends `title`, `service`, `severity`, `owner`, and `summary` as JSON to `/api/incidents`. The server keeps only its allowed fields and calls `IncidentModel.create`; Mongoose validates and saves the record. On success the API returns 201 and the UI adds the record to the list, closes the form, and shows “Incident created.” When the API is disconnected, the UI uses sample data and will not save changes.

**Record after reviewing the answer:**

- What Code0 helped explain: Create-incident flow: React form → Express route → Mongoose model
1. React form (client/src/App.jsx)
IncidentModal (client/src/App.jsx:119) holds form state { title, service, severity, owner, summary } (client/src/App.jsx:120). Defaults: title: '', service: '', severity: 'Medium', owner: 'Amisha Mehta', summary: ''.
Inputs carry browser constraints: title has minLength=4 maxLength=100, service is required maxLength=80, severity is a <select> with Critical/High/Medium/Low, owner is required maxLength=60, summary is a textarea with required minLength=10 maxLength=1000 (client/src/App.jsx:125).
submit (client/src/App.jsx:124) additionally enforces, in JS: title.trim().length >= 4, summary.trim().length >= 10, non-empty service and owner. On failure it sets invalid and returns without calling onSave; the only inline message is "Summary must be at least 10 characters." for a short summary (client/src/App.jsx:125).
The modal is rendered by the app when modal is true (client/src/App.jsx:109), opened by the "Create incident" button (client/src/App.jsx:90).
2. Client request construction (client/src/App.jsx:12-17, client/src/App.jsx:56-65)
request(path, options) prefixes the API base: const API = import.meta.env.VITE_API_URL || '' (client/src/App.jsx:4), then fetch(${API}/api${path}) with Content-Type: application/json. It unwraps { data: ... } on success and throws new Error(body.error || 'Request failed') when !response.ok.
saveIncident(form) (client/src/App.jsx:56) only posts when the API is connected; it calls request('/incidents', { method: 'POST', body: JSON.stringify(form) }) and on success prepends the returned document to the list, closes the modal and shows toast "Incident created". On error it shows the error message in a toast; on failure to connect it shows "Connect MongoDB to save new incidents".
So the JSON request body is: { title, service, severity, owner, summary } (status is not sent; updates is not sent).

3. Express route (server/src/app.js)
createApp (server/src/app.js:9) sets up CORS (line 11, origin process.env.CLIENT_ORIGIN || 'http://localhost:5173') and express.json({ limit: '20kb' }) (line 12). index.js connects Mongoose and starts the server on PORT || 4000 (server/src/index.js:5-9).
app.post('/api/incidents', ...) (server/src/app.js:27-33):
Line 7 defines the field whitelist: ['title', 'service', 'severity', 'status', 'owner', 'summary'].
Line 29 builds payload by keeping only keys present in req.body (key !== undefined check) — unknown fields are silently dropped.
Line 30: const incident = await IncidentModel.create(payload); then line 31: res.status(201).json({ data: incident }).
Error middleware (server/src/app.js:63-68) maps Mongoose ValidationError/CastError to 400 { error: message }, malformed JSON to 400, and anything else to 500.
4. Mongoose model (server/src/models/Incident.js)
Schema (incidentFields, lines 3-11) defines the real validation:

title: required, trim, minlength 4, maxlength 100
service: required, trim, maxlength 80
severity: enum ['Critical','High','Medium','Low'], default 'Medium'
status: enum ['Investigating','Identified','Monitoring','Resolved'], default 'Investigating'
owner: required, trim, maxlength 60
summary: required, trim, minlength 10, maxlength 1000
updates: subdocument array, each item requires message (maxlength 500), at defaults to now.
Schema is registered via mongoose.Schema(..., { timestamps: true, versionKey: false }) (line 13), an index on { status: 1, severity: 1, updatedAt: -1 } (line 14), and mongoose.model('Incident', incidentSchema) (line 15).

Because create() runs document validation, a direct API call with a missing/empty title, service, owner, or summary, a title shorter than 4, a summary shorter than 10, an unsupported severity/status, or a value over the max length lengths fails with a 400 ValidationError.

5. User-visible result
Success: modal closes, toast "Incident created", and the new incident is prepended to the list (client/src/App.jsx:60-61). It appears with status Investigating (schema default, since the client doesn't send status).
Server-side validation failure (possible only via direct API calls, since the form pre-validates): 400 { error: ... } → the client toast shows that message and the modal stays open.
API/DB unavailable: list falls back to demoIncidents (client/src/App.jsx:41), connected is false, and creating shows "Connect MongoDB to save new incidents" — nothing is saved.
Client/server mismatches found
Base URL mismatch: the client defaults to same-origin (API = '', client/src/App.jsx:4), so requests go to the Vite origin (port 5173), but the Express API listens on port 4000 (server/src/index.js:5). There is no vite.config proxy and no client/.env with VITE_API_URL, so without setting VITE_API_URL=http://localhost:4000 (CORS allows origin http://localhost:5173 by default, server/src/app.js:11), the create request would hit the Vite dev server and fail.
Validation split: the form checks only a subset (title ≥ 4, summary ≥ 10, non-empty service/owner); the route does no such checks itself — it whitelists fields and delegates all required/length/enum enforcement to Mongoose. The server is therefore stricter for direct API calls (e.g., severity: "Urgent" or title: "abc" → 400).
status asymmetry: the route's whitelist includes status, so a direct API caller can set status on create, but the React form never sends it, so created incidents always get the schema default Investigating.
req.body may be undefined: if a POST to /api/incidents arrives without a JSON content-type, the handler at server/src/app.js:29 throws a TypeError (500) instead of a clean 400. The normal UI flow always sends Content-Type: application/json, so this is not hit via the form.
Silent field dropping: unknown/extra fields in the POST body are ignored by the whitelist filter (server/src/app.js:29), so a client sending updates or _id would have them dropped.
Client inline error coverage is incomplete: only the summary's minlength is surfaced in the modal; the title/service/owner failures rely on the browser required/minLength/maxLength attributes rather than custom messages.
Supporting tests confirm the intended contract: server/src/app.test.js:50 posts a payload without status and expects a created row (mock model defaults status to Investigating), and server/src/validation.test.js:6-28 asserts the schema required/minlength/enum constraints and the status default.
- What I checked independently (files/functions): I checked `IncidentModal` and `saveIncident` in `client/src/App.jsx` (lines 56 and 119–125), the POST route in `server/src/app.js` (lines 27–33), and the Mongoose fields/defaults in `server/src/models/Incident.js` (lines 3–15). I also checked `client/src/App.jsx` line 4, `server/src/index.js` lines 5–10, and confirmed there is no Vite config or client `.env` setting an API URL/proxy. The client defaults to same-origin requests, while Express listens on port 4000.
- Final outcome or issue found: Code0's create-flow trace matches the source. I independently found a client/API URL mismatch: with the documented default `npm run dev` setup, the client requests `/api` from Vite on port 5173, but no proxy forwards those requests to Express on port 4000. This can make the UI fall back to demo mode even when the API is running. The actual MongoDB-backed create flow remains unverified because MongoDB is not connected here. No source code was changed for this activity.
- Screenshot: `docs/screenshots/code0-1.png`

## Activity 2 — Review validation and errors

**Paste into Code0:**

> Review CloudPulse API validation and error handling for creating and updating incidents. Check malformed JSON, missing required fields, invalid severity/status values, and a missing incident ID. Do not edit files. Cite the relevant code and identify any gap. Then suggest concrete API cases I should verify manually.

**Where to check / facts you can verify:** Open `server/src/app.js` at the JSON middleware and final error handler (around lines 10 and 61), and `server/src/models/Incident.js` for constraints. Open `server/src/app.test.js` and `server/src/validation.test.js` for automated coverage. The schema requires title, service, owner, and summary; severity and status are enums. Invalid Mongoose validation and cast errors map to 400, malformed JSON maps to 400, and a valid-format ID with no record maps to 404. PATCH enables Mongoose update validators. One gap to notice: unknown status/severity query-filter values are silently ignored. The route tests use a stub model, so they do not prove real MongoDB persistence or Mongoose update validation at the HTTP layer. The current `npm test` result is 7 passing tests; do not say the suite tested a case it does not cover.

**Record after reviewing the answer:**

- What Code0 helped identify: I'll review the error handling paths in the Express app and model validation.


Read
app.js
Thought for 27s

Listed files in
server

Ran
ls -a server
exit 1

Listed files in
src
Thought for 55s
Let me verify the body-parser behavior for malformed JSON (whether the SyntaxError has a body property) and confirm req.body behavior without a JSON content-type.


Searched for files 3 times

Ran
ls server/node_modules 2>/dev/null | head -20
exit 255

Ran
dir server\node_modules 2>nul
Thought for 1s

Read
json.js
Thought for 18s

Ran
dir server\node_modules\body-parser\lib\types\j…
exit 1

Read
json.js

Ran
dir server\node_modules\body-parser\lib\read.js…
exit 1

Read
read.js
Thought for 38s
Now let me verify two library-level behaviors that determine what actually reaches the error handler: how http-errors handles status codes from raw-body (oversized bodies), and how Mongoose casts non-string values.


Read
index.js

Read
string.js
Thought for 33s
Now let me check Mongoose's update-validator behavior (what runValidators: true actually enforces on PATCH), and the raw-body 413 path.


Read
updateValidators.js

Ran
dir server\node_modules\raw-body\index.js -skip…
exit 1
Thought for 1m 40s
Let me verify raw-body's limit-exceeded behavior and the error the app's middleware would receive.


Ran
dir server\node_modules\raw-body\index.js -skip…
exit 1

Read
index.js
Thought for 18s

Ran
dir server\node_modules\http-errors\index.js -s…
exit 1

Read
index.js
I have enough from the source to give a definitive answer. Let me do a quick sanity check on how the Express error middleware distinguishes the parse SyntaxError.


Ran
dir server\node_modules\express\lib\router\inde…
exit 1
I have everything needed. Here is the review.

API validation & error handling review (create + update)
Wiring
server/src/app.js:12 — express.json({ limit: '20kb' }) parses JSON bodies. Missing Content-Type: application/json means the body is never parsed, so req.body stays {} (Express's body parser only sets req.body = {} when the JSON middleware runs; with no JSON content-type it is not parsed at all). The routes then treat the request as an empty object.
server/src/app.js:63-68 — the Express error middleware maps errors to responses.
1. Malformed JSON
body-parser wraps JSON parse failures in an http-errors 400 (server/node_modules/body-parser/lib/read.js:147-153 → createError(400, err, { body, type: 'entity.parse.failed' })). The error is an HttpError with statusCode: 400, name: 'BadRequestError', and expose: true; it is not a native SyntaxError.
The app's check at app.js:65 (error instanceof SyntaxError && 'body' in error) therefore does not match — it would fall through to the console.error + 500 branch (app.js:66-67). So malformed JSON is actually handled as 500, not 400. The 'body' in error heuristic only matches body-parser's parse-error path (entity.parse.failed), not this one.
Note: a body-parser strict-mode violation (body starts with a non-{/[ char) does create a SyntaxError with body set — see server/node_modules/body-parser/lib/types/json.js:88-91,160-177. That path would match the 400 branch.
2. Missing required fields (POST create)
Route filters to the known fields (app.js:29) and calls IncidentModel.create(payload).
Model (server/src/models/Incident.js:3-11) marks title, service, owner, summary as required: [true, ...]. Mongoose create/save validation throws ValidationError.
The error handler (app.js:64) matches error.name === 'ValidationError' → 400 with the message, e.g. "Title is required", "Summary is required".
Gap: nothing catches this earlier at the route; a missing required field is only rejected when Mongoose validates, so the payload may be {} or contain only present fields.
3. Invalid severity / status values
severity enum ['Critical','High','Medium','Low'] (Incident.js:6) and status enum ['Investigating','Identified','Monitoring','Resolved'] (Incident.js:7).
A wrong value (e.g. severity: 'Urgent') fails Mongoose's enum validator → ValidationError → 400 via app.js:64.
Also, route-level constants allowedSeverities/allowedStatuses (app.js:5-6) are used only for the GET filter, not for validation of the payload.
4. Missing incident ID (GET/PATCH/POST :id/updates)
getById/findByIdAndUpdate return null for an unknown id → route returns 404 { error: 'Incident not found' } (app.js:38-39, 47-48, 57-58).
However, an id that is not a valid ObjectId (e.g. GET /api/incidents/abc) makes findById('abc') throw a CastError → caught by next(error) → error middleware app.js:64 → 400. So invalid-format id gives 400, unknown-but-valid id gives 404. Asymmetric but consistent.
5. Update path (PATCH /api/incidents/:id, findByIdAndUpdate with runValidators: true)
runValidators: true applies schema validators to the update paths (app.js:46), so an invalid severity: 'Urgent' or a too-short title/summary on PATCH also yields a ValidationError → 400.
Caveat: required validators are not re-applied on update for fields that were previously set (they are only required on create/create-like paths); so clearing a field is not blocked.
Also note: findByIdAndUpdate with { new: true } — a nonexistent id returns null → 404, same as above.
6. Other gaps
Non-JSON content type: req.body is {} (no parse), so POST with no JSON body → payload = {} → Mongoose ValidationError → 400 (missing required fields). That's a 400, fine.
Body too large: limit is 20kb; raw-body returns a 413 HttpError (statusCode 413) which is not matched by the 400/500 branches of the error middleware — falls to the final branch → 500. Same class of bug as malformed JSON.
Empty JSON object {} → all required fields missing → 400 ValidationError (good).
Non-string field values (e.g. title: 123): Mongoose casts via toString() unless it's an array (mongoose castString), so title: 123 may actually pass; title: [] throws CastError → 400.
PATCH with no fields (empty body): updates = {}, findByIdAndUpdate(id, {}, ...) returns the doc unchanged → 200. No error.
Concrete manual test cases
Create (POST /api/incidents):

Valid payload {title:"Elevated latency", service:"Public API", severity:"High", owner:"Amisha Mehta", summary:"Latency elevated in us-east-1."} → 201 {data: incident}.
Malformed JSON body {bad json with Content-Type: application/json → expect 400 (code claims 400; see gap) with {error: "Request body must be valid JSON"} — verify what actually happens.
JSON primitive body ("hello") with JSON content type → strict-mode SyntaxError → should be 400 "Request body must be valid JSON".
Empty object {} → 400 ValidationError (missing title/service/owner/summary).
Missing one required field, e.g. no summary → 400.
title: "abc" (minlength 4) → 400.
summary: "short" (minlength 10) → 400.
severity: "Urgent" → 400 (enum).
status: "Bogus" → 400 (enum).
title: 123 → likely 201 (cast to string "123") — decide expected behavior.
Body > 20kb with JSON content type → expect 413 (code may return 500).
No Content-Type with JSON body → req.body = {} → 400 (missing required fields).
Extra unknown field, e.g. foo: 1 → ignored, still 201 if required fields valid.
Update (PATCH /api/incidents/:id):

Valid {status: "Resolved"} on existing id → 200 with updated doc.
{status: "Bogus"} → 400 (enum via runValidators).
{title: "abc"} on existing id → 400 (minlength).
{title: ""} (empty string) → since required isn't re-applied on update, may succeed — verify.
PATCH to unknown valid ObjectId → 404 {error: "Incident not found"}.
PATCH to invalid-format id (e.g. "abc") → 400 (CastError).
PATCH to /api/incidents/507f1f77bcf86cd799439011 with {} → 200, doc unchanged.
PATCH with {severity: ["High"]} (wrong type) → likely CastError 400.
Timeline endpoint (POST /api/incidents/:id/updates) for completeness:

message too short (<3) → 400 "Update must be between 3 and 500 characters".
message too long (>500) → 400.
unknown id → 404. Invalid id → 400.
Summary of the single most important gap: the app's custom JSON-syntax error branch (app.js:65) is essentially dead for body-parser's actual parse errors (they are http-errors BadRequestError with statusCode 400), so malformed JSON currently falls into the 500 handler. Also, oversized bodies (413) likewise fall into the 500 handler.


- What I checked independently: I checked the JSON parser and central error handler in `server/src/app.js` (lines 12 and 63–69), the required fields and severity/status enums in `server/src/models/Incident.js` (lines 3–9), and `runValidators: true` in the PATCH route (line 46). I reviewed `server/src/app.test.js` and `server/src/validation.test.js`; route tests use a stub model and do not cover malformed JSON or real Mongoose update validation. I sent malformed JSON directly to a temporary in-memory Express app and got HTTP 400 with `{"error":"Request body must be valid JSON"}`. I also sent a JSON body over 20 KB and got HTTP 500 with the generic error response.
- Test/API result and final outcome: The existing automated suite passes 7 tests. A direct request to a temporary in-memory app returned HTTP 400 for malformed JSON with `{"error":"Request body must be valid JSON"}`. A JSON request over the 20 KB limit returned HTTP 500 instead of 413. Code0 correctly identified the oversized-body gap; its claim that malformed JSON returns 500 is contradicted by the direct API check. The schema and validation tests show that missing required fields and invalid enum values are rejected; real MongoDB-backed HTTP validation remains unverified. A valid-format ID with no record maps to 404, while an invalid ID maps to 400 through the cast-error handler. No source code was changed for this review.
- Screenshot: `docs/screenshots/code0-2.png` [add only after capture]

## Activity 3 — Explain the MongoDB model and filtering

**Paste into Code0:**

> Explain the CloudPulse Incident Mongoose schema, its validation/defaults/indexes, and how GET /api/incidents applies q, status, and severity filters. Do not edit files. Cite the schema and route code. Distinguish behavior verified from code from behavior that requires a live MongoDB connection.

**Where to check / facts you can verify:** Open `server/src/models/Incident.js` and `GET /api/incidents` in `server/src/app.js` (around line 16). Status defaults to `Investigating`, severity defaults to `Medium`, Mongoose timestamps add `createdAt` and `updatedAt`, and an index covers status, severity, and descending `updatedAt`. The list route matches exact allowed status/severity values, searches title/service/owner with a case-insensitive regex capped at 80 characters, sorts newest-updated first, and returns up to 100. These behaviors are visible in code; actual database reads/writes need a successful MongoDB connection. Current local DB check fails because MongoDB is not listening at `127.0.0.1:27017`.

**Record after reviewing the answer:**

- What Code0 helped explain: [fill in]
- What I checked independently: I checked the schema fields and index in `server/src/models/Incident.js` (lines 3–14) and the `GET /api/incidents` handler in `server/src/app.js` (lines 16–25). I checked `server/src/app.test.js` and `server/src/validation.test.js` too. The code builds exact status/severity filters, adds a case-insensitive regex search over title/service/owner using the first 80 characters of `q`, sorts by descending `updatedAt`, and limits to 100. The status, severity, and `$or` conditions are combined in one MongoDB filter. The tests check a severity filter and schema validation/default status, but do not test `q`, status filtering, sort order, the limit, or actual MongoDB behavior.
- Final outcome (include whether live MongoDB was available): Code0's schema and route explanation matches the source. Its statement about test coverage needs narrowing: the route test checks `severity=High`, but it does not verify all filters, sort, or limit. The compound index is declared in the schema; whether MongoDB uses it requires a live database and query-plan check. MongoDB was unavailable locally (`npm run check:db` returned connection refused at `127.0.0.1:27017`), so real database reads, writes, and index use remain unverified. No source code was changed for this activity.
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
