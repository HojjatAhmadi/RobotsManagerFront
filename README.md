# Robots Manager — Frontend

A Persian, right-to-left web interface for the Robots Manager platform. The frontend is built with React, TypeScript, Vite, and React Router. It is intended to authenticate users against the Django REST backend, show the robots available to the signed-in user, render each robot's input form from backend metadata, and submit and monitor robot executions.

> **Project status:** Work in progress. The current frontend snapshot contains the original UI and an incomplete authentication integration. Do not treat the login, protected routes, robot catalogue, or execution flow as production-ready until the verification checklist below has been completed.

## Technology

- React 19
- TypeScript 5.9
- Vite (configured through the `rolldown-vite` package alias)
- React Router 7
- Tailwind CSS 3
- Framer Motion
- Lucide React
- ESLint 9

## Requirements

- Node.js compatible with the installed Vite/Rolldown version (use a current supported LTS release).
- npm.
- A running Robots Manager Django backend.

## Getting started

```bash
npm ci
cp .env.example .env.local
```

Set the backend origin in `.env.local`:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000
```

The value is the backend origin, not an API path. The API client should append endpoint paths consistently and must avoid accidental double or missing slashes.

Start the development server:

```bash
npm run dev
```

Run static checks:

```bash
npm run lint
npm run build
```

Preview a production build:

```bash
npm run preview
```

## Current source layout

```text
src/
  api/                 Centralized HTTP client (target location: client.ts)
  assets/              Images and logo
  components/           Shared UI components
    toast/              Toast notifications
    ProtectedRoute.tsx   Authentication route guard
  contexts/             React contexts (authentication)
  css/                  Page-specific stylesheets
  pages/
    Home.tsx             Login/landing page
    Robots.tsx           Initial robot catalogue UI
  App.tsx                Application routes and layout composition
  main.tsx               React entry point and BrowserRouter
```

Keep API communication out of page components where practical. Components should render state and call typed context/hooks or feature services; they should not independently construct backend URLs.

## Backend integration contract

The backend is Django REST Framework with SimpleJWT. The following paths were confirmed from the backend URL configuration and view code in the backend snapshot used to prepare this document.

| Purpose | Method | Endpoint | Notes |
|---|---|---|---|
| Obtain JWT pair | POST | `/api/token/` | JSON `{ "username": "...", "password": "..." }`; returns `access` and `refresh`. |
| Refresh access token | POST | `/api/token/refresh/` | JSON `{ "refresh": "..." }`; SimpleJWT response configuration determines whether a rotated refresh token is also returned. |
| Verify token | POST | `/api/token/verify/` | SimpleJWT token verification endpoint. |
| Current user | GET | `/api/accounts/user/` | Returns `id`, `username`, `email`, `first_name`, `last_name`, `is_staff`, `is_superuser`, `is_active`, and `roles`. Send `Authorization: Bearer <access>`. |
| Logout | GET (backend) / POST (frontend client) | `/api/accounts/user/logout/` | The GET route handles logout using a request body, which is unreliable. The backend POST handler is currently unimplemented, while the frontend sends POST. The frontend still clears local auth state on logout, but server-side token revocation is not verified. |
| List robots and permissions | GET | `/api/robots/manage/` | Authenticated endpoint. Returns an array with `rid`, `name`, `description`, `execute_function`, `forms`, `type`, and `can_use`. |
| Queue a robot execution | POST | `/api/robots/execution/` | Authenticated endpoint. Requires `rid`; accepts `inputs`. Returns execution data including `id`, `inputs`, `status`, and `console_log`; normally responds `202`. |
| Submit execution captcha | POST | `/api/robots/execution/captcha/` | Current backend view expects `rid` as the execution identifier. Confirm and correct naming/ownership semantics with backend before wiring the UI. |
| Submit execution credentials/captcha | PATCH | `/api/robots/execution/` | Current view expects `pk`, `captcha`, and optional `username`/`password`. Confirm security and ownership checks before use. |

### API contract caveats

- `role/urls.py` currently exposes no role-management endpoints. Do not invent role CRUD APIs in the frontend.
- The robot-list view maps `can_use` from the authenticated user's exact role to `RobotPermission.robot_id`, considering only rows where `can_execute=True`. Treat this response field as a UI hint; execution endpoints must enforce authorization independently.
- The execution view shown in the backend snapshot does not visibly enforce authenticated-user ownership when retrieving an execution for captcha/PATCH operations. Treat this as a backend security blocker; do not work around it in the client.
- Logout server-side revocation remains blocked by the backend's unimplemented POST handler and unreliable GET-with-body contract. `AuthContext.logout()` clears local tokens even when that request fails; do not claim server-side revocation until the API contract is fixed and verified.
- Re-check the live backend and its tests/OpenAPI schema before implementing or changing any endpoint. This table is a snapshot, not permission to assume the API cannot change.

## Authentication design target

The intended component hierarchy is:

```text
main.tsx
└── BrowserRouter
    └── AuthProvider
        └── App
            ├── public login route
            └── ProtectedRoute
                └── Robots page
