<div align="center">

# CloudPulse

### A calmer incident response workspace for cloud teams

Track service incidents, keep ownership visible, and move each issue from investigation to resolution.

![MERN stack](https://img.shields.io/badge/stack-MERN-28785b?style=flat-square)
![React](https://img.shields.io/badge/frontend-React%20%2B%20Vite-3776ab?style=flat-square)
![Node.js](https://img.shields.io/badge/backend-Node.js%20%2B%20Express-43853d?style=flat-square)
![MongoDB](https://img.shields.io/badge/database-MongoDB-2f855a?style=flat-square)

[Features](#features) · [Architecture](#architecture) · [Run locally](#run-locally) · [Deploy](#optional-live-deployment) · [API](#api-reference) · [Code0 experience](#ai-development-experience-code0) · [Screenshots](#screenshots-and-demo)

[Public GitHub repository](https://github.com/Amisha-Mehta/Frigga-Cloud-Labs) · MERN application · Local demo with screenshots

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

### Main workflow

```mermaid
flowchart LR
    A[Create an incident] --> B[Assign service, owner, severity]
    B --> C[Investigate and add updates]
    C --> D[Change status]
    D --> E[Resolve]
    C --> F[Review service and analytics pages]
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

## Optional live deployment

The assessment does not require a hosted app: the public repository and screenshots above satisfy its demo-material request. If you want a live URL, this project can be deployed as two Render services with MongoDB Atlas:

```mermaid
flowchart LR
    Browser[Browser] --> Web[Render static site<br/>React + Vite]
    Web -->|VITE_API_URL /api| API[Render web service<br/>Express]
    API -->|MONGODB_URI| Atlas[(MongoDB Atlas)]
```

Before you start, note that CloudPulse currently has no login. Anyone with the live URL can view, create, or change incident records. Use a separate demo database and fictional incident data; do not use this deployment for private or real operational incidents.

### 1. Prepare MongoDB Atlas

1. In Atlas, create a separate database for the demo, such as `cloudpulse_demo`, and create a database user for the app.
2. After creating the Render backend in the next section, add its outbound IP ranges to the Atlas project's IP access list. In Render, open that service's **Connect → Outbound** panel and add the ranges shown there. Avoid a permanent `0.0.0.0/0` rule; it allows connections from any IP.
3. Keep the Atlas URI private. It will be entered in the Render backend environment, never in the React app or a committed file.

### 2. Deploy the Express API

1. Sign in to [Render](https://dashboard.render.com/) with the GitHub account that can access this repository. Choose **New → Web Service** and select `Amisha-Mehta/Frigga-Cloud-Labs`.
2. Set the branch to `main`, runtime to **Node**, and **Root Directory** to `server`.
3. Set the commands to:

   | Setting | Value |
   | --- | --- |
   | Build Command | `npm ci` |
   | Start Command | `npm start` |

4. Add these environment variables in Render's **Environment** page:

   | Key | Value |
   | --- | --- |
   | `MONGODB_URI` | The Atlas URI for the demo database, with `/cloudpulse_demo` as the database path |
   | `CLIENT_ORIGIN` | Leave as `http://localhost:5173` for the first deploy; replace it with the frontend URL in step 4 below |

   Render supplies `PORT` automatically. Do not add a local `.env` file to Git or paste the Atlas URI into this README.
5. Create the service. If its first deploy cannot connect to Atlas, add the outbound IP ranges to the Atlas IP access list as described above, then redeploy. Copy the backend's public URL and open `<backend-url>/api/health`. A healthy response should include `"status":"ok"`.

### 3. Deploy the React frontend

1. In Render, choose **New → Static Site** and select the same repository and `main` branch.
2. Set **Root Directory** to `client`, **Build Command** to `npm ci && npm run build`, and **Publish Directory** to `dist`.
3. Add the build environment variable `VITE_API_URL` with the backend URL from step 2, including `https://` and no trailing slash (for example, `https://cloudpulse-api.onrender.com`). This value is public in the built frontend and must not contain a secret.
4. Deploy the site and copy its public URL. Return to the backend service's Environment page and set `CLIENT_ORIGIN` to the exact frontend origin, including `https://` but no path or trailing slash. Save and redeploy the backend.

### 4. Check the live app

1. Open the frontend URL, wait for the API connection indicator, then create a clearly fictional demo incident.
2. Open its details, change its status, and refresh the page to confirm that MongoDB retained the change.
3. Check the API service logs if the UI reports a connection error. Confirm that `MONGODB_URI` is correct, Atlas allows the Render outbound ranges, and `CLIENT_ORIGIN` exactly matches the frontend URL.
4. Add both public URLs to this README only after these checks pass. Free Render web services can spin down when idle, so the first request after inactivity may take longer.

References: [Render web services](https://render.com/docs/web-services), [Render static sites](https://render.com/docs/static-sites), [Render environment variables](https://render.com/docs/configure-environment-variables), and [Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/).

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

Example create request:

```sh
curl -X POST http://localhost:4000/api/incidents \
  -H "Content-Type: application/json" \
  -d '{"title":"Elevated API latency","service":"Public API","severity":"High","owner":"Amisha Mehta","summary":"Latency is above the normal range in the primary region."}'
```

For the list route, combine supported filters as needed, for example `GET /api/incidents?status=Investigating&severity=High&q=latency`. Search checks the title, service, and owner fields.

## Tests and build

```sh
npm test
npm run build
npm run check:db
```

The automated suite covers schema validation and the health, create, read, filter, update, timeline, and error-response API flows. Route tests use an in-memory model stub so they do not require MongoDB. `check:db` verifies the configured MongoDB URI separately; use the UI to confirm a real incident persists when MongoDB is connected.

Latest recorded verification: `npm test` passed all 7 tests and `npm run build` succeeded. MongoDB Atlas connectivity was confirmed with `npm run check:db`. The connected application was then used to confirm incident creation, status updates, and persistence.

## Screenshots and demo

The screenshots below were captured from the running app after connecting MongoDB.

| Dashboard | Analytics | Incident details |
| --- | --- | --- |
| ![CloudPulse dashboard](docs/screenshots/dashboard.png) | ![CloudPulse analytics overview](docs/screenshots/analytics-1.png) | ![Opened incident detail drawer](docs/screenshots/incident-details.png) |

The second analytics capture shows the lower charts and activity section: [`analytics-2.png`](docs/screenshots/analytics-2.png).

## AI development experience: Code0

I used the Code0 VS Code extension (`frigga.code0`, version `2.3.9`) during development to understand and review the application. I checked its explanations against the source code and test files. The three activities below meet the assessment's requirement of three to five documented uses.

| Development task | What Code0 helped with | Independent check |
| --- | --- | --- |
| Trace incident creation | Followed the React form payload through the Express create route to the Mongoose model and response. | Reviewed `IncidentModal` and `saveIncident` in `client/src/App.jsx`, the route in `server/src/app.js`, the schema, and Vite's API proxy. |
| Review validation and errors | Examined required fields, enum and length validation, update behavior, malformed JSON, and invalid IDs. | Checked the Express error handler, Mongoose schema, and API/schema tests. The malformed JSON behavior is documented as a review finding that was not manually exercised. |
| Explain the schema and list filters | Summarized schema defaults, timestamps, index, search/filter behavior, sort order, and result limit. | Compared `server/src/models/Incident.js` and `GET /api/incidents` with the route and validation tests. |

The [Code0 development notes](docs/CODE0_EVIDENCE.md) contain the session outcomes and links to each screenshot: [`code0-1.png`](docs/screenshots/code0-1.png), [`code0-2.png`](docs/screenshots/code0-2.png), and [`code0-3.png`](docs/screenshots/code0-3.png). See the [Code0 VS Code Marketplace page](https://marketplace.visualstudio.com/items?itemName=frigga.code0).

## Known limitations

- Authentication and role-based access control are not included; the display name is stored in the browser only.
- Uptime values are illustrative; CloudPulse does not collect live infrastructure metrics. Recent activity is derived from saved incidents and timeline updates.
- The API returns at most 100 incidents; pagination and deletion are not implemented.

## Submission checklist

- [x] Run the app with MongoDB and verify incident creation and status updates persist.
- [x] Add dashboard, analytics, and opened incident-detail screenshots.
- [x] Add screenshots for the three completed Code0 activities; a fourth activity is optional.
- [x] Confirm the repository is public and include its URL in the submission: <https://github.com/Amisha-Mehta/Frigga-Cloud-Labs>
- [x] Document the optional deployment steps; a hosted demo is not required by the assessment.
- [x] Keep `.env` files and database credentials out of Git (`.env` files are ignored).
