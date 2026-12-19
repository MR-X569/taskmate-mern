# TaskMate V2 — Security Audit Report

**Audit Date:** 2026-12-19  
**Application Version / Branch:** TaskMate V2 (`feature/taskmate-v2`, built on `3c37d38`)  
**Scope:** Express 5 / Mongoose 9 backend (`server/`), React 19 / Vite 6 frontend (`client/`), MongoDB schema/isolation, dependencies, and tracked Git history  
**Environment:** Local Windows 11 (`127.0.0.1:5000` API, `127.0.0.1:5173` SPA, MongoDB `9.0.9` on `127.0.0.1:27017`)  
**Tools Actually Used:** Manual source review, Node.js `node:test` integration & security suite, live HTTP black-box tests, `npm audit` (server & client), Git regex secret scan, `node --check`.  
**Tools Not Installed / Not Run:** `semgrep`, `gitleaks`, `eslint`, OWASP ZAP baseline scan, `newman`/Postman CLI, automated browser click-through (DevTools remote debugging unavailable).

> *Disclaimer:* This audit documents technical findings and controls verified in the local environment. It is not a formal OWASP certification or third-party penetration test.

---

## 1. OWASP Top 10 (2025) & Web Application Categories Assessed

| Category | Status | Notes / Evidence |
| :--- | :---: | :--- |
| **A01 Broken Access Control** | Tested & Mitigated | Every task, stats, reminder, notification, and profile endpoint enforces `requireAuth` and scopes queries strictly by `req.user._id`. Cross-user `GET`/`PUT`/`DELETE`/notification/reminder access verified rejected (`404` or empty list). |
| **A02 Security Misconfiguration** | Tested & Mitigated | `helmet` headers enabled, `X-Powered-By` disabled, CORS allowlisted with `credentials: true`, server bound explicitly to `127.0.0.1`, JSON body capped at `100kb`. |
| **A03 Software Supply Chain Failures** | Tested & Passed | `npm audit` reported `0` vulnerabilities across both `server/` and `client/`. Lockfiles committed (`package-lock.json`). |
| **A04 Cryptographic Failures** | Tested & Mitigated | Passwords hashed with `bcryptjs` (10 rounds). `passwordHash` and `googleId` set `select: false`. JWT uses `issuer`/`audience`/`exp`. Production requires `JWT_SECRET` (min 16 chars; 32+ recommended). Local dev runs over HTTP (`Secure` cookie flag activates when `NODE_ENV=production`). |
| **A05 Injection** | Tested & Mitigated | Allowlisted body fields on `POST`/`PUT`; keys starting with `$` or containing `.` rejected (`400`). Updates wrapped in `$set`. Unknown/bracketed query keys (`?status[$ne]=Pending`) rejected (`400`). Regex metacharacters escaped in `search`. |
| **A06 Insecure Design** | Tested & Mitigated | New tasks forced to `Pending`. Client cannot supply `_id` or `user`. Unsafe Google-to-local auto-linking blocked (`409`). |
| **A07 Authentication Failures** | Tested & Mitigated | HttpOnly `SameSite=Lax` cookies, generic `401 Invalid email or password`, rate limiting (`30 req / 15 min` on `/api/auth/*`), `google-auth-library` verifies ID token signature, audience, issuer, and `email_verified`. |
| **A08 Software & Data Integrity Failures** | Partially Mitigated | Lockfiles present; CSRF relies on `SameSite=Lax` + JSON `Content-Type` + CORS allowlist (no dedicated CSRF token implemented — residual risk noted below). |
| **A09 Security Logging & Alerting Failures** | Informational | `morgan` logs HTTP requests; no centralized SIEM/security-event alerting in local single-instance deployment. |
| **A10 Mishandling of Exceptional Conditions** | Tested & Mitigated | Centralized `errorHandler` sanitizes JSON syntax errors, cast errors, payload-too-large (`413`), `404`, and `500` errors without leaking stack traces or DB internals. |

## 2. OWASP API Security Top 10 (2023) Assessment

