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
| Dashboard | Start from a focused summary of open incidents, critical priority, resolutions today, and affected services. |
| Create | Record a title, service, severity, owner, and summary with client and Mongoose validation. |
| Incidents | Use a dedicated response queue to search incident details, filter by status and severity, sort, and page through results. |
| Respond | Open incident details, move an incident through its lifecycle, and add updates to its persisted timeline. |
| Services and analytics | Open separate pages for incident-derived service status and incident counts by date, status, and priority. |
| Workspace | Open notifications and recent activity, edit the local display name, and use keyboard search (`Ctrl/Cmd+K`). |
| API | Create, read, filter, update, and append timeline updates through REST endpoints. |
| Resilience | See API connection state, retry loading, and receive clear errors when a save fails. |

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

During local development, Vite forwards `/api` requests to the Express server at `http://127.0.0.1:4000`. You do not need to set `VITE_API_URL` for the local setup.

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

Latest recorded verification: `npm test` passed all 7 tests and `npm run build` succeeded. MongoDB Atlas connectivity was confirmed with `npm run check:db`. The connected application was then used to confirm incident creation, status updates, and persistence.

## Screenshots and demo

Application screenshots captured with the connected app:

| Screenshot | Suggested path | What it should show |
| --- | --- | --- |
| Dashboard | [`docs/screenshots/dashboard.png`](docs/screenshots/dashboard.png) | Dashboard overview and current incident summary |
| Analytics | [`docs/screenshots/analytics-1.png`](docs/screenshots/analytics-1.png), [`analytics-2.png`](docs/screenshots/analytics-2.png) | Analytics page and its charts |
| Incident details | `docs/screenshots/incident-details.png` | Pending replacement: the current capture shows the queue without an incident details drawer open. |

No hosted demo is configured yet. Add its URL here only after deployment.

## Code0 development log

Code0 `frigga.code0` version `2.3.9` was used for three activities: tracing incident creation, reviewing API validation/error handling, and explaining the Mongoose schema and list filters. The [Code0 evidence worksheet](docs/CODE0_EVIDENCE.md) records the prompts, responses, independent checks, and outcomes. Screenshots of all three sessions are in [`docs/screenshots/`](docs/screenshots/). The email asks for 3–5 activities, so a fourth is optional. See the [Code0 VS Code Marketplace page](https://marketplace.visualstudio.com/items?itemName=frigga.code0).

## Known limitations

- Authentication and role-based access control are not included; the display name is stored in the browser only.
- Uptime values are illustrative and are not collected from live infrastructure. Recent activity is derived from saved incidents and timeline updates.
- The API returns at most 100 incidents; pagination and deletion are not implemented.
- Replace `docs/screenshots/incident-details.png` with a capture showing an opened incident details drawer.

## Submission checklist

- [x] Run the app with MongoDB and verify incident creation and status updates persist.
- [ ] Add an incident-detail screenshot showing an opened incident drawer. Dashboard and analytics screenshots are present.
- [x] Add screenshots for the three completed Code0 activities; a fourth activity is optional.
- [x] Confirm the repository is public and include its URL in the submission: <https://github.com/Amisha-Mehta/Frigga-Cloud-Labs>
- [ ] Add a deployed demo URL if you deploy the project.
- [x] Keep `.env` files and database credentials out of Git (`.env` files are ignored).
