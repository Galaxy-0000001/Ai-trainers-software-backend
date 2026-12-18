# AI Trainers — Backend API

Node.js + Express + MySQL API for the AI Trainer dashboard.

## Quick start

```bash
npm install
cp .env.example .env        # then fill in the values (already filled locally)
npm run db:migrate          # applies new files in database/migrations (safe to run again)
npm run admin:create -- "Admin Name" admin@example.com "StrongPassword"
npm run dev                 # http://localhost:5000/api
```

> **Hostinger:** remote connections are blocked by default. In hPanel → Databases →
> **Remote MySQL**, add the IP of the machine that runs this API (or `%` for any IP).

## Folder structure

```
database/migrations/       Numbered SQL files: 001 = tables, 002 = status, leads, ...
scripts/                   migrate.js, createAdmin.js
src/
  server.js                Starts the app (checks the DB connection first)
  app.js                   Express setup: security, CORS, JSON, routes, errors
  routes.js                Every API route in one place
  config/                  env.js (reads .env), db.js (MySQL pool + transactions)
  middleware/              authenticate, authorize, validate, errorHandler
  utils/                   AppError, crypto (password encryption), validators, constants
  modules/<feature>/
    *.routes.js            URL -> middleware -> controller
    *.schema.js            What a valid request body looks like (zod)
    *.controller.js        Reads the request, calls the service, sends the response
    *.service.js           Business rules
    *.repository.js        SQL only
```

A request goes: **routes → validate → controller → service → repository → MySQL**.
To add a feature, copy one module folder and follow the same pattern.

## Database

| Table | Holds |
|---|---|
| `admins` | Admin logins (bcrypt-hashed passwords) |
| `trainers` | ID, name, email, phone, type (tasker / reviewer / both), **status**, referral name, LinkedIn ID, description, optional 1 & 2 |
| `trainer_platform_accounts` | Greenlite and Hirepower email + password, one row per platform |
| `payments` | Greenlite withdrawal (amount, date) → received in bank (amount, date) → commission (paid?, amount, date) |
| `projects` | Project name, platform, status, tasks completed, paid tasks, amount received |
| `leads` | Name, email, phone, LinkedIn. `converted_trainer_id` points to the trainer it became |
| `schema_migrations` | Which migration files have been applied |

Every child table links to `trainers.id` and is deleted with the trainer (a converted lead is kept, unlinked).

Trainer statuses, in order: `greenlite_verified`, `project_assigned`, `project_assigned_no_tasks`,
`work_assigned`, `task_done` (at least one task done), `offboarded`, `inactive`.

### Changing the database

Add a new numbered file such as `003_add_something.sql` and run `npm run db:migrate`.
Each file runs once and is recorded in `schema_migrations`. **Never edit a file that has already run.**

Platform passwords are **encrypted** (AES-256-GCM) with `ENCRYPTION_KEY`, because the admin
needs to see them and trainers log in with the Greenlite one. **Never change
`ENCRYPTION_KEY` once data exists**, or the saved passwords can't be read.

## API

All routes except login need `Authorization: Bearer <token>`.

| Method | Route | Who |
|---|---|---|
| POST | `/api/auth/admin/login` | anyone |
| POST | `/api/auth/trainer/login` (Greenlite email + password) | anyone |
| GET | `/api/auth/me` | logged in |
| GET / POST | `/api/trainers` (`?search=&status=`) | admin |
| GET | `/api/trainers/:trainerId` | admin, or that trainer |
| PUT / DELETE | `/api/trainers/:trainerId` | admin |
| GET | `/api/trainers/:trainerId/payments` (history + totals) | admin, or that trainer |
| POST | `/api/trainers/:trainerId/payments` | admin |
| PUT / DELETE | `/api/trainers/:trainerId/payments/:paymentId` | admin |
| PATCH | `/api/trainers/:trainerId/payments/:paymentId/commission` | admin |
| GET | `/api/trainers/:trainerId/projects` | admin, or that trainer |
| POST | `/api/trainers/:trainerId/projects` | admin |
| PUT / DELETE | `/api/trainers/:trainerId/projects/:projectId` | admin |
| PATCH | `/api/trainers/:trainerId/projects/:projectId/progress` | admin, or that trainer (**increase only**) |
| GET / POST | `/api/leads` (`?search=&status=open\|converted`) | admin |
| GET / PUT / DELETE | `/api/leads/:leadId` | admin |
| POST | `/api/leads/:leadId/convert` (body = full trainer form) | admin |
| GET | `/api/dashboard` (all dashboard numbers and chart data) | admin |

Validation errors return `400` with `{ message, fields: { fieldName: "error" } }`.
