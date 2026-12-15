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
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions
- Presentation tier decision: Use the existing React 19 + Vite structure and
  shared API client. Implement route-specific loading, success, empty, and
  failure states; keep presentation logic separate from backend contracts;
  call relative `/api` paths proxied by Vite to `localhost:8000`.
- Logic tier decision: Implement missing behavior in the existing Express +
  TypeScript route/service layout. Validate input and ID formats in routes/
  services and return deliberate 4xx responses (never let cast errors surface
  as 500). Keep routes thin, logic in services.
- Data tier decision: Extend the existing Mongoose models with the required
  fields for users, teams, activities, and workouts. Leave the already-passing
  idempotent seed behavior unchanged.
- Activity tracking approach: On `POST /api/activities`, validate that
  `userId` and `teamId` are well-formed IDs of existing user/team records
  (400/404 otherwise), then store submitted `user`, `team`, `type`, `minutes`
  plus computed `points` and `occurredAt`.
- Team management approach: On `POST /api/teams`, require `name` (400 if
  missing) and preserve `name` and `mascot` on create and in listings.
- Leaderboard approach: Aggregate activity points per team, sort descending,
  return entries with `teamName`, `totalPoints`, and 1-based `rank`.
- Workout suggestions approach: Look up the user by email (404 for unknown
  emails); pick the first suggestion's `focus` from the user's goal or recent
  activity pattern, with a `reason` explaining the match.

## Smallest safe implementation order
Follows the dependency chain: schema → API behavior → UI.
1. **Data-model validation first:** add required schema fields; keep passing
   seed behavior untouched.
2. **API behavior in dependency order:** activity create/list with deliberate
   4xx validation → team create/list with name validation → leaderboard
   aggregation/ranking → user-specific workout suggestions with reasons.
3. **Presentation last:** reuse the shared API client; implement route-specific
   loading, success, empty, and failure states.

## Test plan
Record the commands you run and what each failure means.
- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  Baseline: 4 failed, 1 passed. Failures mean missing schema validation or
  seed issues; fix first because API and UI depend on this tier. Requires
  MongoDB on `27017` (`ps aux | grep mongod`).
- API command: `npm run test:api --prefix octofit-tracker/backend`
  Baseline: 4 failed. Failures indicate incomplete route/service logic —
  missing validation (501/500 instead of 4xx), empty leaderboard, or wrong
  suggestion focus/reason.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  Baseline: 15 failed. Failures mean routes still render placeholders —
  data rendering, workout URLs, loading/empty states, and error alerts absent.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  Catches TypeScript compilation errors after logic changes.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  Catches build/type errors in the React tier; run before finishing.
Done when: all three suites pass and both builds succeed.