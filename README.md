# TaskMate V2

TaskMate V2 is a secure, multi-user full-stack task management platform built with the MERN stack (**MongoDB**, **Express 5**, **React 19**, **Vite 6**, **Tailwind CSS v4**, **Node.js**).

---

## 1. Project Overview

TaskMate helps individuals organize, prioritize, track, and complete their daily work inside isolated, authenticated personal accounts. Each user gets a private workspace with live dashboard statistics, instant search and filtering, deadline tracking, and opt-in in-app deadline reminders.

## 2. Problem Statement

Simple to-do apps often lack multi-user isolation, secure session handling, reliable search/filtering, and clear auditability. TaskMate V2 solves this with strict per-user MongoDB authorization, HttpOnly JWT cookie sessions, Google OAuth 2.0 verification, input/query allowlisting, and automated regression testing.

## 3. Key Features

- **Email/Password & Google Sign-In:** Register/login with `bcryptjs` hashing or `Continue with Google` verified server-side via `google-auth-library`.
- **Secure Sessions & Protected Routes:** Signed JWTs stored in HttpOnly, `SameSite=Lax` cookies (`Secure` in production), auth rate limiting, and React Router protected routes.
- **Multi-User Task Isolation:** Every task, reminder, notification, and statistic is scoped strictly to `req.user._id`.
- **Streamlined Task Workflow (`Pending` / `Completed`):** New tasks always start as `Pending`; mark tasks `Completed` or reopen to `Pending` in one click. Legacy `In Progress` records migrate safely to `Pending` on startup.
- **Search, Filters & Sorting:** Case-insensitive debounced search (title, description, category) with stale-response protection; filters for Status, Priority, Category; default sort `Recently created`; one-click **Clear filters**.
- **Dashboard Statistics:** Live user-specific counts (`Total`, `Pending`, `Completed`, `Overdue`), upcoming deadlines, and overdue tasks.
- **Profile Management:** Edit full name, timezone, avatar URL, and change password (for local accounts).
- **In-App Reminders & Notifications:** Opt-in deadline reminders with configurable lead time, duplicate prevention via unique MongoDB index, automatic cancellation when tasks complete, unread badge counter, and mark-read / mark-all-read actions. *(SMS/Twilio functionality has been deliberately removed.)*

## 4. Screenshots

<img width="2523" height="1255" alt="Screenshot 2026-12-19 213550" src="https://github.com/user-attachments/assets/04c20a54-8b07-4e1c-89f7-c87bc45bb532" />




## 5. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite 6, Tailwind CSS v4, Axios, React Router 7, Lucide React, Google Identity Services |
| **Backend** | Node.js, Express 5, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, `google-auth-library`, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `morgan` |
| **Database** | MongoDB Community Server 9.0 |
| **Testing** | Node.js built-in `node:test` + `node:assert/strict` (isolated temp DB), live HTTP black-box testing |

## 6. System Architecture

See [docs/architecture/SYSTEM_ARCHITECTURE.md](docs/architecture/SYSTEM_ARCHITECTURE.md) for the component diagram and layer breakdown.

## 7. Project Directory Structure

```text
taskmate-mern/
├── client/                  # React 19 + Vite + Tailwind CSS v4 SPA
│   ├── public/
│   │   └── taskmate-logo.png
│   └── src/
│       ├── components/      # BrandLogo, GoogleSignInButton, Header, Sidebar, StatsGrid, TaskModal, TaskSection
│       ├── context/         # AuthContext
│       ├── pages/           # LoginPage, RegisterPage, ProfilePage, NotificationsPage
│       ├── services/        # taskApi.js (Axios client)
│       ├── App.jsx
│       └── main.jsx
├── server/                  # Express 5 + Mongoose 9 REST API
│   ├── config/              # database.js
│   ├── controllers/         # auth, profile, task, stats, notification, reminder
│   ├── middleware/          # auth, error, notFound
│   ├── migrations/          # migrateStatus.js
│   ├── models/              # User, Task, Reminder, Notification
│   ├── routes/              # REST routers
│   ├── services/            # reminder.service.js
│   ├── test/                # tasks.test.js
│   ├── utils/               # auth.utils.js
│   ├── .env.example
│   ├── app.js
│   └── server.js
├── docs/
│   ├── api/API_DOCUMENTATION.md
│   ├── architecture/
│   │   ├── AUTHENTICATION_FLOW.md
│   │   ├── DATABASE_SCHEMA.md
│   │   └── SYSTEM_ARCHITECTURE.md
│   ├── security/
│   │   ├── SECURITY_AUDIT_REPORT.md
│   │   └── SECURITY_REMEDIATION_LOG.md
│   └── testing/
│       ├── API_TESTING_REPORT.md
│       ├── TEST_RESULTS.md
│       ├── TESTING_STRATEGY.md
│       └── TaskMate_API_Testing.postman_collection.json
├── .gitignore
├── LICENSE
└── README.md
```

