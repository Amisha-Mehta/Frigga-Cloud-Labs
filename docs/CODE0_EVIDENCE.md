# Code0 evidence worksheet

Use this worksheet while CloudPulse is open in VS Code with Code0. Save a screenshot of each Code0 response in `docs/screenshots/code0-1.png` through `code0-4.png` if the panel shows no personal or secret information. Replace the bracketed fields with what actually happened. Do not record a suggested change as completed unless you applied and checked it.

Code0 was found installed locally as `frigga.code0` version `2.3.9`. This confirms installation only. The activity notes below are blank until real Code0 responses have been reviewed.

## Activity 1 — Trace an incident through MERN

**Paste into Code0:**

> In this CloudPulse repository, trace the create-incident workflow from the React form to the Express route and Mongoose model. Explain the request shape, validation, persistence path, and the user-visible result. Cite exact files and functions. Do not edit files. Call out any mismatch you find between the client and server.

**Record after reviewing the answer:**

- What Code0 helped explain: [fill in]
- What I checked independently (files/functions): [fill in]
- Final outcome or issue found: [fill in]
- Screenshot: `docs/screenshots/code0-1.png` [add only after capture]

## Activity 2 — Review validation and errors

**Paste into Code0:**

> Review CloudPulse API validation and error handling for creating and updating incidents. Check malformed JSON, missing required fields, invalid severity/status values, and a missing incident ID. Do not edit files. Cite the relevant code and identify any gap. Then suggest concrete API cases I should verify manually.

**Record after reviewing the answer:**

- What Code0 helped identify: [fill in]
- What I checked independently: [fill in]
- Test/API result and final outcome: [fill in]
- Screenshot: `docs/screenshots/code0-2.png` [add only after capture]

## Activity 3 — Explain the MongoDB model and filtering

**Paste into Code0:**

> Explain the CloudPulse Incident Mongoose schema, its validation/defaults/indexes, and how GET /api/incidents applies q, status, and severity filters. Do not edit files. Cite the schema and route code. Distinguish behavior verified from code from behavior that requires a live MongoDB connection.

**Record after reviewing the answer:**

- What Code0 helped explain: [fill in]
- What I checked independently: [fill in]
- Final outcome (include whether live MongoDB was available): [fill in]
- Screenshot: `docs/screenshots/code0-3.png` [add only after capture]

## Activity 4 — Review a real interface issue

First open the running app and identify a real issue you can reproduce. Then replace `[describe the observed issue]` in this prompt with that issue:

> I observed this issue in CloudPulse: [describe the observed issue]. Inspect the relevant code and explain the likely cause. Propose the smallest fix and identify a verification step. Do not edit anything yet. Cite the files and functions involved.

After reviewing the proposal, ask Code0 to implement it only if you agree with the change. Inspect the diff yourself and run the relevant test or build.

**Record after reviewing the answer:**

- Reproducible issue: [fill in]
- What Code0 suggested or changed: [fill in]
- What I independently checked and command/result: [fill in]
- Final outcome: [fill in]
- Screenshot: `docs/screenshots/code0-4.png` [add only after capture]

## Submission check

- [ ] Four entries describe real Code0 sessions and include independently checked outcomes.
- [ ] Screenshots exist and show the relevant Code0 activity without exposing credentials or private data.
- [ ] Any Code0-proposed code change was reviewed and tested before being described as complete.
- [ ] README links to the completed evidence and does not describe pending work as done.
