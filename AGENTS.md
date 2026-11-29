# AGENTS.md — Frontend Agent Operating Guide

This file is the persistent work log and operating contract for coding agents working on the Robots Manager frontend.

## 1. Mission

Maintain and complete the React/TypeScript frontend for the Robots Manager Django backend. Work incrementally, verify every change, and keep the UI Persian/RTL. The backend is the source of truth for robot metadata, permissions, form schemas, execution states, and API contracts.

## 2. Mandatory rules for every agent session

1. **Inspect before editing.** Read this file, `README.md`, `package.json`, the relevant source files, and the current Git diff/status before making changes.
2. **Respect the working tree.** The developer may have made manual fixes. Never overwrite, revert, or recreate files without first inspecting their current contents. Preserve unrelated and uncommitted changes.
3. **Verify the real repository.** Do not assume that a file tree or earlier report matches the current checkout. The current checkout wins.
4. **No invented APIs.** Confirm endpoints, methods, request bodies, response fields, authentication requirements, and error codes from backend source/OpenAPI before integration.
5. **No fake completion.** Never claim a command or test passed unless it was actually executed and its exit status/result was observed. If execution is blocked, report the exact blocker and leave the item unverified.
6. **Keep scope narrow.** Complete only the currently approved milestone. Do not start later milestones without explicit approval.
7. **Preserve UI.** Keep Persian language, RTL direction, and existing visual identity. Avoid redesign unless requested.
8. **Type safely.** Prefer explicit interfaces/types and runtime validation/normalization for API data. Avoid `any`, broad casts, and swallowed errors.
9. **Security first.** Never log or commit credentials/tokens, never place secrets in `VITE_*` variables, and do not claim browser storage is XSS-safe.
10. **Update this file.** At the end of every implementation or test session, update the status, test log, blockers, and next action below. Do not erase historical results; append a dated entry.

## 3. Frontend architecture target

Expected application hierarchy:

```text
main.tsx
└── BrowserRouter
    └── AuthProvider
        └── App (or an inner routed app beneath the provider)
            ├── /                 public login page
            └── /all/robots/       ProtectedRoute → Robots page
```