## 8. Database Design

See [docs/architecture/DATABASE_SCHEMA.md](docs/architecture/DATABASE_SCHEMA.md) for full collection schemas, validation rules, and indexes (`users`, `tasks`, `reminders`, `notifications`).

## 9. Authentication Architecture

See [docs/architecture/AUTHENTICATION_FLOW.md](docs/architecture/AUTHENTICATION_FLOW.md) for the HttpOnly JWT cookie flow, password hashing, Google ID token verification, and safe account-linking policy.

## 10. Google OAuth Setup

1. Open **Google Cloud Console** → *APIs & Services* → *Credentials*.
2. Configure the **OAuth consent screen**.
3. Create an **OAuth 2.0 Client ID** of type **Web application** (do **not** use an API Key).
4. Add Authorized JavaScript origins: `http://localhost:5173` and `http://127.0.0.1:5173`.
5. Copy the Client ID (`*.apps.googleusercontent.com`) into `GOOGLE_CLIENT_ID` inside `server/.env` and restart the backend.

## 11. Installation Instructions

```bash
git clone https://github.com/MR-X569/taskmate-mern.git
cd taskmate-mern

# Backend dependencies
cd server && npm install

# Frontend dependencies
cd ../client && npm install
```

## 12. Environment Variable Configuration

Copy `server/.env.example` to `server/.env` and configure:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` or `production` | `development` |
| `PORT` | Backend listening port | `5000` |
| `HOST` | Backend bind address | `127.0.0.1` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/taskmate` |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:5173,http://127.0.0.1:5173` |
| `JWT_SECRET` | Strong random secret (required in production, 32+ chars) | *(keep private)* |
| `JWT_EXPIRES_IN` | Session token lifetime | `7d` |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID (optional) | `*.apps.googleusercontent.com` |
| `REMINDER_POLL_INTERVAL_MS` | In-app reminder scheduler interval (ms) | `60000` |

## 13. MongoDB Setup

Install and start MongoDB Community Server locally on `127.0.0.1:27017` (bound to localhost only). TaskMate creates the `taskmate` database and indexes automatically on first startup.

## 14. Backend Startup

```bash
cd server
npm start       # Starts on http://127.0.0.1:5000
# or: npm run dev
```

## 15. Frontend Startup

```bash
cd client
npm run dev     # Starts Vite on http://127.0.0.1:5173 (proxies /api -> 127.0.0.1:5000)
```

## 16. API Documentation

See [docs/api/API_DOCUMENTATION.md](docs/api/API_DOCUMENTATION.md) for complete endpoint tables, authentication requirements, request parameters, responses, and error codes.

## 17. Testing Instructions

```bash
# Backend syntax check & isolated automated test suite
cd server
npm run check
npm test

# Frontend production build
cd ../client
npm run build
```

See [docs/testing/TESTING_STRATEGY.md](docs/testing/TESTING_STRATEGY.md) and [docs/testing/TEST_RESULTS.md](docs/testing/TEST_RESULTS.md) for detailed results.

## 18. Security Features

- `helmet` HTTP security headers and `X-Powered-By` disabled.
- `bcryptjs` password hashing (10 rounds); `passwordHash` and `googleId` excluded from API responses.
- HttpOnly `SameSite=Lax` JWT cookies (`Secure` in production) with `issuer`/`audience`/`exp` checks.
- Auth endpoint rate limiting (`30 req / 15 min`).
- Strict field allowlisting on `POST`/`PUT`, `$set` updates, rejection of `$`/`.` keys, `_id`, `user`, and unknown/repeated query parameters.
- Regex escaping in search, `100kb` JSON body limit, sanitized error responses without stack traces.
- Server bound explicitly to `127.0.0.1` for local development.

Full audit & remediation history: [SECURITY_AUDIT_REPORT.md](docs/security/SECURITY_AUDIT_REPORT.md) and [SECURITY_REMEDIATION_LOG.md](docs/security/SECURITY_REMEDIATION_LOG.md).

## 19. Known Limitations

- Local development runs over HTTP (HTTPS required in production for `Secure` cookies).
- Stateless JWTs remain valid until expiry (`7d`) if copied before logout.
- No server-side pagination on `GET /api/tasks`.
- Local password accounts do not auto-link to Google Sign-In (intentional security control against account takeover).

## 20. Future Improvements

- Add server-side pagination on `GET /api/tasks`.
- Add refresh tokens / server-side token revocation list.
- Add automated Playwright E2E browser tests and CI workflow (GitHub Actions).
- Add email/password reset flow via verified transactional email.

## 21. License

MIT License — see [LICENSE](LICENSE).
