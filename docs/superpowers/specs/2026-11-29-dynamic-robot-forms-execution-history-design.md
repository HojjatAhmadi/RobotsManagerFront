# Dynamic Robot Forms, Execution, and History Design

## Status

Design approved in conversation; awaiting review of this written specification before planning or implementation.

## Goal and scope

Make the authenticated `/all/robots/` dashboard render each robot's backend-defined input form, submit executions using the existing authenticated API client, and show the signed-in user's execution history. Preserve the existing Persian RTL presentation, authentication, logout, and protected-route behavior.

This is a frontend-only feature. The backend already exposes the required form schema, execution-start, and user-scoped history contracts; no backend changes are planned. No polling, captcha workflow, status mutation, or visual redesign is included.

## Confirmed backend contracts

### Robot form schema

`GET /api/robots/manage/` returns robot objects including `rid`, `name`, `description`, `forms`, and `can_use`. Each serialized form includes its identifier `name`, display `label`, `type`, `description`, `required`, and applicable constraints: `max_length`, `min_value`, `max_value`, `allowed_extensions`, and `max_file_size`.

The backend supports exactly `text`, `number`, and `file`. The model has no options or default-value fields. `Form.name` is the input key expected by execution validation.

### Starting an execution

`POST /api/robots/execution/start/` requires `rid` and accepts optional `inputs`. JSON requests use an object for `inputs`. When uploading files, submit multipart data with `rid`, `inputs` encoded as a JSON string, and each file under its `Form.name`. The backend validates submitted values against the robot's stored form schema and responds with HTTP 202 when the execution is queued.

The response contains execution data, including its identifier, robot ID, inputs, current status, timestamps, and console log. HTTP 202 confirms acceptance/queueing only; it does not mean the robot has completed.

### Execution history

`GET /api/robots/execution/` returns the authenticated user's executions, newest first, with a default limit of 50. The serializer provides `id`, `robot` (numeric robot ID), `inputs`, `status`, `queued_at`, `started_at`, `finished_at`, and `console_log`. The backend filters by the authenticated user. Known statuses are `pending`, `captcha`, `queued`, `running`, `finished`, `failed`, and `cancelled`.

## Proposed frontend structure

1. **Central API client (`src/api/client.ts`)**
   - Add typed methods to list executions and start one.
   - Reuse the current authenticated transport and its refresh/retry behavior.
   - Send JSON when there are no files. For file submissions, build `FormData` with a JSON-string `inputs` part and named file parts; do not set multipart `Content-Type` manually.
   - Normalize backend error shapes, including validation errors under `inputs`, so the UI can report useful feedback.
   - Validate/normalize response data at the API boundary rather than trusting untyped payloads.

2. **Dynamic form component**
   - Add a focused component that receives the selected robot's form schema, submission state, and an async submit callback.
   - Reuse `FormInput` and its existing styling. Extend its optional props only as needed for numeric bounds, accepted file extensions, and the backend's byte-based file-size limit; retain compatibility with existing login/contact inputs.
   - Render labels and descriptions, and mirror backend constraints for required values, text length, numeric range, file extension, and file size. Backend validation remains authoritative.
   - Convert non-empty numeric input to a finite JSON number. Omit optional empty fields; keep file fields out of the JSON `inputs` object and provide selected files separately, keyed by `Form.name`.
   - If `forms` is empty, show a clear Persian no-input message and keep the execution button enabled.
   - If the API returns an unknown field type, show a clear field-specific unsupported-type warning and disable submission rather than guessing how to render it.

3. **Robots dashboard (`src/pages/Robots.tsx`)**
   - Keep catalogue, selected robot/modal, execution submission, and execution-history orchestration at the page level.
   - Load robots and execution history independently, with explicit loading, empty, error, and retry states. Do not let one request's failure hide the other section.
   - Prevent duplicate submissions while a request is in flight. On HTTP 202, show Persian feedback that explicitly states the request was queued and is not yet complete, close the modal, and refresh history once.
   - Map history's robot ID to the loaded catalogue name; show a robot-ID fallback when no catalogue match exists. Display the returned execution ID, status, queued time, and console log when present. Translate known status values for readability while preserving unknown values.
   - Do not poll: the available contract supports a list request, and the requirement is to refresh after a successful queue response.

## Data flow and validation

1. The dashboard fetches the robot catalogue and user-scoped history through the shared client.
2. The selected robot's `forms` array drives the form fields; no robot-specific field definitions are hardcoded.
3. The form validates required and supported constraints, then submits values and files to the page callback.
4. The page calls the API client's start method. A 202 response is treated as queued, not finished.
5. After queue acceptance, the page displays the queued confirmation and refreshes the execution list.

Client validation mirrors the backend to improve feedback, but the backend remains the authorization and validation authority. The interface continues to respect `can_use` for whether the user may start a robot; the backend independently enforces execute permission.

## Error and lifecycle behavior

- API errors, schema errors, and validation failures are shown through the existing notification/error patterns; they are not silently converted to success.
- A rejected start request keeps the modal open and re-enables submission.
- A queued response closes the modal and refreshes history. The history list's own failure state remains visible if that refresh fails.
- Logout, token persistence, refresh coordination, and route protection are unchanged.
- No token, credential, or uploaded file content is logged or placed in browser storage.

## Testing and verification

- Add focused tests for dynamic schema validation, including required text/number/file values, numeric and text constraints, file extension/size, empty forms, and unsupported types.
- Add API-client tests for the history endpoint, JSON execution payload, multipart payload, authenticated transport, response parsing, and backend validation errors.
- Keep and run existing auth-refresh and Robots module-import tests.
- Run backend execution tests covering owner-scoped history and multipart validation; backend code is not expected to change.
- Run frontend TypeScript/build, ESLint, and relevant Node tests. Record existing failures separately and do not claim they pass.
- Perform browser verification only if an authenticated browser session or safe API mocks are available; report it as unperformed otherwise.

## Versioning and delivery

This is one feature release: update frontend `package.json` and `package-lock.json` from `0.1.0` to `0.2.0`, without an additional patch bump. Update directly related README and persistent work-log documentation to reflect the implemented contract and verification results.

Commit each mission-related changed file separately with explicit staging and a `feat:` message, preserve unrelated pre-existing files in both repositories, and do not push.
