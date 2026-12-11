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

- Presentation tier decision: Implement React routes and a shared API client in `octofit-tracker/frontend/src`. Keep fetching and response-state handling in the presentation components, with each route rendering loading, success, empty, and accessible error states.
- Logic tier decision: Keep Express routing and HTTP validation in `octofit-tracker/backend/src/app.ts` or colocated route handlers, and isolate database queries behind Mongoose models and small service helpers. Return deliberate 4xx responses for client input and missing resources instead of exposing Mongoose cast errors or 500 responses.
- Data tier decision: Implement required Mongoose schemas and seed data under `octofit-tracker/backend/src/models` and `octofit-tracker/backend/src/scripts/seed.ts`. Use Mongoose models for database operations rather than raw MongoDB scripts. Seed representative fixtures for all four capabilities: activities, teams, leaderboard totals through activity points, and personalized workout suggestions. Preserve existing unrelated records and make repeated seeding idempotent.
- Activity tracking approach: Validate `userId` and `teamId` as ObjectIds, verify that both referenced records exist, and validate the activity fields before creation. Store the submitted user/team/type/minutes, compute positive points from the activity, and set `occurredAt`; expose list and create endpoints through `/api/activities`.
- Team management approach: Require `name` and `mascot`, default `members` to an empty array, preserve submitted team fields, and validate the members as ObjectIds. Reject missing names with `400`; expose team creation and listing through `/api/teams`.
- Leaderboard approach: Aggregate activity points by team, sort by `totalPoints` descending, assign ranks in sorted 1-based order, and map team names to the response shape in `/api/leaderboard`.
- Workout suggestions approach: Look up the user by decoded email, use the user's fitness goal and recent activity patterns to choose matching workouts, and add a reason that references the goal or activity. Return a 4xx response when the email has no matching user.

## Test plan

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend`
  - Verified result: 5 tests pass, including required-field validation and repeatable seeding that preserves unrelated records.
- API command: `npm run test:api --prefix octofit-tracker/backend`
  - Verified result: 4 tests pass, covering input validation, activity and team CRUD, leaderboard ordering, and personalized suggestions.
- Frontend command: `npm test --prefix octofit-tracker/frontend`
  - Verified result: 15 tests pass, covering route data, loading, empty, and accessible error states.
- Backend build command: `npm run build --prefix octofit-tracker/backend`
  - Verified result: TypeScript check passes with `tsc --noEmit`.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend`
  - Verified result: TypeScript check and Vite production build pass.
  