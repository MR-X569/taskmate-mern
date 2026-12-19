# TaskMate — Security Remediation Log

| ID | Issue | Root Cause | Remediation | Regression Test | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **F-01** | MongoDB operator injection on `PUT /api/tasks/:id` | `req.body` passed directly to `findByIdAndUpdate` | Added `buildTaskPayload()` allowlisting fields, rejecting `$`/`.` keys (`400`), wrapping updates in `{ $set: payload }` | `server/test/tasks.test.js` (`security regressions`) | Verified Fixed |
| **F-02** | Client-supplied `_id` accepted on `POST /api/tasks` | `req.body` passed directly to `Task.create` | Rejects `_id` and `user` keys with `400` | `server/test/tasks.test.js` (`security regressions`, `multi-user isolation`) | Verified Fixed |
| **F-03** | Repeated `search` param returned `500` | `search?.trim()` called on array value | Validate `search`, `status`, `priority`, `category`, `sort` are strings (`400`) | `server/test/tasks.test.js` (`search, filters...`) | Verified Fixed |
| **F-04** | Unbounded `description` length | Missing schema `maxlength` | Added `maxlength: [2000, ...]` in `task.model.js` and `maxLength={2000}` in `TaskModal.jsx` | `server/test/tasks.test.js` (`security regressions`) | Verified Fixed |
| **F-05** | Header & error info disclosure | Default Express header; raw parser/cast/404 messages | Disabled `X-Powered-By`, added `helmet`, sanitized `error.middleware.js` and `notFound.middleware.js` | `server/test/tasks.test.js` (`health endpoint`, `security regressions`) | Verified Fixed |
| **F-08** | Backend bound to all interfaces (`::`) | `app.listen(port)` omitted host | Bound explicitly to `process.env.HOST \|\| '127.0.0.1'` | Live `Get-NetTCPConnection` check | Verified Fixed |
| **SEC-01** | Unknown/bracketed query params ignored (`200`) | No allowlist on `req.query` keys | Added `ALLOWED_QUERY_PARAMS` check returning `400` | `server/test/tasks.test.js` (`?status[$ne]=Pending`, `?foo=bar`) | Verified Fixed |
| **IDX-01** | Second local user registration failed (`409`) | Sparse unique index on `googleId` still indexes explicit `null` | Changed `googleId` default from `null` to `undefined` in `user.model.js` | `server/test/tasks.test.js` (`multi-user isolation`) | Verified Fixed |
| **F-09** | `innerHTML = ''` used in `GoogleSignInButton.jsx` | Clearing container before GIS render | Replaced with `containerRef.current.replaceChildren()` | Static scan + `vite build` | Verified Fixed |
