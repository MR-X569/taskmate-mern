# TaskMate API Black-Box Testing Report

**Assessment:** Software Developer Intern Technical Assessment — Frigga Cloud Labs  
**Executed At:** `2026-12-18T21:01:14.234Z`  
**Target Base URL:** `http://127.0.0.1:5000`  
**Database:** `taskmate` (`mongodb://127.0.0.1:27017/taskmate`)  
**Collection File:** [TaskMate_API_Testing.postman_collection.json](./TaskMate_API_Testing.postman_collection.json)  

---

## 1. Executive Summary

A total of **61** black-box API, validation, and safe local security tests were executed against the live TaskMate Express backend running on `http://127.0.0.1:5000`, backed by MongoDB Community Server `9.0.9`.

| Metric | Count |
| :--- | :---: |
| **Total Tests Executed** | **61** |
| **Passed** | **55** |
| **Failed** | **6** |
| **Functional / Validation / CRUD Tests** | 49 / 49 Passed |
| **Safe Local Security Tests** | 6 / 12 Passed (6 findings documented below) |

All **49 functional, query, statistics, validation, and error-handling tests passed**. The **6 failed checks** are all in the security/hardening suite (`SEC-01`, `SEC-02`, `SEC-04`, `SEC-05`, `SEC-08`, `SEC-09`), representing genuine, verified input-handling and hardening gaps—none of them are fabricated or theoretical.

> **Important Note on Test Execution Tooling:** `newman` and the Postman CLI are not installed in this environment. The official Postman Collection v2.1 JSON (`TaskMate_API_Testing.postman_collection.json`) was created for direct import into Postman Desktop/Runner, and all 61 assertions were executed directly against the live HTTP server via Node.js `fetch` with real database verification in `mongosh`.

---

## 2. Environment & Phase 1 Inspection Summary

| Item | Verified Value |
| :--- | :--- |
| **Git Branch** | `code0/c-users-mrx-code0-plans-taskmate-mongodb-backend` (no branch switch, commit, reset, or push performed) |
| **Pre-existing Working Tree Changes** | `server/test/tasks.test.js` modified (preserved untouched); `.code0/`, `client/`, `venv/` untracked |
| **Frontend Folder (`client/`)** | **Incomplete / untracked on this branch.** Contains `dist/`, `.vite/`, `node_modules/`, and only one source file (`client/src/services/taskApi.js`); no `client/package.json` or React component/page sources on this branch. |
| **Backend Process** | Already running: `node.exe server.js` (PID `6704`), listening on port `5000` (interface `::`) |
| **MongoDB Service** | `MongoDB` Windows service `Running` (`Automatic`, `NT AUTHORITY\NetworkService`), bound to `127.0.0.1:27017` |
| **Database Config** | `PORT=5000`, `MONGODB_URI=mongodb://127.0.0.1:27017/taskmate` (from `server/.env`) |
| **Baseline DB State** | `taskmate.tasks` existed with `0` documents before testing |

### REST API Endpoint Inventory (from source code)

| Method | Endpoint | Handler | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | inline (`server/app.js`) | API & MongoDB connection health check |
| `GET` | `/api/tasks/stats` | `getTaskStats` | Aggregated counts (`total`, `pending`, `inProgress`, `completed`, `overdue`) |
| `POST` | `/api/tasks` | `createTask` | Create a new task |
| `GET` | `/api/tasks` | `getTasks` | List tasks with optional `search`, `status`, `priority`, `sort` |
| `GET` | `/api/tasks/:id` | `getTaskById` | Retrieve a single task by ObjectId |
| `PUT` | `/api/tasks/:id` | `updateTask` | Update an existing task by ObjectId |
| `DELETE` | `/api/tasks/:id` | `deleteTask` | Delete a task by ObjectId |

---

## 3. Complete Test Case Table

