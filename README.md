# CloudPulse

CloudPulse is a small incident response workspace for cloud operations teams. It helps responders record service disruptions, see severity and ownership at a glance, and move incidents through investigation, identification, monitoring, and resolution.

## Features

- Incident dashboard with active, critical, resolved, and monitored service summaries.
- Create incidents with title, service, severity, owner, and a validated summary.
- Search incidents by title, service, or owner; filter by status and severity.
- Open an incident detail panel and update its status.
- Append incident timeline updates through the API.
- Responsive layout with sample data when the API or MongoDB is unavailable.
- Express API with input validation, useful HTTP errors, and Mongoose persistence.

## Stack and architecture

- **MongoDB + Mongoose** store incidents and timeline updates.
- **Express + Node.js** expose the REST API in `server/src`.
- **React + Vite** render the dashboard in `client/src`.
- `client/src/App.jsx` calls `/api/incidents`; `server/src/app.js` validates and handles requests; `server/src/models/Incident.js` defines the data model.

```text
React / Vite (5173)  ->  Express API (4000)  ->  MongoDB (27017)
```

## Requirements

- Node.js 20 or newer and npm.
- A local MongoDB Community Server, Docker Desktop, or a MongoDB Atlas cluster.

## Run locally

1. Start MongoDB locally with Docker:

   ```sh
   docker compose up -d mongodb
   ```

   Or use an existing local MongoDB instance and set `MONGODB_URI` to its connection string.

2. Install the dependencies:

   ```sh
   npm install
   npm --prefix server install
   npm --prefix client install
   ```

3. Copy `server/.env.example` to `server/.env` and adjust the values if needed. The defaults work with the Docker command above.

4. Start both applications from the project root:

   ```sh
   npm run dev
   ```

5. Open <http://localhost:5173>. The API is at <http://localhost:4000/api/health>.

### Connect MongoDB Atlas

If MongoDB is not installed locally, use an Atlas cluster:

1. Create a cluster in MongoDB Atlas and add a **database user** for the app. Atlas application accounts and database users are separate.
2. Add your current development IP to the project IP access list.
3. In Atlas, choose **Connect → Drivers** and copy the Node.js connection string.
4. Put the URI in `server/.env` as `MONGODB_URI`, replace the username, password, and database name, and keep the file out of Git. URI-reserved characters in credentials must be percent-encoded.
5. Start the app with `npm run dev`. The API logs `Connected to MongoDB` after a successful database connection. Create an incident in the UI to verify persistence.

Atlas connection setup is documented in [MongoDB's driver connection guide](https://www.mongodb.com/docs/atlas/driver-connection/). Atlas only accepts client connections from addresses on the project's IP access list, and requires a database user.

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/health` | API readiness |
| GET | `/api/incidents` | List, search (`q`), and filter (`status`, `severity`) incidents |
| POST | `/api/incidents` | Create an incident |
| GET | `/api/incidents/:id` | Read one incident |
| PATCH | `/api/incidents/:id` | Update incident fields such as status |
| POST | `/api/incidents/:id/updates` | Append a timeline update |

## Tests and production build

```sh
npm test
npm run build
```

The API tests cover schema validation, health, create/read/filter/update/timeline routes, and common error responses. They use a small in-memory model stub, so they run without a MongoDB service. For a database-backed manual check, start MongoDB and use the UI to create an incident and update its status.

To check the configured database URI independently, run `npm run check:db` after setting up `server/.env`.

## Screenshots / demo

The app opens in sample-data mode without MongoDB, which is useful for previewing the dashboard. For the final GitHub submission, add screenshots captured from your running app here (for example, `docs/screenshots/dashboard.png` and `docs/screenshots/incident-detail.png`) and optionally link a short screen recording. Do not claim a live hosted demo unless you deploy one.

## Code0 development experience

The assessment requires use of the **Code0 VS Code extension**. Code0 is not available in this coding environment, so the activities below are a record template, not a claim that Code0 was run. Before submitting, open this repository in VS Code, use the extension for the listed tasks, verify its suggestions yourself, then replace the status and notes with what actually happened. Keep a screenshot or brief prompt/output note if you want evidence for the reviewer.

1. **Review the incident workflow and component structure.** Ask Code0 to explain the dashboard and trace incident create/update flow. Independently verify its explanation against `client/src/App.jsx` and the API routes. Record one accurate explanation you can give in an interview. **Status: run and record.**
2. **Review API validation and error handling.** Ask Code0 to inspect incident input validation and HTTP error responses. Verify its findings against `server/src/app.js` and `server/src/models/Incident.js`, then run `npm test`. **Status: run and record.**
3. **Review the MongoDB model and query behavior.** Ask Code0 to explain the incident schema, indexes, and list filters. Check the explanation against the model and test a query with MongoDB running. **Status: run and record.**
4. **Debug or refactor a concrete issue.** Ask Code0 to inspect a failing test or a UI/API bug you observe, apply one suggested fix, and rerun the affected test/build. Record the bug, suggestion, independent check, and final outcome. **Status: run and record.**

## Known limitations

- This assessment build has no authentication or role-based access control.
- The sample incidents are in-memory preview data. Changes are saved only when MongoDB is connected.
- Service uptime values and recent activity are illustrative UI data, not collected from real infrastructure.
- The API caps list results at 100; pagination and incident deletion are not implemented.
- A deployed public demo and screenshots need to be added by the submitter.

## GitHub submission checklist

1. Complete the Code0 tasks above and update the activity log honestly.
2. Start the app with MongoDB, capture the dashboard and incident detail, and add the screenshots under `docs/screenshots/`.
3. Create a **public** GitHub repository and push this project.
4. Put the repository URL and any deployed demo URL in your submission email. Do not commit `.env` or credentials.
