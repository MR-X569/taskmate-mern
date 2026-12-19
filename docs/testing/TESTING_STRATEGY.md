# TaskMate V2 — Testing Strategy

## Test Pyramid

1. **Static Syntax & Supply Chain Checks**
   - `npm run check` (`node --check` on every server module)
   - `npm audit` on both `server/` and `client/`
   - Regex secret scan across tracked files
   - Dead code / deprecated reference scan (`In Progress`, `twilio`, `sms`, `mobileNumber`, `Alex Johnson`, `innerHTML`)
2. **Automated Integration & Security Suite (`server/test/tasks.test.js`)**
   - Uses Node.js built-in `node:test` and `node:assert/strict`.
   - Spins up the real Express app on an ephemeral port (`127.0.0.1:0`).
   - Connects to an **isolated temporary MongoDB database** (`taskmate_v2_test_<pid>_<timestamp>`) and drops it automatically on exit — never touches user data in `taskmate`.
3. **Frontend Production Build**
   - `npm run build` (`vite build`) verifies module resolution, Tailwind compilation, JSX, and bundling.
4. **Live Black-Box HTTP Testing**
   - Tests the running Vite proxy (`http://127.0.0.1:5173/api/*`) -> Express (`http://127.0.0.1:5000`) -> MongoDB (`127.0.0.1:27017/taskmate`).
   - Verifies auth enforcement, Google OAuth config & invalid token rejection, HttpOnly cookies, CRUD, and cleans up all test records afterward.