```

`useAuth()` must only be called by components rendered beneath `AuthProvider`. The provider should own the authentication lifecycle: initialization, login, current-user retrieval, refresh serialization, logout, and error state. `ProtectedRoute` should show an initialization state while auth is unresolved, render its nested route when authenticated, and redirect unauthenticated users to `/`.

The central API client coordinates concurrent refresh attempts through one shared operation. On an authenticated request's first `401`, it reuses an access token already refreshed by another request or refreshes the current stored refresh token, persists the returned token pair, and retries the failed request once. It does not retry the refresh endpoint; a refresh `401` or malformed rotated-token response clears the invalid local token pair.

### Token storage

The current implementation snapshot uses `localStorage` for both access and refresh tokens. This is convenient for persistence but exposes tokens to JavaScript and therefore to token theft if an XSS vulnerability exists. Do not describe `localStorage` as secure. Prefer a backend-supported HttpOnly, Secure, SameSite refresh-token cookie architecture where feasible; this requires coordinated backend changes and CSRF protections. Never log, commit, or expose tokens or credentials.

## Product roadmap

Track detailed task status in [`AGENTS.md`](./AGENTS.md). High-level milestones:

1. **Authentication foundation:** correct provider hierarchy, typed API client, login, session restoration, serialized refresh, logout contract, protected routes.
2. **Robot catalogue:** load real robots from `/api/robots/manage/`, render loading/empty/error states, show backend-derived categories and access state, remove hard-coded robot data.
3. **Dynamic robot forms:** render controls from each robot's `forms` schema, validate inputs, support file fields and submit the backend's expected `inputs` structure.
4. **Execution lifecycle:** queue executions, display status/logs, handle captcha and execution errors, and refresh execution state using a backend-supported polling or push contract.
5. **Account and administration:** user profile and, only after backend APIs exist, role/user administration and execution history.
6. **Quality and release:** accessibility, responsive RTL polish, automated tests, security review, environment/deployment documentation.

## Development rules

- Preserve the existing Persian copy and RTL layout unless a task explicitly changes them.
- Use strict TypeScript types; avoid `any` and unchecked assumptions about API payloads.
- Keep endpoint paths and error normalization centralized.
- Do not add mock data to production flows. Clearly isolate fixtures if tests need them.
- Do not silently change backend contracts or invent endpoints.
- Keep changes scoped to the current milestone. Do not start the next milestone without review/approval.
- Update `AGENTS.md` after each implementation or verification session: record what changed, exact commands/tests run, outcomes, blockers, and next approved task.

## Current verification status

The source archive used to prepare these docs contains an incomplete authentication implementation. In particular, the snapshot has an `src/api` regular file rather than the intended `src/api/client.ts`; `App.tsx` calls `useAuth()` above the `AuthProvider`; `ProtectedRoute` redirects authenticated users back to the protected URL rather than rendering the page; and `Home.tsx` imports `useNavigate` from `react` and navigates without checking login success. The user has reported manually creating `src/api/client.ts` locally after this snapshot. Reconcile these notes against the actual Git working tree before changing files.

No successful build, lint, browser, or end-to-end test result is claimed by this README. Record actual results in `AGENTS.md`.