| Test ID | Endpoint | Method | Test Scenario | Expected Result | Actual Result | Pass/Fail |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| `TC-01` | `/api/health` | `GET` | Verify API health and MongoDB connection status | 200 { status: "ok", database: "taskmate" } | 200 {"status":"ok","database":"taskmate"} | **PASS** |
| `TC-02` | `/api/tasks` | `POST` | Create task with required title only; verify defaults and timestamps | 201 with default description="", priority="Medium", status="Pending", category="Personal", dueDate=null | 201 {"title":"__pm_bbtest_1797627672625_minimal","description":"","priority":"Medium","status":"Pending","category":"Personal","dueDate":null,"_id":"6b259f1850988728ad03e779","crea… | **PASS** |
| `TC-03` | `/api/tasks` | `POST` | Create task with all fields and surrounding whitespace in title | 201 with trimmed title and exact field values | 201 title="__pm_bbtest_1797627672625_full_task" priority="High" status="In Progress" | **PASS** |
| `TC-04` | `/api/tasks` | `POST` | Create overdue Pending task (dueDate 2020-01-01) | 201 with dueDate 2020-01-01 | 201 id=6b259f1850988728ad03e77b | **PASS** |
| `TC-05` | `/api/tasks` | `POST` | Create Completed task with past dueDate (must not count as overdue) | 201 with status="Completed" | 201 id=6b259f1850988728ad03e77c | **PASS** |
| `TC-06` | `/api/tasks` | `POST` | Create future Low/Study task (dueDate 2030-06-15) | 201 with priority="Low", category="Study" | 201 id=6b259f1850988728ad03e77d | **PASS** |
| `TC-07` | `/api/tasks` | `GET` | Get all tasks and verify created records appear in array | 200 array containing all 5 test tasks | 200 count=5 hasAll=true | **PASS** |
| `TC-08` | `/api/tasks/:id` | `GET` | Get individual task by valid ObjectId | 200 matching _id=6b259f1850988728ad03e77a | 200 _id=6b259f1850988728ad03e77a title="__pm_bbtest_1797627672625_full_task" | **PASS** |
| `TC-09` | `/api/tasks/:id` | `PUT` | Update task fields and verify updated document is returned | 200 with updated title, description, priority, status, category, dueDate | 200 title="__pm_bbtest_1797627672625_minimal_updated" status="In Progress" priority="Low" | **PASS** |
| `TC-10` | `/api/tasks/:id` | `PUT` | Empty update payload {} leaves task fields unchanged | 200 with description still "Updated description" | 200 description="Updated description" | **PASS** |
| `TC-11` | `/api/tasks/stats` | `GET` | Verify dashboard statistics match actual DB records (null & completed past due not overdue) | 200 { total: 5, pending: 2, inProgress: 2, completed: 1, overdue: 1 } | 200 {"total":5,"pending":2,"inProgress":2,"completed":1,"overdue":1} | **PASS** |
| `TC-12` | `/api/tasks/:id` | `DELETE` | Delete an existing task by valid ObjectId | 200 { message: "Task deleted successfully" } | 200 {"message":"Task deleted successfully"} | **PASS** |
| `TC-13` | `/api/tasks/:id` | `GET` | Confirm deleted task is no longer retrievable | 404 { message: "Task not found" } | 404 {"message":"Task not found"} | **PASS** |
| `TC-14` | `/api/tasks?search=...` | `GET` | Case-insensitive search by title | 200 containing taskFull (6b259f1850988728ad03e77a) | 200 count=1 | **PASS** |
| `TC-15` | `/api/tasks?search=...` | `GET` | Case-insensitive search by description | 200 with 1 match (6b259f1850988728ad03e77a) | 200 count=1 | **PASS** |
| `TC-16` | `/api/tasks?search=projects` | `GET` | Case-insensitive search by category | 200 containing task with category="Projects" | 200 count=1 | **PASS** |
| `TC-17` | `/api/tasks?search=<none>` | `GET` | Search returning no matching records | 200 [] | 200 [] | **PASS** |
| `TC-18` | `/api/tasks?status=Pending` | `GET` | Filter tasks by status "Pending" | 200 with 2 tasks, all status="Pending" | 200 count=2 | **PASS** |
| `TC-19` | `/api/tasks?status=In Progress` | `GET` | Filter tasks by status "In Progress" | 200 with 2 tasks, all status="In Progress" | 200 count=2 | **PASS** |
| `TC-20` | `/api/tasks?status=Completed` | `GET` | Filter tasks by status "Completed" | 200 with 1 tasks, all status="Completed" | 200 count=1 | **PASS** |
| `TC-21` | `/api/tasks?priority=High` | `GET` | Filter tasks by priority "High" | 200 with 2 tasks, all priority="High" | 200 count=2 | **PASS** |
| `TC-22` | `/api/tasks?priority=Low` | `GET` | Filter tasks by priority "Low" | 200 with 2 tasks, all priority="Low" | 200 count=2 | **PASS** |
| `TC-23` | `/api/tasks?status=...&priority=...&search=...` | `GET` | Combine status filter, priority filter, and search query | 200 with 1 match (6b259f1850988728ad03e77a) | 200 count=1 | **PASS** |
| `TC-24` | `/api/tasks?sort=dueDate:asc` | `GET` | Sort tasks by dueDate ascending | 200 sorted ascending by dueDate | 200 dates=["2020-01-01","2020-01-01","2026-12-25","2027-03-10","2030-06-15"] | **PASS** |
| `TC-25` | `/api/tasks?sort=dueDate:desc` | `GET` | Sort tasks by dueDate descending | 200 sorted descending by dueDate | 200 dates=["2030-06-15","2027-03-10","2026-12-25","2020-01-01","2020-01-01"] | **PASS** |
| `TC-26` | `/api/tasks?sort=createdAt` | `GET` | Sort tasks by createdAt descending | 200 sorted descending by createdAt | 200 count=5 desc=true | **PASS** |
| `TC-27` | `/api/tasks?sort=dueDate` | `GET` | Sort alias dueDate matches dueDate:asc | 200 sorted ascending by dueDate | 200 asc=true | **PASS** |
| `TC-28` | `/api/tasks` | `POST` | Missing required title | 400 validation error message | 400 {"message":"Title is required"} | **PASS** |
| `TC-29` | `/api/tasks` | `POST` | Empty string title | 400 validation error message | 400 {"message":"Title is required"} | **PASS** |
| `TC-30` | `/api/tasks` | `POST` | Whitespace-only title | 400 validation error message | 400 {"message":"Title is required"} | **PASS** |
| `TC-31` | `/api/tasks` | `POST` | Invalid priority enum | 400 validation error message | 400 {"message":"Priority must be Low, Medium, or High"} | **PASS** |
| `TC-32` | `/api/tasks` | `POST` | Invalid status enum | 400 validation error message | 400 {"message":"Status must be Pending, In Progress, or Completed"} | **PASS** |
| `TC-33` | `/api/tasks` | `POST` | Invalid category enum | 400 validation error message | 400 {"message":"Category must be Study, Work, Personal, or Projects"} | **PASS** |
| `TC-34` | `/api/tasks` | `POST` | Excessively long title (101 chars) | 400 validation error message | 400 {"message":"Title cannot exceed 100 characters"} | **PASS** |
| `TC-35` | `/api/tasks` | `POST` | Boundary title length (exactly 100 chars) | 201 created with length 100 | 201 length=100 | **PASS** |
| `TC-36` | `/api/tasks` | `POST` | Invalid dueDate format ("not-a-date") | 400 with clear date validation message | 400 {"message":"Cast to date failed for value \"not-a-date\" (type string) at path \"dueDate\" for model \"Task\""} | **PASS** |
| `TC-37` | `/api/tasks` | `POST` | Malformed JSON body | 400 JSON error response | 400 {"message":"Unexpected end of JSON input"} | **PASS** |
| `TC-38` | `/api/tasks/not-a-valid-id` | `GET` | Invalid MongoDB ObjectId on GET | 400 { message: "Invalid task ID" } | 400 {"message":"Invalid task ID"} | **PASS** |
| `TC-39` | `/api/tasks/not-a-valid-id` | `PUT` | Invalid MongoDB ObjectId on PUT | 400 { message: "Invalid task ID" } | 400 {"message":"Invalid task ID"} | **PASS** |
| `TC-40` | `/api/tasks/not-a-valid-id` | `DELETE` | Invalid MongoDB ObjectId on DELETE | 400 { message: "Invalid task ID" } | 400 {"message":"Invalid task ID"} | **PASS** |
| `TC-41` | `/api/tasks/507f1f77bcf86cd799439011` | `GET` | Non-existent valid ObjectId on GET | 404 { message: "Task not found" } | 404 {"message":"Task not found"} | **PASS** |
| `TC-42` | `/api/tasks/507f1f77bcf86cd799439011` | `PUT` | Non-existent valid ObjectId on PUT | 404 { message: "Task not found" } | 404 {"message":"Task not found"} | **PASS** |
| `TC-43` | `/api/tasks/507f1f77bcf86cd799439011` | `DELETE` | Non-existent valid ObjectId on DELETE | 404 { message: "Task not found" } | 404 {"message":"Task not found"} | **PASS** |
| `TC-44` | `/api/tasks?status=Unknown` | `GET` | Invalid status filter query param | 400 with validation message | 400 {"message":"Invalid status filter"} | **PASS** |
| `TC-45` | `/api/tasks?priority=Critical` | `GET` | Invalid priority filter query param | 400 with validation message | 400 {"message":"Invalid priority filter"} | **PASS** |
| `TC-46` | `/api/tasks?sort=invalidField` | `GET` | Invalid sort query param | 400 with validation message | 400 {"message":"Sort must be dueDate, dueDate:asc, dueDate:desc, or createdAt"} | **PASS** |
| `TC-47` | `/api/tasks/:id` | `PUT` | Update with invalid priority enum | 400 validation error | 400 {"message":"Priority must be Low, Medium, or High"} | **PASS** |
| `TC-48` | `/api/tasks/:id` | `PUT` | Update with malformed JSON body | 400 JSON error | 400 {"message":"Unexpected end of JSON input"} | **PASS** |
| `TC-49` | `/api/unknown-route` | `GET` | Unknown API route returns 404 | 404 Route not found message | 404 {"message":"Route not found: GET /api/unknown-route"} | **PASS** |
| `SEC-01` | `/api/tasks?status[$ne]=Pending & search[$ne]=foo` | `GET` | NoSQL operator injection in query parameters | 400 rejected cleanly without 500 or data bypass | status[$ne]: 200 [{"_id":"6b259f1950988728ad03e786","title":"__pm_bbtest_1797627672625_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","description":"",… | **FAIL** |
| `SEC-02` | `/api/tasks?search=foo&search=bar` | `GET` | Repeated query parameters (type confusion / array coercion) | 400 rejected cleanly (no 500 error) | status[]= 400 {"message":"Invalid status filter"} \| search[]= 500 {"message":"search?.trim is not a function"} | **FAIL** |
| `SEC-03` | `/api/tasks?search=(.*)+$[a-z]+` | `GET` | Regex metacharacters / ReDoS pattern escaped safely in search | 200 [] in <500ms | 200 len=0 time=22.85ms | **PASS** |
| `SEC-04` | `/api/tasks/:id` | `PUT` | NoSQL $unset operator and unknown field mass-assignment check | Reject update operators ($unset) and ignore/reject unknown fields | 200 \| after GET: description="" isAdmin=false | **FAIL** |
| `SEC-05` | `/api/tasks` | `POST` | Client-supplied _id and unexpected field (mass assignment) on POST | Server ignores client _id and strips unknown fields | 201 usedCustomId=true hasRole=false returnedId=607f1f77bcf86cd799439099 | **FAIL** |
| `SEC-06` | `/api/tasks` | `POST` | XSS payload storage and response Content-Type handling | Served strictly as application/json; document whether input is sanitized | 201 content-type="application/json; charset=utf-8" storedVerbatim=true | **PASS** |
| `SEC-07` | `/api/tasks` | `POST` | Oversized JSON request body (~120KB > 100KB limit) | 413 Payload Too Large | 413 {"message":"request entity too large"} | **PASS** |
| `SEC-08` | `/api/tasks` | `POST` | Large description (50KB, within 100KB JSON limit — checks schema maxlength) | Report whether description accepts unbounded length up to JSON limit | 201 storedDescLen=51200 | **FAIL** |
| `SEC-09` | `/api/health, /api/tasks, /api/*` | `GET/POST` | Header & error message information disclosure check | No X-Powered-By header; generic error messages without parser/path internals | X-Powered-By="Express" \| JSONErr="{"message":"Unexpected end of JSON input"}" \| 404="{"message":"Route not found: GET /api/nonexistent-reflect-test"}" | **FAIL** |
| `SEC-10` | `/api/health & /api/tasks` | `GET/OPTIONS` | CORS allowlist enforcement (allowed vs disallowed origins & preflight) | ACAO set only for localhost:5173 & 127.0.0.1:5173; absent for evil.example.com | localhost=http://localhost:5173 \| 127.0.0.1=http://127.0.0.1:5173 \| evil=none \| preflightEvil=none | **PASS** |
| `SEC-11` | `/api/tasks, /api/tasks/:id, /api/tasks/stats` | `PATCH/DELETE/POST` | Unsupported HTTP methods are rejected cleanly | 404 or 405 for unsupported methods | PATCH /:id=404 \| DELETE /=404 \| POST /stats=404 | **PASS** |
| `SEC-12` | `/.env, /server/.env, /api/env` | `GET` | Verify .env and environment variables are not exposed over HTTP | 404 with no secret/URI content | /.env=404 \| /server/.env=404 \| /api/env=404 \| /api/../.env=404 | **PASS** |

---

## 4. Database Verification (`mongosh`)

All test records were uniquely prefixed with `__pm_bbtest_1797627672625`. Verification was performed directly against `mongodb://127.0.0.1:27017/taskmate` **before** cleanup:

- **Created records persisted:** `totalDocsInDb: 9`, `testDocsMatchingPrefix: 9` (exact match).
- **Updated record reflected changes (`6b259f1850988728ad03e779`):**
  ```json
  {
    "title": "__pm_bbtest_1797627672625_minimal_updated",
    "description": "Updated description",
    "priority": "Low",
    "status": "In Progress",
    "category": "Work",
    "dueDate": "2027-03-10T00:00:00.000Z"
  }
  ```
- **Deleted record removed (`6b259f1950988728ad03e77e`):** `deletedDocStillExists: false`.
- **Client-supplied `_id` confirmed persisted (`SEC-05`):** `customIdDocExists: true` (`607f1f77bcf86cd799439099`).
- **Statistics matched direct aggregation:**
  - Direct `mongosh` `$facet` aggregation: `{"total":9,"pending":6,"inProgress":2,"completed":1,"overdue":1}`
  - Live API `GET /api/tasks/stats`: `{"total":9,"pending":6,"inProgress":2,"completed":1,"overdue":1}`
- **Cleanup performed:** `deleteMany` strictly on the 9 test `_id` values created during this run → `deletedCount: 9`, `remainingDocsInDb: 0` (baseline restored).

---

## 5. Security Findings

| ID | Finding | Severity | Evidence (Code + Live Test) | Status |
| :--- | :--- | :---: | :--- | :--- |
| **F-01** | **Unfiltered `req.body` accepts MongoDB update operators on `PUT /api/tasks/:id` (`$unset`)** | **Medium** | `server/controllers/task.controller.js` passes `req.body` directly to `Task.findByIdAndUpdate`. Sending `{ "$unset": { "description": "" }, "isAdmin": true }` returned `200` and reset `description` to `""` (`SEC-04`). Unknown field `isAdmin` was stripped by Mongoose strict mode. | Verified (open) |
| **F-02** | **Client-supplied `_id` accepted on `POST /api/tasks` (Mass Assignment)** | **Low** | `createTask` calls `Task.create(req.body)` directly. Sending `{ "_id": "607f1f77bcf86cd799439099", "title": "...", "role": "admin" }` returned `201` and persisted the client-supplied `_id` (`SEC-05`). Unknown field `role` was stripped by Mongoose strict mode. | Verified (open) |
| **F-03** | **Repeated `search` query parameter causes `500 Internal Server Error` (Type Confusion)** | **Low** | `GET /api/tasks?search=foo&search=bar` returns `500 {"message":"search?.trim is not a function"}` (`SEC-02`) because Express parses repeated params into an array and `getTasks` assumes `search` is a string. | Verified (open) |
| **F-04** | **No `maxlength` constraint on `description` field** | **Low** | `server/models/task.model.js` enforces `maxlength: 100` on `title`, but `description` has no upper bound. A 50 KB (`51200` char) description was accepted and stored (`SEC-08`). Only the `100kb` JSON body limit caps it indirectly. | Verified (open) |
| **F-05** | **Minor information disclosure via `X-Powered-By`, raw JSON parser errors, Mongoose cast message, and 404 URL reflection** | **Low** | Responses include `X-Powered-By: Express`. Malformed JSON returns `"Unexpected end of JSON input"` (`TC-37`). Invalid `dueDate` returns `"Cast to date failed for value \"not-a-date\" (type string) at path \"dueDate\" for model \"Task\""` (`TC-36`). 404 reflects `req.method` and `req.originalUrl` (`SEC-09`). | Verified (open) |
| **F-06** | **Unknown/bracketed query parameters (`status[$ne]=Pending`) silently ignored instead of rejected** | **Informational** | Because Express 5 uses the `simple` query parser by default (not `qs`), `?status[$ne]=Pending` did **not** trigger NoSQL injection; however, unknown query keys returned `200` with all records instead of `400` (`SEC-01`). | Verified (not exploitable as injection) |
| **F-07** | **Stored XSS payload returned verbatim in JSON (mitigated on API side by `application/json` Content-Type)** | **Informational** | `<script>alert("xss")</script>` is stored verbatim and returned with `Content-Type: application/json; charset=utf-8` (`SEC-06`). React escapes text nodes by default, so risk depends on the frontend never using `dangerouslySetInnerHTML`. | Verified (API JSON safe; frontend source unavailable on this branch) |
| **F-08** | **Backend bound to all interfaces (`::`:5000) instead of `127.0.0.1`** | **Informational** | `server/server.js` calls `app.listen(port)` without a host argument; `Get-NetTCPConnection` confirmed listening on `::` port `5000`. | Verified (open) |

### Verified Security Controls
- **CORS allowlist (`SEC-10`):** Allows only `http://localhost:5173` and `http://127.0.0.1:5173`; omits `Access-Control-Allow-Origin` for `http://evil.example.com` and its preflight `OPTIONS`.
- **Payload size limit (`SEC-07`):** `express.json({ limit: '100kb' })` rejected a ~120 KB payload with `413 Payload Too Large`.
- **Regex escaping (`SEC-03`):** `search` escapes regex metacharacters before building `$regex`; `(.*)+$[a-z]+` returned `200 []` safely and quickly.
- **HTTP method handling (`SEC-11`):** Unsupported `PATCH /api/tasks/:id`, `DELETE /api/tasks`, and `POST /api/tasks/stats` all returned `404`.
- **No `.env` exposure (`SEC-12`):** `/.env`, `/server/.env`, `/api/env`, and `/api/../.env` returned `404` with no secret leakage.
- **Strict schema mode:** Unknown fields (`isAdmin`, `role`) were stripped by Mongoose on both `POST` and `PUT`.

---

## 6. Bugs Discovered & Recommended Fixes (No Code Modified Yet)

Per assessment restrictions, **no application code was modified**. Recommended fixes pending approval:

1. **Allowlist fields on `POST` and `PUT` (fixes `F-01` & `F-02`):**
   Extract only `{ title, description, priority, status, category, dueDate }` from `req.body` and reject any key starting with `$` or containing `.` with `400 Bad Request`.
2. **Validate query parameter types in `getTasks` (fixes `F-03` & `F-06`):**
   Ensure `search`, `status`, `priority`, and `sort` are strings (`typeof x === 'string'`); return `400` for array/object query params or unexpected keys.
3. **Add `maxlength` to `description` (fixes `F-04`):**
   e.g., `maxlength: [2000, 'Description cannot exceed 2000 characters']` in `server/models/task.model.js`.
4. **Harden headers & error messages (fixes `F-05`):**
   - Call `app.disable('x-powered-by')` in `server/app.js`.
   - In `error.middleware.js`, handle JSON `SyntaxError` (`error.type === 'entity.parse.failed'`) with a generic `"Invalid JSON payload"` message, and format `dueDate` cast errors as `"Invalid due date"` instead of exposing Mongoose internals.
   - Return a generic `"Route not found"` in `notFound.middleware.js`.
5. **Bind Express explicitly to `127.0.0.1` in local dev (fixes `F-08`):**
   `app.listen(port, '127.0.0.1', ...)` if remote LAN access is not needed.
6. **Honor `CLIENT_ORIGIN` env var (minor consistency):**
   `server/.env.example` defines `CLIENT_ORIGIN`, but `server/app.js` hardcodes the two localhost origins.

---

## 7. Verified Findings vs. Untested Assumptions

- **Verified:** All 7 REST endpoints, MongoDB CRUD persistence, `$facet` statistics accuracy, validation boundaries, CORS allowlist, 100 KB payload cap, regex escaping, `$unset` acceptance, client-supplied `_id` acceptance, repeated `search` 500 error, and absence of `.env` exposure.
- **Not Tested / Assumptions:**
  - Frontend UI rendering and XSS safety (full React source is not on this Git branch).
  - Authentication/authorization (none exists in this version of TaskMate).
  - Multi-user concurrency, rate limiting, and HTTPS/TLS (not configured in local dev).
  - Execution via Postman GUI / `newman` (Postman CLI not installed in this environment).

---

## 8. Exact Steps for Final Verification

1. **Import Postman Collection:** Open Postman → *Import* → select [TaskMate_API_Testing.postman_collection.json](./TaskMate_API_Testing.postman_collection.json).
2. **Confirm Server & MongoDB are running:**
   - `Get-Service MongoDB` should show `Running`.
   - `GET http://127.0.0.1:5000/api/health` should return `200 {"status":"ok","database":"taskmate"}`.
3. **Run Collection:** Run folders `1` through `4` in Postman Collection Runner (note: folder `5. Security Tests` intentionally asserts the hardened behaviors so `SEC-01`, `SEC-02`, `SEC-04`, `SEC-05`, `SEC-08` will fail until the fixes in Section 6 are approved and implemented).
4. **Clean up test records:** Delete only documents whose `title` starts with `__pm_bbtest` in MongoDB Compass or `mongosh`.

---

## 9. Post-Hardening Re-Verification Summary

Following implementation of the security hardening fixes (`F-01`, `F-02`, `F-03`, `F-04`, `F-05`, `F-08`) in the clean release worktree (`release/taskmate-final`):

| Check | Result |
| :--- | :--- |
| **Backend static check (`npm run check`)** | Passed (exit code `0`) |
| **Backend automated suite (`npm test`, isolated DB)** | **18 / 18 passed** (13 original + 5 regression tests for `F-01`–`F-05`) |
| **Frontend production build (`npm run build`)** | Passed in `2.15s` (`dist/assets/index-C0b54R_u.css`, `dist/assets/index-L_IgJmaB.js`) |
| **Socket binding (`F-08`)** | Confirmed listening exclusively on `127.0.0.1:5000` |
| **Vite dev proxy (`http://127.0.0.1:5173/api/health`)** | `200 {"status":"ok","database":"taskmate"}` (`X-Powered-By` absent) |
| **Live black-box re-run (61 HTTP tests)** | **60 / 61 passed** (`SEC-02`, `SEC-04`, `SEC-05`, `SEC-08`, `SEC-09` now **PASS**; only `SEC-01` remains **Informational** because Express 5's `simple` query parser ignores unknown `status[$ne]` keys without executing NoSQL operators) |
| **MongoDB cleanup after re-run** | `deletedCount: 7`, `remainingDocsInDb: 0` |

*Note:* All HTTP tests were executed via Node.js `fetch` (not Postman Collection Runner, as `newman`/Postman CLI are not installed in this environment).
