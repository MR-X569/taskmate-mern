# TaskMate V2 (MERN Multi-User Task Management Platform)

TaskMate V2 is a secure, multi-user personal task management platform built with **MongoDB**, **Express 5**, **React 19**, **Vite 6**, **Tailwind CSS v4**, and **Node.js**.

---

## Features

- **Authentication & Sessions**
  - Sign up with Full Name, Email, Mobile Number, Password, and Confirm Password (`bcryptjs` password hashing).
  - Email/password login and logout using **HttpOnly, SameSite=Lax** JWT cookies (`Secure` in production).
  - Real **Google Identity Services** (`Continue with Google`) integration with backend `google-auth-library` ID token verification (validates audience, issuer, and verified email; blocks unsafe auto-linking to local password accounts).
  - Rate limiting on `/api/auth/*` endpoints.
- **Multi-User Task Isolation**
  - Every task is scoped to its authenticated owner (`Task.user`).
  - Users can never read, update, delete, or count another user's tasks.
  - Owner identity is always derived from the verified JWT session, never from request payloads.
- **Simplified Task Workflow (`Pending` / `Completed`)**
  - New tasks automatically start as `Pending`.
  - Users can mark tasks `Completed` or reopen them back to `Pending` with one click.
  - Automatic idempotent startup migration safely converts any legacy `In Progress` records to `Pending`.
- **Search, Filters & Dashboard**
  - Live case-insensitive search across title, description, and category (debounced with stale-response protection).
  - Filters for Status (`All`, `Pending`, `Completed`), Priority (`Low`, `Medium`, `High`), Category (`Study`, `Work`, `Personal`, `Projects`), Sort (default: `Recently created`), and a **Clear filters** control.
  - Custom TaskMate logo and authenticated user profile in the sidebar.
- **Profile, Reminders & Notifications**
  - Update full name, mobile number, timezone, profile picture URL, and change password.
  - Configurable task deadline reminders (enable/disable, timing before due date, explicit SMS consent).
  - Duplicate-free reminder scheduling (`Reminder` unique index) that skips completed tasks.
  - Configurable SMS provider abstraction (`mock` for local development, `twilio` REST API for live SMS).
  - Notification history page with unread badge count, mark-read, and mark-all-read actions.

---

## Project Structure

```text
taskmate-release/
├── client/                  # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── public/
│   │   └── taskmate-logo.png
│   └── src/
│       ├── components/      # BrandLogo, GoogleSignInButton, Header, Sidebar, StatsGrid, TaskModal, TaskSection
│       ├── context/         # AuthContext (session via HttpOnly cookie)
│       ├── pages/           # LoginPage, RegisterPage, ProfilePage, NotificationsPage
│       ├── services/        # Axios API client (taskApi.js)
│       ├── App.jsx
│       └── main.jsx
├── server/                  # Express 5 + Mongoose 9 backend
│   ├── config/              # MongoDB connection
│   ├── controllers/         # auth, profile, task, stats, notification, reminder
│   ├── middleware/          # auth, error sanitization, 404
│   ├── migrations/          # Legacy 'In Progress' -> 'Pending' migration
│   ├── models/              # User, Task, Reminder, Notification
│   ├── routes/              # REST routers
│   ├── services/            # reminder scheduler & SMS provider abstraction
│   ├── test/                # Isolated multi-user & security test suite
│   ├── utils/               # JWT, cookie, password/email/mobile/timezone validators
│   ├── .env.example
│   ├── app.js
│   └── server.js
└── docs/testing/            # API testing report & Postman collection
```

---

## Prerequisites

- **Node.js** v18+
- **MongoDB Community Server** running locally on `127.0.0.1:27017`

---

## Installation & Local Run

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env   # PowerShell: Copy-Item .env.example .env
npm start              # Listens on http://127.0.0.1:5000
```

### 2. Frontend (`client/`)

```bash
cd client
npm install
npm run dev            # Listens on http://127.0.0.1:5173 (proxies /api -> 127.0.0.1:5000)
```

---

## Environment Variables (`server/.env.example`)

| Variable | Description | Default / Example |
| :--- | :--- | :--- |
| `NODE_ENV` | Runtime mode (`development` or `production`) | `development` |
| `PORT` | Backend port | `5000` |
| `HOST` | Bind address | `127.0.0.1` |
| `MONGODB_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/taskmate` |
| `CLIENT_ORIGIN` | Allowed CORS origins (comma-separated) | `http://localhost:5173,http://127.0.0.1:5173` |
| `JWT_SECRET` | Strong random secret (required in production) | *(generate 32+ chars)* |
| `JWT_EXPIRES_IN` | Session JWT expiry | `7d` |
| `GOOGLE_CLIENT_ID` | Google OAuth 2.0 Web Client ID (optional) | *(blank disables Google button)* |
| `SMS_PROVIDER` | `mock` (dev simulation) or `twilio` (live SMS) | `mock` |
| `REMINDER_POLL_INTERVAL_MS` | Background reminder poll interval | `60000` |
| `TWILIO_ACCOUNT_SID` | Twilio Account SID (required for live SMS) | *(blank)* |
| `TWILIO_AUTH_TOKEN` | Twilio Auth Token (required for live SMS) | *(blank)* |
| `TWILIO_FROM_NUMBER` | Twilio sender phone number in E.164 format | *(blank)* |

---

## Google OAuth Setup

1. Open **Google Cloud Console** → *APIs & Services* → *Credentials*.
2. Configure the **OAuth consent screen**.
3. Create an **OAuth 2.0 Client ID** of type **Web application**.
4. Add Authorized JavaScript origins: `http://localhost:5173` and `http://127.0.0.1:5173`.
5. Copy the Client ID into `GOOGLE_CLIENT_ID` in `server/.env` and restart the backend.

---

## Twilio SMS Setup (Optional)

1. Create a Twilio account and obtain an SMS-capable phone number.
2. Set `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, and `TWILIO_FROM_NUMBER` in `server/.env`.
3. Restart the backend. Users must enable reminders **and** check SMS consent in their Profile to receive SMS messages. When `SMS_PROVIDER=mock`, notifications are recorded with `deliveryStatus: "simulated"` and no real SMS is sent.

---

## Testing

```bash
cd server
npm run check   # Syntax check all server files
npm test        # Runs isolated DB suite (auth, isolation, status, filters, profile, reminders, security)

cd ../client
npm run build   # Verifies Vite production build
```

---

## License

MIT — see [LICENSE](LICENSE).
