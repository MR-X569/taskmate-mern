# TaskMate V2 — System Architecture

## Overview

TaskMate V2 is a multi-user MERN task management platform designed for local/self-hosted deployment. Each authenticated user manages their own isolated set of tasks, profile settings, and in-app deadline reminders.

```mermaid
flowchart LR
  Browser["React 19 + Vite SPA (127.0.0.1:5173)"] -->|"/api/* (HttpOnly JWT cookie)"| Proxy["Vite Dev Proxy"]
  Proxy --> Express["Express 5 API (127.0.0.1:5000)"]
  Browser -->|"Google Identity Services"| Google["Google OAuth 2.0"]
  Google -->|"ID Token"| Browser
  Express -->|"verifyIdToken"| Google
  Express --> AuthMW["JWT Auth Middleware"]
  AuthMW --> Controllers["Auth / Profile / Task / Stats / Reminder / Notification Controllers"]
  Controllers --> Mongoose["Mongoose 9 ODM"]
  Mongoose --> MongoDB["MongoDB 9.0 (127.0.0.1:27017/taskmate)"]
  Scheduler["In-App Reminder Scheduler"] --> Mongoose
```

## Layer Responsibilities

| Layer | Location | Responsibility |
| :--- | :--- | :--- |
| **Presentation (SPA)** | `client/src/` | Routing, auth context, dashboard UI, search/filter controls, task modal, profile & notifications views |
| **API Client** | `client/src/services/taskApi.js` | Axios instance (`baseURL: '/api'`, `withCredentials: true`) with typed endpoint wrappers |
| **HTTP & Security** | `server/app.js` | `helmet`, `cors` (allowlist + credentials), `cookie-parser`, `express.json({ limit: '100kb' })`, `morgan`, error & 404 handlers |
| **Auth Middleware** | `server/middleware/auth.middleware.js` | Verifies HttpOnly cookie (or Bearer token), validates issuer/audience/expiry, attaches `req.user` |
| **Business Logic** | `server/controllers/` | Input validation, user-scoped MongoDB queries, stats aggregation, password hashing, Google token verification |
| **Background Service** | `server/services/reminder.service.js` | Periodic poll generating in-app `Notification` records from due `Reminder` records without duplicates |
| **Persistence** | `server/models/` + MongoDB | `User`, `Task`, `Reminder`, `Notification` collections with schema validation and compound indexes |
