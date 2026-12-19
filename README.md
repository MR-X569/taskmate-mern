# TaskMate (MERN)

TaskMate is a local, single-user personal task management application built with the MERN stack (**MongoDB**, **Express 5**, **React 19**, **Vite 6**, **Node.js**). It allows users to create, organize, prioritize, search, filter, sort, update, and delete daily tasks with live MongoDB-backed dashboard statistics.

---

## Project Structure

```text
taskmate-mern/
├── client/                  # React 19 + Vite + Tailwind CSS v4 frontend
│   ├── src/
│   │   ├── components/      # Header, Sidebar, StatsGrid, TaskModal, TaskSection
│   │   ├── services/        # Axios API client (taskApi.js)
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js       # Proxies /api -> http://127.0.0.1:5000
├── server/                  # Express 5 + Mongoose 9 backend
│   ├── config/              # MongoDB connection (database.js)
│   ├── controllers/         # Task CRUD & $facet stats controllers
│   ├── middleware/          # Error sanitization & 404 handlers
│   ├── models/              # Mongoose Task schema & validation
│   ├── routes/              # /api/tasks router
│   ├── test/                # White-box & security regression tests (node:test)
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js            # Bound explicitly to 127.0.0.1:5000
├── docs/
│   └── testing/
│       ├── API_TESTING_REPORT.md
│       └── TaskMate_API_Testing.postman_collection.json
├── .gitignore
├── LICENSE
└── README.md
```

---

## Prerequisites

- **Node.js** (v18+ recommended; uses built-in `node:test` runner)
- **MongoDB Community Server** running locally on `127.0.0.1:27017`

---

## Local Setup & Run

### 1. Backend (`server/`)

```bash
cd server
npm install
cp .env.example .env   # On Windows PowerShell: Copy-Item .env.example .env
npm start              # Listens on http://127.0.0.1:5000
```

Environment variables (`server/.env.example`):

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/taskmate
CLIENT_ORIGIN=http://localhost:5173
```

### 2. Frontend (`client/`)

```bash
cd client
npm install
npm run dev            # Vite dev server on http://localhost:5173 (proxies /api to 127.0.0.1:5000)
```

Production build:

```bash
cd client
npm run build
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service and MongoDB connection status |
| `GET` | `/api/tasks/stats` | Aggregated counts (`total`, `pending`, `inProgress`, `completed`, `overdue`) |
| `POST` | `/api/tasks` | Create a new task |
| `GET` | `/api/tasks` | List tasks (`?search=`, `?status=`, `?priority=`, `?sort=`) |
| `GET` | `/api/tasks/:id` | Get a single task by ObjectId |
| `PUT` | `/api/tasks/:id` | Update allowlisted task fields by ObjectId |
| `DELETE` | `/api/tasks/:id` | Delete a task by ObjectId |

Valid enums:
- `priority`: `Low`, `Medium`, `High`
- `status`: `Pending`, `In Progress`, `Completed`
- `category`: `Study`, `Work`, `Personal`, `Projects`
- `sort`: `dueDate`, `dueDate:asc`, `dueDate:desc`, `createdAt`

---

## Security Hardening

- Allowlisted task fields (`title`, `description`, `priority`, `status`, `category`, `dueDate`) on `POST` and `PUT`; updates use `$set`.
- Rejects MongoDB operator keys (`$`-prefixed) and dotted keys with `400 Bad Request`.
- Rejects client-supplied `_id` on `POST /api/tasks` with `400 Bad Request`.
- Rejects repeated or non-string query parameters (`search`, `status`, `priority`, `sort`) with `400 Bad Request`.
- Enforces `maxlength` validation on `title` (`100` chars) and `description` (`2000` chars).
- Disables `X-Powered-By` header, sanitizes JSON syntax/cast/payload-size/404/500 error responses, and restricts CORS to `http://localhost:5173` and `http://127.0.0.1:5173`.
- Escapes regex metacharacters in `search` queries and caps JSON bodies at `100kb`.
- Binds Express explicitly to `127.0.0.1` for local-only development.

---

## Testing

### Backend Static Check & Automated Suite (18 tests)

Uses an isolated temporary MongoDB database (`taskmate_test_<pid>_<timestamp>`) and drops it automatically on completion:

```bash
cd server
npm run check
npm test
```

### API Black-Box Testing & Postman Collection

- Import [TaskMate_API_Testing.postman_collection.json](docs/testing/TaskMate_API_Testing.postman_collection.json) into Postman.
- See [API_TESTING_REPORT.md](docs/testing/API_TESTING_REPORT.md) for the full test matrix, security findings, and verification notes.

---

## License

MIT License — see [LICENSE](LICENSE).
