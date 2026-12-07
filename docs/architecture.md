# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Profiles | `GET /api/users`, `GET /api/users/:userId`, `PATCH /api/users/:userId` | List profiles and read/update a user's name, role, or fitness goal. Profile detail includes activity totals and recent history. Roles are `student` and `gym_teacher`. |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, `minutes`, optional `occurredAt`, and optional `metrics` (`distanceKm`, `calories`, `repetitions`). Query filters support `userId`, `period`, and `activityType`. The API validates references, type, duration, date, and metric values. |
| Teams | `GET /api/teams`, `POST /api/teams`, `POST/DELETE /api/teams/:teamId/members` | List/create teams with optional collaborative goals and aggregate activity stats. Student profiles can join or leave a team. |
| Leaderboards | `GET /api/leaderboard`, `GET /api/leaderboard/individual` | Return team or student rankings by summed activity points. Both support `period=week|month|all` and `activityType=running|walking|cycling|gym`; each entry has a 1-based rank. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Rank workouts by goal fit and difficulty suited to weekly activity level (`building`, `steady`, or `active`), with a short reason. The deterministic policy is isolated in `services/recommendationEngine.ts` for later engine replacement. Unknown email returns a deliberate 4xx. |

## Development commands

Start MongoDB on port `27017`, then run each application tier in its own terminal:

```bash
npm run seed --prefix octofit-tracker/backend
npm run dev --prefix octofit-tracker/backend
npm run dev --prefix octofit-tracker/frontend
```

The API listens on port `8000`; Vite serves the frontend on port `5173` and proxies `/api` requests to the API.

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Keep the React Router and Bootstrap structure; provide a dashboard, selectable editable profiles, and accessible loading, error, empty, and success feedback.
- Logic tier decision: Keep validation and fitness rules in Express service functions, with routes limited to HTTP request/response handling.
- Data tier decision: Enforce required fields in Mongoose schemas and retain the idempotent upsert-based demo seed without clearing user-owned records.
- Activity tracking approach: Students record supported types, duration, date, and optional distance/calories/repetitions; history and totals support student, period, and type filters. Points remain one per minute.
- Team management approach: Create goal-oriented teams, list member names and team totals, and allow students to join or leave through validated membership endpoints.
- Leaderboard approach: Aggregate team and student points with stable tie ordering and shared period/type filters.
- Workout suggestions approach: Prefer goal-aligned workouts and rank difficulty by the student's last-seven-day activity level; isolate this deterministic policy for future engine replacement.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
- API command: `npm run test:api --prefix octofit-tracker/backend`
- Recommendation policy command: `npm test --prefix octofit-tracker/backend`
- Frontend command: `npm test --prefix octofit-tracker/frontend`
- Backend build command: `npm run build --prefix octofit-tracker/backend`
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
