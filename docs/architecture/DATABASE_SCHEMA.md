# TaskMate V2 — Database Schema

**Database:** `taskmate` (`mongodb://127.0.0.1:27017/taskmate`)  
**ODM:** Mongoose 9

---

## 1. `users` Collection (`server/models/user.model.js`)

| Field | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `fullName` | `String` | required, trim, min 2, max 100 | Display name |
| `email` | `String` | required, unique, lowercase, trim, max 160 | Unique account identifier |
| `passwordHash` | `String` | default `null`, `select: false` | `bcryptjs` hash (local accounts only) |
| `profilePicture` | `String` | trim, max 500, default `""` | Optional avatar URL (Google or HTTP/HTTPS) |
| `authProvider` | `String` | enum `['local', 'google']`, default `'local'` | Authentication origin |
| `googleId` | `String` | `default: undefined`, sparse unique, `select: false` | Google `sub` claim (omitted for local users) |
| `timezone` | `String` | trim, max 64, default `'UTC'` | Used when formatting reminder due dates |
| `remindersEnabled` | `Boolean` | default `false` | Opt-in in-app reminders |
| `reminderMinutesBefore` | `Number` | enum `[15, 30, 60, 180, 1440]`, default `60` | Lead time before due date |
| `createdAt` / `updatedAt` | `Date` | timestamps | Managed by Mongoose |

---

## 2. `tasks` Collection (`server/models/task.model.js`)

| Field | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `user` | `ObjectId` | ref `User`, required, indexed | Strict task owner |
| `title` | `String` | required, trim, max 100 | Task title |
| `description` | `String` | trim, max 2000, default `""` | Optional notes |
| `priority` | `String` | enum `['Low', 'Medium', 'High']`, default `'Medium'` | Task priority |
| `status` | `String` | enum `['Pending', 'Completed']`, default `'Pending'` | New tasks always start `Pending` |
| `category` | `String` | enum `['Study', 'Work', 'Personal', 'Projects']`, default `'Personal'` | Category |
| `dueDate` | `Date` | default `null` | Optional deadline |
| `completedAt` | `Date` | default `null` | Set when marked `Completed`, cleared on reopen |
| `createdAt` / `updatedAt` | `Date` | timestamps | Managed by Mongoose |

**Indexes:** `{ user: 1 }`, `{ user: 1, status: 1, dueDate: 1 }`, `{ user: 1, createdAt: -1 }`

---

## 3. `reminders` Collection (`server/models/reminder.model.js`)

| Field | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `user` | `ObjectId` | ref `User`, required, indexed | Owner |
| `task` | `ObjectId` | ref `Task`, required, indexed | Associated task |
| `dueDateSnapshot` | `Date` | required | Due date used to calculate `scheduledFor` |
| `remindBeforeMinutes` | `Number` | enum `[15, 30, 60, 180, 1440]`, required | Timing setting |
| `scheduledFor` | `Date` | required, indexed | Trigger timestamp |
| `status` | `String` | enum `['pending', 'sent', 'cancelled']`, default `'pending'` | Lifecycle state |
| `sentAt` | `Date` | default `null` | Timestamp when notification was created |

**Unique Index:** `{ user: 1, task: 1, dueDateSnapshot: 1, remindBeforeMinutes: 1 }` (prevents duplicates).

---

## 4. `notifications` Collection (`server/models/notification.model.js`)

| Field | Type | Constraints | Notes |
| :--- | :--- | :--- | :--- |
| `user` | `ObjectId` | ref `User`, required, indexed | Recipient |
| `task` | `ObjectId` | ref `Task`, default `null` | Related task |
| `type` | `String` | enum `['task_reminder', 'system']`, default `'task_reminder'` | Notification type |
| `title` | `String` | required, trim, max 140 | Short heading |
| `message` | `String` | required, trim, max 500 | Reminder message |
| `read` | `Boolean` | default `false`, indexed | Read state |
| `readAt` | `Date` | default `null` | Timestamp when marked read |
| `createdAt` / `updatedAt` | `Date` | timestamps | Managed by Mongoose |

**Indexes:** `{ user: 1, createdAt: -1 }`