- `AuthProvider` must be an ancestor of every component that calls `useAuth()`.
- `useAuth()` must throw a clear developer error when used outside the provider.
- `ProtectedRoute` must handle `loading`, `authenticated`, and `unauthenticated` states. It must render `<Outlet />` or its `children` when authenticated; it must not redirect an authenticated user to the same protected path.
- `AuthContext` owns login, logout, session initialization, current-user retrieval, token refresh coordination, and auth state.
- `src/api/client.ts` (or the repository's currently agreed API module) owns HTTP transport, base URL, headers, parsing, and normalized API errors. Do not scatter `fetch` calls or endpoint strings through components.
- Pages/components should not own token persistence or refresh logic.
- Keep API response types separate from UI view models when the shapes differ.

## 4. Backend contract snapshot — verify before use

Backend routes found in the supplied backend source snapshot:

| Purpose | Method | Path | Contract / warning |
|---|---|---|---|
| JWT obtain | POST | `/api/token/` | `{ username, password }` → `{ access, refresh }` |
| JWT refresh | POST | `/api/token/refresh/` | `{ refresh }` → new access; rotation behavior depends on SimpleJWT settings |
| JWT verify | POST | `/api/token/verify/` | SimpleJWT verify endpoint |
| Current user | GET | `/api/accounts/user/` | Bearer access token; fields include id, username, email, names, staff/superuser/active flags, roles |
| Logout | GET | `/api/accounts/user/logout/` | Backend reads `request.data.refresh` from GET. This is a known contract defect; do not assume GET body support. Backend should migrate to POST and enforce appropriate auth/ownership. |
| Robot list | GET | `/api/robots/manage/` | Returns `rid`, name, description, execute_function, forms, type, can_use |
| Start execution | POST | `/api/robots/execution/` | Requires `rid`, optional `inputs`; creates queued execution and returns 202 |
| Captcha action | POST | `/api/robots/execution/captcha/` | Current view uses `rid` as an execution identifier; naming/semantics need backend confirmation |
| Captcha/credential submit | PATCH | `/api/robots/execution/` | Current view expects `pk`, `captcha`, optional username/password; verify exact lifecycle and security before integration |

Known backend blockers from that snapshot:

- `role/urls.py` has no role-management routes. Do not implement role administration against imaginary endpoints.
- Robot list permission calculation appears wrong: IDs from `RobotPermission` are compared with robot primary keys. Backend owner must confirm/fix before trusting `can_use`.
- Execution captcha/PATCH retrieval does not visibly scope the execution to `request.user`. Treat this as a security blocker and report it; never try to compensate only in the frontend.
- Logout's GET request body is unreliable. Backend should provide a documented POST contract.
- Re-read the actual backend branch before implementation; this snapshot may be outdated.

## 5. Milestones and acceptance criteria

### Mission 01 — Authentication foundation

**Status: PARTIALLY VERIFIED — refresh lifecycle regression fixed; overall auth foundation remains NOT VERIFIED.** There has been a broken manual test and an observed runtime exception: `useAuth must be used within AuthProvider` from `App.tsx`. The user also reports that the `src/api/client.ts` file was missing locally and was created manually by moving the contents of a file named `src/api`. Inspect the live checkout; do not assume this has or has not been fixed.

Acceptance criteria:

- [ ] `BrowserRouter` and `AuthProvider` are composed in a valid hierarchy.
- [ ] No component calls `useAuth()` outside `AuthProvider`.
- [ ] API client exists at the agreed path and imports resolve.
- [ ] Login only navigates after token acquisition **and** successful current-user retrieval.
- [ ] Invalid credentials show a useful Persian error and do not navigate.
- [ ] Session restoration handles no tokens, valid access token, expired access + valid refresh, invalid refresh, and network failure without hanging.
- [ ] Refresh requests are single-flight; concurrent 401s do not trigger multiple refresh calls or infinite loops.
- [ ] Refresh rotation, if enabled, persists the returned refresh token.
- [ ] Logout clears local auth state even if the server is unavailable; backend revocation behavior is separately reported.
- [ ] Protected routes show a loading state during initialization, render the requested page when authenticated, and redirect when unauthenticated.
- [ ] Header/logout behavior is consistent and does not expose protected controls to anonymous users.
- [ ] Build, lint, and relevant tests are executed and results recorded.

**Security note:** Current backend snapshot exposes logout as GET with a body. Do not claim server-side logout/revocation works until backend contract is fixed and tested. localStorage is vulnerable to token theft under XSS; document this accurately.

### Mission 02 — Live robot catalogue

**Status: NOT STARTED.**

Acceptance criteria:

- [ ] Fetch robot list from `GET /api/robots/manage/` through the central API client.
- [ ] Remove hard-coded robot catalogue and fake robot rows from production UI.
- [ ] Render loading, empty, error, and retry states.
- [ ] Render name, description, type/category, and access state from API data.
- [ ] Respect backend `can_use` only after its calculation is confirmed/fixed.
- [ ] Handle malformed or missing fields without crashing.
- [ ] Preserve current responsive Persian RTL visual design.
- [ ] Add tests for mapping/filtering/access display.

### Mission 03 — Dynamic robot forms

**Status: IMPLEMENTED AND FOCUSED TESTS PASS.**

Acceptance criteria:

- [x] Inspect actual `Form` model/schema and sample `forms` payloads first.
- [x] Define a typed, validated form-schema adapter; unsupported types are reported instead of coerced.
- [x] Render supported `text`, `number`, and `file` controls based on backend schema.
- [x] Support file inputs with configured extension and byte-size constraints.
- [x] Validate required fields and values before submission.
- [x] Serialize JSON `inputs` and multipart file parts exactly for the confirmed API.
- [x] Show validation and server errors in accessible inline/toast UI.

### Mission 04 — Execution lifecycle

**Status: QUEUEING AND HISTORY IMPLEMENTED; POLLING/CAPTCHA BLOCKED.**

Acceptance criteria:

- [x] Start execution using `POST /api/robots/execution/start/` and JSON/multipart payloads.
- [x] Display execution ID and returned status values; known values are Persian labels.
- [x] Confirm that no dedicated status polling endpoint is implemented or assumed.
- [x] Do not poll; refresh history once after a successful `202`.
- [ ] Handle captcha state submission until ownership-checked backend captcha/PATCH contracts exist.
- [ ] Implement status polling only after a backend endpoint is confirmed.
- [x] Never expose uploaded file content or credentials in logs/persistence.
- [x] Stop polling is satisfied by intentionally implementing no polling.

### Mission 05 — Account, roles, administration

**Status: EXECUTION HISTORY IMPLEMENTED; PROFILE AND ADMINISTRATION REMAIN BACKEND DEPENDENT.**

- [ ] Profile view using current-user endpoint.
- [ ] User/role administration only after backend routes, permissions, and schemas exist.
- [x] Execution history uses `GET /api/robots/execution/` and replaces the list after successful queue responses.
- [ ] No speculative CRUD UI backed by mock requests.

### Mission 06 — Quality and release

**Status: NOT STARTED.**

- [ ] Responsive layouts and keyboard accessibility.
- [ ] Automated unit/component tests for auth, route guard, API client, robot rendering, and forms.
- [ ] Browser-level smoke tests for login and protected routes.
- [ ] Security review of token lifecycle, XSS, CSRF, CORS, and logout.
- [ ] Production environment/deployment instructions and CI checks.

## 6. Commands and verification protocol

Run from the frontend repository root:

```bash
npm ci
npm run lint
npm run build
```

Run tests if a test script is added; record the exact command. For browser tests, record browser/environment and the actual scenarios executed.

For each command, record:

- exact command;
- whether it was executed;
- exit code;
- concise actual output/result;
- if not executed, exact environmental limitation.

Never convert “not run”, “blocked”, or “could not verify” into “passed”. If dependencies/network are unavailable, report that fact and continue with source-level review where possible.

## 7. Definition of done for a mission

A mission is done only when:

1. All acceptance criteria are checked or explicitly marked as blocked/not applicable with a reason.
2. No unrelated changes were introduced.
3. `npm run lint` and `npm run build` results are recorded (or exact blockers documented).
4. Relevant tests are run and their limits stated.
5. `README.md` is updated if setup, architecture, or API contracts changed.
6. This `AGENTS.md` is updated with a dated session entry.
7. A concise final report lists changed files, tests, known issues, and the next requested approval.

## 8. Persistent work log

### Initial documentation baseline — 2026-11-22

- Reviewed the supplied frontend ZIP and backend source ZIP.
- Frontend snapshot includes React 19, TypeScript, Vite/Rolldown, React Router 7, Tailwind, Framer Motion, and ESLint.
- Frontend snapshot contained `src/api` as a regular file whose contents declare themselves to be `src/api/client.ts`; the expected directory/module did not exist in that archive. The developer reports manually creating `src/api/client.ts` in their local working copy. Reconcile against the actual repository before edits.
- Frontend snapshot has the `useAuth()`-before-`AuthProvider` hierarchy bug in `App.tsx`, a route guard that redirects authenticated users back to `/all/robots/`, and a login page that imports `useNavigate` from `react` and navigates regardless of login outcome.
- The supplied `Robots.tsx` uses hard-coded robot and example-form data and a timeout-based fake loading state. It is not connected to the backend.
- Backend snapshot confirms JWT/current-user/robot-list/start-execution paths listed above. Logout GET-with-body, role API absence, robot permission calculation, and execution ownership checks require backend attention.
- No build, lint, browser, or automated test was executed for this documentation baseline.
- Current approved work: document repository and agent workflow. Next engineering task, after the developer confirms the repo contains the latest manual edits: Mission 01 authentication repair and verification. Do not begin Mission 02 until Mission 01 is reviewed and approved.

### Session log template — append a new entry after each work session

```text
### YYYY-MM-DD — <mission/session title>

- Changes:
  - ...
- Commands:
  - `npm run lint` — EXECUTED / NOT RUN; exit code: ...; result: ...
  - `npm run build` — EXECUTED / NOT RUN; exit code: ...; result: ...
- Tests:
  - ...
- Blockers / backend dependencies:
  - ...
- Acceptance criteria updated:
  - ...
- Next approved action:
  - ...
```

### 2026-11-29 — JWT refresh persistence and request-loop fix

- Changes:
  - Centralized authenticated request handling in `src/api/client.ts`; concurrent `401` responses share one refresh request, rotated access and refresh tokens are persisted before retry, requests retry at most once, and stale refresh responses cannot overwrite or clear a newer session.
  - Consolidated session initialization in `src/contexts/AuthContext.tsx`; removed the second access-token effect that duplicated current-user requests and could trigger another refresh. Login now completes only after current-user retrieval succeeds.
  - Added refresh regression tests in `tests/auth-refresh.test.mjs` and documented refresh behavior in `README.md`.
- Backend contract verified from the live checkout:
  - `POST /api/token/refresh/` uses SimpleJWT's built-in `TokenRefreshView`.
  - `SIMPLE_JWT` enables `ROTATE_REFRESH_TOKENS` and `BLACKLIST_AFTER_ROTATION`; an old refresh token is therefore invalid after a successful rotation.
  - No custom token refresh serializer was found. Concurrent refresh requests with the same old token can explain refresh `401`s; the exact four observed failures cannot be tied to individual requests without their Network initiators/payload history.
- Commands:
  - `node --test tests/auth-refresh.test.mjs` — EXECUTED; exit code: 0; five cases passed, including two concurrent user requests sharing one refresh, rotated-token persistence/use on retry, rejection termination, malformed rotation response handling, and protection of a newer session from late old refresh/retry responses.
  - `npx tsc --noEmit --target es2022 --lib 'es2022,dom,dom.iterable' --module esnext --moduleResolution bundler --strict --skipLibCheck --jsx react-jsx --types vite/client src/api/client.ts src/contexts/AuthContext.tsx` — EXECUTED; exit code: 0; changed authentication files type-check.
  - `npx eslint src/api/client.ts` and `npx eslint src/contexts/AuthContext.tsx --rule 'react-refresh/only-export-components: off'` — EXECUTED; exit code: 0.
  - `npm run build` — EXECUTED; exit code: 2; blocked by existing JSX parse error in `src/pages/Robots.tsx:187` (unclosed `td`).
  - `npm run lint` — EXECUTED; exit code: 1; same existing `Robots.tsx` parse error and `react-refresh/only-export-components` warning for the existing context/hook export shape.
  - `git diff --check` — EXECUTED; exit code: 0.
- Browser verification:
  - ATTEMPTED but NOT VERIFIED: the local Vite page loaded, but the browser's mocked API route was not invoked and the login stayed pending; no browser request counts or successful browser login are claimed. No real backend credentials were available. The five regression tests use mocked HTTP responses; in the concurrency case their counts were 2 initial current-user requests, 1 refresh request, and 2 retries.
- Blockers / backend dependencies:
  - The actual 401 count and request-by-request cause need the browser Network initiators to confirm; source evidence supports stale rotated-token reuse and concurrent refreshes as causes.
  - Full build/lint remain blocked by the unrelated pre-existing `Robots.tsx` syntax error. Backend repository changes present before this task were left untouched.
- Acceptance criteria updated:
  - Refresh rotation persistence, single-flight refresh, current-token retries, once-only retry, and invalid-refresh termination are covered by passing regression tests.
  - Real login and browser Network behavior remain unverified; Mission 01 is not marked complete.
- Next approved action:
  - Verify one real login and refresh cycle in the browser against the backend after the existing `Robots.tsx` build blocker is addressed; do not start a later milestone.

### 2026-11-29 — Robots page compile and protected route

- Changes:
  - Fixed the missing closing table cell in `src/pages/Robots.tsx`, imported the API client, defined/validated the page view model against the backend's `rid`, `name`, `description`, and numeric `can_use` (`0`/`1`) fields, and moved the retryable fetch callback into component scope.
  - Used robot IDs for row lookup rather than assuming IDs are sequential.
  - Adjusted `ApiError.status` in `src/api/client.ts` to a regular field so it complies with the project's `erasableSyntaxOnly` TypeScript option.
  - Added `tests/robots-page-import.test.mjs`, which loads both the Robots page and App through Vite's SSR module loader.
  - Existing uncommitted `src/App.tsx` changes already import Robots and nest it under `ProtectedRoute`; they were inspected, left untouched, and verified in the browser.
- Root cause evidence:
  - Before the fix, Vite/OXC reported `Expected corresponding JSX closing tag for 'td'` at `src/pages/Robots.tsx:205`, pointing to the unclosed `<td>` opened at line 187.
  - After the JSX fix, the shared browser page showed `Invalid robots response`; the live backend returns `can_use` as integer `1`/`0`, not boolean. The adapter now validates and maps that actual contract.
- Commands:
  - `node --test tests/robots-page-import.test.mjs` — EXECUTED; first failed on the Vite JSX parser error, then passed after the fix.
  - `node --test tests/robots-page-import.test.mjs tests/auth-refresh.test.mjs` — EXECUTED; exit code: 0; six tests passed. Vite emitted a non-fatal WebSocket-port-in-use warning when test servers overlapped.
  - `npx tsc --noEmit --target es2022 --lib 'es2022,dom,dom.iterable' --module esnext --moduleResolution bundler --strict --skipLibCheck --jsx react-jsx --allowImportingTsExtensions --types vite/client src/pages/Robots.tsx src/api/client.ts` — EXECUTED; exit code: 0.
  - `npx eslint src/pages/Robots.tsx src/api/client.ts` — EXECUTED; exit code: 0.
  - `npm run build` — EXECUTED; exit code: 2; the Robots module parse/type errors are gone, but the project build remains blocked by the existing `src/pages/Home.tsx:64` click-handler type mismatch.
  - `npm run lint` — EXECUTED; exit code: 1; the remaining failure is `react-refresh/only-export-components` in `src/contexts/AuthContext.tsx`.
  - `git diff --check` — EXECUTED; exit code: 0.
- Browser verification:
  - EXECUTED using the shared browser page at `http://localhost:5173/all/robots/`. After reload, the page rendered the Robots item named `Test` rather than the prior error state. This confirms the nested route and page render in that browser session.
- Blockers:
  - Full build remains blocked by the unrelated Home handler type error; full lint remains blocked by the AuthContext export rule. Neither file was modified in this mission.
  - The existing user modification to `src/App.tsx` is preserved and must not be staged or committed as part of this task.
- Acceptance criteria updated:
  - Robots/App modules compile through Vite, focused page/API typecheck and lint pass, and the protected route renders in the shared browser.
  - Overall project build is not fully green because of the separate Home type error.
- Next approved action:
  - Address the Home type error in a separately approved task if a clean full-project build is required.

### 2026-11-29 — Robot permissions, logout, and frontend version

- Changes:
  - Corrected `/api/robots/manage/` permission mapping to use the authenticated user's `roles_id` and `RobotPermission.robot_id`, including only permissions with `can_execute=True`.
  - Added endpoint tests for an allowed robot, a same-named unrelated role, and a non-executable permission.
  - Added a Persian logout button to the Robots page. It calls `AuthContext.logout()` and navigates to `/`; token clearing remains owned by the auth context/API client.
  - Updated README contract notes for robot permissions and the actual logout-method mismatch.
  - Bumped the frontend from `0.0.5` to `0.1.0` and synchronized both package manifests. The prior lockfile version was `0.0.2`.
- Commands:
  - `python manage.py test robot.tests.RobotsViewPermissionTests --verbosity 2` — EXECUTED; exit code: 0 after the fix; all three endpoint regression tests passed. Before the fix, all three failed for the expected permission-mapping reasons.
  - `npm run build` — EXECUTED; exit code: 2; blocked by the existing `src/pages/Home.tsx:64` click-handler type mismatch.
  - `npm run lint` — EXECUTED; exit code: 1; blocked by the existing `react-refresh/only-export-components` error in `src/contexts/AuthContext.tsx`.
  - `node --test tests/auth-refresh.test.mjs tests/robots-page-import.test.mjs` — EXECUTED; exit code: 0; six tests passed. Output included a non-fatal Vite WebSocket-port-in-use warning and stale Browserslist data warning.
  - Focused `npx tsc` for `src/pages/Robots.tsx` with `--allowImportingTsExtensions` — EXECUTED; exit code: 0.
  - `npx eslint src/pages/Robots.tsx` — EXECUTED; exit code: 0.
  - `git diff --check` — frontend passed; backend reported pre-existing trailing whitespace in the user's modified `robots_manager/settings.py`, which was left untouched.
- Browser verification:
  - EXECUTED at `http://localhost:5173/all/robots/`: before the change, no `خروج` button was present; after the change, the control appeared.
  - Clicking `خروج` navigated to `/`, and both auth token storage keys were absent afterward. Navigating directly back to `/all/robots/` redirected to `/`.
  - The backend logout POST returned HTTP 500 because its current POST handler is a stub. Local logout still completed; server-side token revocation is NOT VERIFIED and remains blocked by the backend contract.
- Blockers:
  - Full build and lint remain blocked by the unrelated Home handler and AuthContext lint issues above.
  - Backend logout revocation remains unavailable through the frontend's POST contract; do not claim server-side revocation.
- Acceptance criteria updated:
  - Permission mapping, exact role association, `can_execute`, local logout, redirect, token clearing, and protected-route behavior were verified.
  - The version increment is one MINOR release (`0.0.5` → `0.1.0`); no extra PATCH bump was applied.
- Next approved action:
  - This scope is complete. Suitable files were committed separately; generated reports/archive/pager output and unrelated backend changes remain untouched. Nothing was pushed.

### 2026-11-29 — Dynamic robot forms, execution queueing, and history

- Changes:
  - Added typed robot form, robot, and execution DTOs plus guarded runtime response parsing.
  - Added `getExecutions()` and JSON/multipart `startRobotExecution()` methods to the centralized API client.
  - Added pure dynamic-form validation and the Persian `RobotExecutionForm` component.
  - Replaced the fake Robots catalogue/modal with live API-backed catalogue and independent execution-history loading states.
  - Refreshed history after successful queue acceptance and left the modal open with a toast on submission errors.
  - Documented JSON/multipart execution and owner-scoped history contracts; no captcha or polling UI was added.
- Commands:
  - `npm ci` — EXECUTED in isolated worktree; exit code: 0; 254 packages installed.
  - `node --test tests/robot-execution-api.test.mjs` — EXECUTED; exit code: 0 after implementation; 5 API contract cases passed.
  - `node --test tests/robot-execution-form.test.mjs` — EXECUTED; exit code: 0; 4 validation cases passed.
  - `node --test tests/robots-page-import.test.mjs tests/auth-refresh.test.mjs` — EXECUTED; exit code: 0; 7 tests passed.
  - `npx eslint src/components/form-input.tsx src/components/robot-form-validation.ts src/components/robot-execution-form.tsx` — EXECUTED; exit code: 0.
  - `npx eslint src/pages/Robots.tsx` — EXECUTED; exit code: 0.
- Browser verification:
  - EXECUTED with Playwright browser mocks at `http://127.0.0.1:5175/all/robots/`.
  - Verified live protected rendering with text/number/file, empty-form, and locked robot mock schemas.
  - Verified required-field validation, empty-form queueing, queued-not-completed toast wording, modal close, and disabled locked execution.
  - A React setState-in-render console warning appeared from the existing ToastContainer/Toast interaction; it was recorded and not modified in this scope.
- Blockers / backend dependencies:
  - Real backend credential login and live multipart/captcha behavior remain unverified.
  - Polling and captcha/PATCH UI remain blocked by ownership-contract review and missing dedicated status contract.
  - Full build/lint will be verified in Task 5 and existing unrelated blockers will be reported separately.
- Acceptance criteria updated:
  - Mission 03 dynamic forms are implemented and focused tests pass.
  - Mission 04 queueing and history are implemented; polling/captcha remain unimplemented.
  - Mission 05 execution-history slice is implemented; profile/admin work remains blocked.
- Next approved action:
  - Complete full verification, backend contract tests, final review, and individual commits before branch finish.

### 2026-11-29 — Final dynamic execution verification

- Changes:
  - Finalized verification evidence for the dynamic robot forms, execution queueing, and history mission.
- Commands:
  - `node --test tests/robot-execution-api.test.mjs tests/robot-execution-form.test.mjs tests/auth-refresh.test.mjs tests/robots-page-import.test.mjs` — EXECUTED; exit code: 0; 16 tests passed.
  - `npm run build` — EXECUTED; exit code: 2; blocked by the existing `src/pages/Home.tsx:64` button/form event-handler type mismatch.
  - `npm run lint` — EXECUTED; exit code: 1; blocked by the existing `src/contexts/AuthContext.tsx:161` fast-refresh export rule.
  - Targeted ESLint for `src/api/robot-types.ts`, `src/api/client.ts`, the three form components, and `src/pages/Robots.tsx` — EXECUTED; exit code: 0.
  - Backend execution tests — NOT VERIFIED; `python manage.py test ...` exited 1 because the local Python environment has no `rest_framework` module.
  - Browser smoke — EXECUTED with mock APIs at `http://127.0.0.1:5175/all/robots/`; protected render, locked row, empty form, validation, queued toast, and modal close were observed.
- Blockers:
  - The build and full lint are blocked by unrelated existing source issues listed above.
  - Live backend credentials and Django `djangorestframework` environment remain unavailable for live/backend verification.
- Acceptance criteria updated:
  - Full focused frontend suite passes and all mission files are committed separately on `feature/dynamic-robot-forms-history`.
  - Browser verification is limited to safe API mocks; real login/multipart/captcha remain unverified.
