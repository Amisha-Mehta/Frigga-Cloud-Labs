<div align="center">

# CloudPulse

### A calmer incident response workspace for cloud teams

Track service incidents, keep ownership visible, and move each issue from investigation to resolution.

![MERN stack](https://img.shields.io/badge/stack-MERN-28785b?style=flat-square)
![React](https://img.shields.io/badge/frontend-React%20%2B%20Vite-3776ab?style=flat-square)
![Node.js](https://img.shields.io/badge/backend-Node.js%20%2B%20Express-43853d?style=flat-square)
![MongoDB](https://img.shields.io/badge/database-MongoDB-2f855a?style=flat-square)

[Features](#features) · [Architecture](#architecture) · [Run locally](#run-locally) · [API](#api-reference) · [Code0 log](#code0-development-log) · [Screenshots](#screenshots-and-demo)

</div>

---

## The problem

During a service disruption, responders need one place to answer three questions quickly: **what is affected, who owns the response, and what happens next?** CloudPulse gives a small operations team a shared incident list and a lightweight response workflow.

## Features

| Area | What you can do |
| --- | --- |
| Incident overview | Scan active and critical incidents, resolved incidents, and monitored services. |
| Create | Record a title, service, severity, owner, and summary with validation. |
| Triage | Search by title, service, or owner; filter by status and severity. |
| Respond | Open incident details and move an incident through Investigating, Identified, Monitoring, and Resolved. |
| API | Create, read, filter, update, and append timeline updates through REST endpoints. |
| Resilience | Preview sample incidents if the API or database is unavailable; persisted changes require MongoDB. |

### Incident lifecycle

```mermaid
flowchart LR
    A[Investigating] --> B[Identified]
    B --> C[Monitoring]
    C --> D[Resolved]
    A --> D
    B --> D
```

## Technology

| Layer | Technology | Responsibility |
| --- | --- | --- |
| Frontend | React 18, Vite, Lucide | Dashboard, incident forms, filters, and details |
| API | Node.js, Express | REST endpoints, request validation, and error responses |
| Data | MongoDB, Mongoose | Incident records, status, timestamps, and update history |
| Local services | Docker Compose (optional) | Starts MongoDB for local development |
| Tests | Node.js test runner | API route and schema validation checks |

## Architecture

![CloudPulse architecture diagram](docs/assets/architecture.svg)

```mermaid
flowchart LR
    Person[Responder] --> UI[React + Vite<br/>localhost:5173]
    UI -->|JSON over /api| API[Express + Node.js<br/>localhost:4000]
    API -->|Mongoose| DB[(MongoDB<br/>cloudpulse database)]
```

The browser calls the Express API. The API validates request data and uses the Mongoose incident model to read and write MongoDB documents. The client can render sample data when the API is unavailable; sample data is not saved.

| Project area | Purpose |
| --- | --- |
| `client/src/App.jsx` | Dashboard, incident workflows, and API calls |
| `client/src/styles.css` | Responsive visual styling |
| `server/src/app.js` | Express routes and centralized error handling |
| `server/src/models/Incident.js` | MongoDB schema, constraints, and index |
| `server/src/index.js` | MongoDB connection and API startup |
| `server/scripts/check-db.js` | Standalone database connection check |

## Run locally

### Requirements

- Node.js 20 or newer and npm.
- MongoDB Community Server, Docker Desktop, or a MongoDB Atlas cluster.

### 1. Start MongoDB locally

With Docker installed, start the included MongoDB service:

```sh
docker compose up -d mongodb
```

The default connection is `mongodb://127.0.0.1:27017/cloudpulse`.

### 2. Install dependencies

Run from the repository root:

```sh
npm install
npm --prefix server install
npm --prefix client install
```

### 3. Configure the API

Copy the example environment file:

```sh
cp server/.env.example server/.env
```

On Windows PowerShell, use `Copy-Item server/.env.example server/.env`. Edit `server/.env` only if your MongoDB URI or ports differ. The file is ignored by Git; **never commit database credentials**.

### 4. Check the database and start the app

```sh
npm run check:db
npm run dev
```

Open the frontend at <http://localhost:5173>. Check the API at <http://localhost:4000/api/health>.

### MongoDB Atlas

For Atlas, create a cluster and a **database user**, add your development IP to the project's IP access list, then select **Connect → Drivers** and copy the Node.js URI. Set that URI as `MONGODB_URI` in the untracked `server/.env` file. Percent-encode reserved URI characters in the username or password. See [MongoDB's Atlas driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/) for the current steps.

## API reference

Base URL: `http://localhost:4000/api`

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Check that the API is responding |
| `GET` | `/incidents` | List incidents; supports `q`, `status`, and `severity` query parameters |
| `POST` | `/incidents` | Create an incident |
| `GET` | `/incidents/:id` | Read one incident |
| `PATCH` | `/incidents/:id` | Update incident fields, including status |
| `POST` | `/incidents/:id/updates` | Append a timeline update |

Incident fields include `title`, `service`, `severity`, `status`, `owner`, and `summary`. Severity values are `Critical`, `High`, `Medium`, and `Low`. Status values are `Investigating`, `Identified`, `Monitoring`, and `Resolved`.

## Tests and build

```sh
npm test
npm run build
npm run check:db
```

The automated suite covers schema validation and the health, create, read, filter, update, timeline, and error-response API flows. Route tests use an in-memory model stub so they do not require MongoDB. `check:db` verifies the configured MongoDB URI separately; use the UI to confirm a real incident persists when MongoDB is connected.

## Screenshots and demo

**Screenshots of the running application still need to be added before submission.** Capture these after starting the app with MongoDB connected:

| Screenshot | Suggested path | What it should show |
| --- | --- | --- |
| Dashboard | `docs/screenshots/dashboard.png` | Incident overview, service health, and incident table |
| Incident details | `docs/screenshots/incident-details.png` | A selected incident with owner, status, and summary |
| Create incident (optional) | `docs/screenshots/create-incident.png` | Validated incident form |

No hosted demo is configured yet. Add its URL here only after deployment.

## Code0 development log

The assessment asks for 3–5 real Code0 activities, what the extension helped with, what you verified independently, and the outcome. **The entries below are prompts to complete, not claims that Code0 has already been used.** Replace each pending row with your actual session notes before submitting.

| # | Activity to run in Code0 | What to verify independently | Outcome to record |
| --- | --- | --- | --- |
| 1 | Ask Code0 to trace incident creation from the React form through the Express route to the Mongoose model. | Check the explanation against `client/src/App.jsx`, `server/src/app.js`, and `server/src/models/Incident.js`. | **Pending:** summarize what Code0 clarified and one detail you confirmed. |
| 2 | Ask Code0 to review incident validation and API error handling, including malformed JSON and invalid status values. | Inspect the relevant schema and route handler, then run `npm test`. | **Pending:** record the finding, your verification, and test outcome. |
| 3 | Ask Code0 to explain the MongoDB model, index, and list filters. | Compare its explanation with the Mongoose schema and make a filtered request with MongoDB connected. | **Pending:** record the query or model behavior you confirmed. |
| 4 | Ask Code0 to investigate a concrete bug or improve a small component after observing the app. | Review the proposed diff yourself; rerun the relevant test or production build. | **Pending:** name the change and explain why you accepted it. |

Do not leave these entries as pending in the final submission. The extension is available from the [Code0 VS Code Marketplace page](https://marketplace.visualstudio.com/items?itemName=frigga.code0).

## Known limitations

- No authentication or role-based access control is included.
- Sample incidents are preview-only. Incident changes persist only when MongoDB is connected.
- Service uptime values and some recent activity shown in the dashboard are illustrative, not collected from live infrastructure.
- The API returns at most 100 incidents; pagination and deletion are not implemented.
- Screenshots, Code0 session notes, and a hosted demo remain to be added if available.

## Submission checklist

- [ ] Run the app with MongoDB and verify incident creation and status updates persist.
- [ ] Add dashboard and incident-detail screenshots under `docs/screenshots/`.
- [ ] Complete and verify 3–5 Code0 activity notes above.
- [ ] Confirm the repository is public and include its URL in the submission.
- [ ] Add a deployed demo URL if you deploy the project.
- [ ] Keep `.env` files and database credentials out of Git.
