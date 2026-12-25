# Code0 development notes

CloudPulse was developed with the Code0 VS Code extension (`frigga.code0`, version 2.3.9). These notes summarize three Code0 sessions and the checks made against the project source. The screenshots are kept alongside this file.

## 1. Following incident creation through the stack

| | Notes |
| --- | --- |
| Code0 activity | Traced the incident form submission from React through the Express endpoint to the Mongoose model. |
| What it clarified | The form sends `title`, `service`, `severity`, `owner`, and `summary` as JSON. The API keeps supported fields, creates the document, and returns `201`; the UI then closes the form and shows the new incident. Mongoose supplies the initial `Investigating` status. |
| Independent review | Checked `IncidentModal` and `saveIncident` in `client/src/App.jsx`, the `POST /api/incidents` handler in `server/src/app.js`, the schema in `server/src/models/Incident.js`, and the `/api` proxy in `client/vite.config.js`. |
| Outcome | The source confirms this flow. The Vite proxy forwards local `/api` requests to Express on port 4000. After configuring Atlas, the database connection check succeeded and the user confirmed that incident changes appeared in the app. |
| Evidence | [`code0-1.png`](screenshots/code0-1.png) |

```mermaid
flowchart LR
    Form[React incident form] -->|JSON fields| Route[Express POST /api/incidents]
    Route -->|validate and create| Model[Mongoose Incident model]
    Model --> Mongo[(MongoDB)]
    Route -->|201 response| UI[Updated incident queue]
```

## 2. Reviewing validation and error handling

| | Notes |
| --- | --- |
| Code0 activity | Reviewed create and update validation, malformed request handling, invalid IDs, and API error responses. |
| What it clarified | Mongoose enforces required fields, length limits, and severity/status enums. Update routes enable validators. Unknown valid-format IDs return `404`; invalid ObjectId values are cast errors and return `400`. |
| Independent review | Checked the JSON middleware and error handler in `server/src/app.js`, schema rules in `server/src/models/Incident.js`, and coverage in `server/src/app.test.js` and `server/src/validation.test.js`. |
| Outcome | The ordinary validation and missing-record paths match the implementation. The review also flagged malformed JSON as an edge case: the middleware checks for a native `SyntaxError`, while body-parser may report a parse error with a different error shape. That path was not manually exercised, so it remains a code-review finding rather than a confirmed runtime result. |
| Evidence | [`code0-2.png`](screenshots/code0-2.png) |

## 3. Explaining the schema and incident list

| | Notes |
| --- | --- |
| Code0 activity | Explained the Incident schema, defaults, timestamps, compound index, and list filters. |
| What it clarified | Incidents require a title, service, owner, and summary. Severity defaults to `Medium`, status to `Investigating`, and Mongoose adds `createdAt` and `updatedAt`. The list endpoint supports status and severity filters, searches title/service/owner, sorts by latest update, and returns up to 100 records. |
| Independent review | Checked `server/src/models/Incident.js`, `GET /api/incidents` in `server/src/app.js`, and the route/schema tests. The tests cover a severity filter and schema constraints; they do not prove every filter or MongoDB query-plan behavior. |
| Outcome | The schema and route descriptions match the source. The compound index is declared in code; whether MongoDB chooses it for a query would require a query-plan check. MongoDB connectivity and app-level incident persistence were verified separately during local use. |
| Evidence | [`code0-3.png`](screenshots/code0-3.png) |

## Evidence files

| File | What it shows |
| --- | --- |
| [`code0-1.png`](screenshots/code0-1.png) | Code0 review of the create-incident flow |
| [`code0-2.png`](screenshots/code0-2.png) | Code0 review of API validation and error handling |
| [`code0-3.png`](screenshots/code0-3.png) | Code0 explanation of the schema and list filters |

No Code0-generated code change is claimed in these activities. The notes describe source review and checks rather than treating an AI explanation as proof of runtime behavior.
