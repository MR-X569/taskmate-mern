# TaskMate V2 — Authentication Flow

## Session Strategy

TaskMate V2 issues signed JWT tokens (`issuer: 'taskmate-api'`, `audience: 'taskmate-client'`, default expiry `7d`) stored in an **HttpOnly, SameSite=Lax** cookie (`taskmate_token`). The cookie sets `Secure: true` automatically when `NODE_ENV === 'production'`. Passwords and tokens are never stored in browser `localStorage`.

For API/automated test clients, `requireAuth` also accepts an `Authorization: Bearer <token>` header when no cookie is present.

---

## 1. Local Registration (`POST /api/auth/register`)

1. Rejects `$`-prefixed or dotted keys in `req.body`.
2. Validates `fullName` (2–100 chars), `email` format, password strength (8–128 chars, uppercase + lowercase + digit), and `password === confirmPassword`.
3. Checks for duplicate email (`409 Conflict`).
4. Hashes password with `bcryptjs` (10 rounds) and stores only `passwordHash`.
5. Creates `User` with `authProvider: 'local'` (`googleId` omitted so MongoDB's sparse unique index skips local accounts).
6. Signs JWT, sets HttpOnly cookie, and returns safe user JSON (`passwordHash` excluded).

## 2. Local Login (`POST /api/auth/login`)

1. Validates email and password presence.
2. Fetches user with `+passwordHash` projection.
3. Verifies password with `bcrypt.compare`. Returns generic `401 Invalid email or password` for unknown email or wrong password (prevents account enumeration).
4. Signs JWT, sets HttpOnly cookie, and returns safe user JSON.

## 3. Google Sign-In (`POST /api/auth/google`)

1. Frontend fetches `GOOGLE_CLIENT_ID` dynamically from `GET /api/auth/config` and renders Google Identity Services (`Continue with Google`).
2. Browser receives a signed Google ID token and posts `{ idToken }` to `POST /api/auth/google`.
3. Backend verifies the token with `google-auth-library` (`OAuth2Client.verifyIdToken`), checking:
   - Signature against Google's public keys.
   - `audience === GOOGLE_CLIENT_ID`.
   - `issuer` is `accounts.google.com` or `https://accounts.google.com`.
   - `email_verified === true`.
4. Looks up existing user by `googleId` (`sub`).
5. If no `googleId` match exists, checks if an account already uses that email:
   - **If a local password account exists:** returns `409 Conflict` to prevent account takeover via unsafe auto-linking.
   - **Otherwise:** creates a new user with `authProvider: 'google'` and `googleId: payload.sub`.
6. Signs TaskMate JWT, sets HttpOnly cookie, and returns safe user JSON.

## 4. Logout (`POST /api/auth/logout`)

Clears the `taskmate_token` cookie with matching `httpOnly`, `secure`, `sameSite`, and `path` attributes.

## 5. Multi-User Authorization

Every protected route uses `requireAuth`, which verifies the JWT, loads the `User` document, and sets `req.user`. All `Task`, `Reminder`, `Notification`, `Stats`, and `Profile` queries filter strictly by `req.user._id` — never by client-supplied user IDs.