| API Category | Status | Evidence |
| :--- | :---: | :--- |
| **API1 Broken Object Level Authorization (BOLA)** | Tested & Passed | Cross-user `GET`/`PUT`/`DELETE /api/tasks/:id`, `PATCH /api/notifications/:id/read`, `GET /api/reminders`, `GET /api/profile` verified isolated. |
| **API2 Broken Authentication** | Tested & Passed | Missing, invalid, and expired JWTs return `401`. Invalid Google ID tokens return `401`. |
| **API3 Broken Object Property Level Authorization** | Tested & Passed | Strict field allowlisting on `POST`/`PUT /api/tasks` and `PUT /api/profile`; `passwordHash` & `googleId` never returned. |
| **API4 Unrestricted Resource Consumption** | Mitigated | `100kb` JSON limit, `maxlength` on `title` (`100`) & `description` (`2000`), auth rate limit (`30/15m`), query limit `100` on notifications/reminders. No pagination on `GET /api/tasks` (accepted residual risk for local scope). |
| **API5 Broken Function Level Authorization** | Not Applicable | Single-role platform (no admin endpoints exist). |
| **API6 Unrestricted Access to Sensitive Business Flows** | Mitigated | Auth endpoints rate-limited; SMS/paid external messaging completely removed. |
| **API7 Server-Side Request Forgery (SSRF)** | Not Applicable | Server makes no outbound HTTP requests to user-supplied URLs. (`profilePicture` URL is only rendered client-side and restricted to `http(s)://`.) |
| **API8 Security Misconfiguration** | Tested & Passed | `helmet`, `X-Powered-By` disabled, CORS allowlist, `127.0.0.1` binding, `.env` never exposed over HTTP. |
| **API9 Improper Inventory Management** | Tested & Passed | Only active v2 endpoints mounted; SMS/Twilio routes and service removed. |
| **API10 Unsafe Consumption of APIs** | Tested & Mitigated | Only external API is Google token verification via official `google-auth-library` with explicit `audience`, `issuer`, and `email_verified` checks. |

---

## 3. Additional Findings & Residual Risks

| ID | Severity | Status | Summary |
| :--- | :---: | :---: | :--- |
| **F-01** | Medium | **Mitigated** | `PUT /api/tasks/:id` previously accepted `$unset`. Fixed with field allowlisting, `$`/`.` rejection, and `$set` wrapper. |
| **F-02** | Low | **Mitigated** | `POST /api/tasks` previously accepted client `_id`. Fixed (`400`). |
| **F-03** | Low | **Mitigated** | Repeated `search` query param previously returned `500`. Fixed (`400`). |
| **F-04** | Low | **Mitigated** | `description` had no `maxlength`. Added `maxlength: 2000`. |
| **F-05** | Low | **Mitigated** | `X-Powered-By` and raw parser/cast/404 details sanitized. |
| **F-08** | Informational | **Mitigated** | Server bound explicitly to `127.0.0.1`. |
| **SEC-01** | Informational | **Mitigated** | Unknown/bracketed query keys (`?status[$ne]=Pending`) now return `400` via `ALLOWED_QUERY_PARAMS`. |
| **F-09** | Informational | **Mitigated** | `GoogleSignInButton.jsx` replaced `innerHTML = ''` with `replaceChildren()`. |
| **R-01** | Low | Accepted Residual Risk | Local development uses HTTP (`Secure` cookie flag requires HTTPS / `NODE_ENV=production`). |
| **R-02** | Low | Accepted Residual Risk | No dedicated CSRF token (mitigated by `SameSite=Lax`, CORS allowlist, and JSON-only API). |
| **R-03** | Informational | Accepted Residual Risk | JWTs are stateless until expiry (`7d`); logout clears the browser cookie but does not maintain a server-side revocation list. |
| **R-04** | Informational | Accepted Residual Risk | No pagination on `GET /api/tasks` and no global rate limiter on task CRUD endpoints (single-instance local deployment). |
| **R-05** | Informational | Accepted Residual Risk | Existing local password accounts cannot link to Google automatically (intentional to prevent account takeover). |
