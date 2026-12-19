# TaskMate V2 — REST API Documentation

**Base URL (local):** `http://127.0.0.1:5000/api` (proxied via Vite at `http://127.0.0.1:5173/api`)  
**Authentication:** HttpOnly cookie `taskmate_token` (or `Authorization: Bearer <jwt>`)  
**Content-Type:** `application/json` (max body size: `100kb`)

---

## Health & Auth Config

| Method | Endpoint | Auth | Description | Success | Errors |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server & MongoDB connectivity status | `200 { status, database }` | `503` if DB disconnected |
| `GET` | `/api/auth/config` | Public | Google Sign-In enabled flag & Web Client ID | `200 { googleEnabled, googleClientId }` | — |

## Authentication (`/api/auth`)

Rate limit: 30 requests / 15 minutes per IP on `/register`, `/login`, and `/google` (skipped when `NODE_ENV=test`).

| Method | Endpoint | Auth | Request Body | Success | Errors |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ fullName, email, password, confirmPassword, timezone? }` | `201 { user, message }` + cookie | `400`, `409`, `429` |
| `POST` | `/api/auth/login` | Public | `{ email, password }` | `200 { user, message }` + cookie | `400`, `401`, `429` |
| `POST` | `/api/auth/google` | Public | `{ idToken }` | `200 { user, message }` + cookie | `400`, `401`, `409`, `429`, `503` |
| `POST` | `/api/auth/logout` | Public | — | `200 { message }` (clears cookie) | — |
| `GET` | `/api/auth/me` | Required | — | `200 { user }` | `401` |

## Profile (`/api/profile`)

| Method | Endpoint | Auth | Request Body | Success | Errors |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `GET` | `/api/profile` | Required | — | `200 { user }` | `401` |
| `PUT` | `/api/profile` | Required | `{ fullName?, profilePicture?, timezone?, remindersEnabled?, reminderMinutesBefore? }` | `200 { user, message }` | `400`, `401` |
| `PUT` | `/api/profile/password` | Required | `{ currentPassword, newPassword, confirmNewPassword }` | `200 { message }` | `400`, `401`, `404` |

## Tasks & Statistics (`/api/tasks`)

All queries are strictly scoped to the authenticated user (`req.user._id`).

| Method | Endpoint | Auth | Params / Body | Success | Errors |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `GET` | `/api/tasks/stats` | Required | — | `200 { total, pending, completed, overdue }` | `401` |
| `GET` | `/api/tasks` | Required | Query: `search`, `status`, `priority`, `category`, `sort` (unknown/repeated keys rejected) | `200 Task[]` | `400`, `401` |
| `POST` | `/api/tasks` | Required | `{ title, description?, priority?, category?, dueDate? }` (always starts `Pending`; rejects `_id`, `user`, `status !== 'Pending'`) | `201 Task` | `400`, `401` |
| `GET` | `/api/tasks/:id` | Required | Path: ObjectId `id` | `200 Task` | `400`, `401`, `404` |
| `PUT` | `/api/tasks/:id` | Required | `{ title?, description?, priority?, status?, category?, dueDate? }` (uses `$set`; rejects `$` / `.` keys) | `200 Task` | `400`, `401`, `404` |
| `DELETE` | `/api/tasks/:id` | Required | Path: ObjectId `id` (cancels pending reminders) | `200 { message }` | `400`, `401`, `404` |

Allowed query/enum values:
- `status`: `Pending`, `Completed`
- `priority`: `Low`, `Medium`, `High`
- `category`: `Study`, `Work`, `Personal`, `Projects`
- `sort`: `createdAt` (default), `dueDate`, `dueDate:asc`, `dueDate:desc`

## Notifications & Reminders

| Method | Endpoint | Auth | Params | Success | Errors |
| :--- | :--- | :---: | :--- | :--- | :--- |
| `GET` | `/api/notifications` | Required | — | `200 { notifications, unreadCount }` | `401` |
| `PATCH` | `/api/notifications/read-all` | Required | — | `200 { message }` | `401` |
| `PATCH` | `/api/notifications/:id/read` | Required | Path: ObjectId `id` | `200 { notification }` | `400`, `401`, `404` |
| `GET` | `/api/reminders` | Required | — | `200 { reminders }` | `401` |
| `POST` | `/api/reminders/process` | Required | — | `200 { summary: { checked, sent, cancelled } }` | `401` |
