# Hotel PMS — Operations-First Property Management System

A production-structured foundation for an **operations-first internal Hotel Property Management System (PMS)** built for hotel staff (Super Admins, Managers, Receptionists, Housekeepers, and Accountants).

> **Scope note:** This Phase 1 foundation establishes architecture, PostgreSQL/Prisma schema & migrations, JWT + database-backed refresh token authentication, RBAC, audit logging, reusable frontend UI components, protected staff routing, and Docker packaging. Detailed business modules (reservations, room rack, folios) will be built on top of this foundation.

---

## Project Structure

```text
hotel-pms/
  frontend/           # React + Vite + TypeScript + Tailwind CSS staff console
  backend/            # Node.js + Express + TypeScript + Prisma API
  python-service/     # Optional FastAPI service (prepared for future analytics)
  docker-compose.yml  # Container orchestration for backend, frontend, and optional python-service
  .env.example        # Environment variable template (copy to .env, never commit .env)
  README.md
```

---

## Architecture & Tech Stack

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router, Lucide icons
- **Backend:** Node.js, Express 5, TypeScript, Zod, bcryptjs, jsonwebtoken, Helmet, Morgan, express-rate-limit
- **ORM & Database:** Prisma ORM (`6.x`) with **Neon PostgreSQL**
  - `DATABASE_URL`: Pooled Neon connection string used by the running backend
  - `DIRECT_DATABASE_URL`: Direct Neon connection string used by Prisma migrations & CLI
- **Authentication & Security:**
  - Short-lived JWT access tokens (`Authorization: Bearer <token>`) stored in memory on the client
  - Cryptographically random refresh tokens hashed with HMAC-SHA256 in PostgreSQL (`refresh_tokens`)
  - Refresh tokens delivered in `HttpOnly`, `Secure`, `SameSite=Lax` cookies scoped to `/api/auth`
  - Refresh token rotation with reuse detection (revokes all active tokens on replay)
  - Role-Based Access Control (`SUPER_ADMIN`, `MANAGER`, `RECEPTIONIST`, `HOUSEKEEPER`, `ACCOUNTANT`)
  - All `/api/*` routes protected by default except `GET /api/health`, `POST /api/auth/login`, `POST /api/auth/refresh`, and `POST /api/auth/logout`
  - Immutable `audit_logs` table recording login attempts, logout, user creation, role changes, and account activation/deactivation

---

## 1. Environment Setup

1. Copy `.env.example` to `.env` in the repository root (and optionally symlink or copy to `backend/.env` if running backend CLI commands directly from `backend/`):

   ```bash
   cp .env.example .env
   ```

2. Update `.env` with:
   - Your **Neon PostgreSQL** pooled (`DATABASE_URL`) and direct (`DIRECT_DATABASE_URL`) connection strings.
   - Strong random secrets (`32+` characters) for `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET`:

     ```bash
     openssl rand -base64 48
     ```

   - Strong passwords for the `SEED_*_PASSWORD` variables before running the seed script.

> **Important:** Never commit `.env` files. `.gitignore` already excludes `.env` and `.env.*`.

---

## 2. Database Migrations & Seeding (Neon PostgreSQL)

From `hotel-pms/backend` (with `.env` loaded or present in `backend/.env`):

```bash
cd backend
npm install

# Generate Prisma Client
npm run prisma:generate

# Apply the initial migration to Neon (uses DIRECT_DATABASE_URL)
npm run prisma:migrate:deploy

# Seed initial staff accounts (1 SUPER_ADMIN, 1 MANAGER, 2 RECEPTIONIST, 2 HOUSEKEEPER, 1 ACCOUNTANT)
npm run prisma:seed
```

For local schema changes during development:

```bash
npm run prisma:migrate:dev -- --name describe_change
```

---

## 3. Running Locally (Without Docker)

### Backend API

```bash
cd backend
npm install
npm run prisma:generate
npm run dev
```

The API starts on `http://localhost:4000` (`GET http://localhost:4000/api/health`).

### Frontend App

```bash
cd frontend
npm install
npm run dev
```

The Vite dev server starts on `http://localhost:5173` and proxies `/api/*` requests to `http://localhost:4000`.

### Optional Python FastAPI Service

```bash
cd python-service
python -m venv .venv
# Activate virtualenv, then:
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Health check: `GET http://localhost:8000/health`.

---

## 4. Running Tests & Type Checks

```bash
# Backend unit tests (Vitest) & TypeScript check
cd backend
npm run typecheck
npm test

# Frontend TypeScript check & production build
cd frontend
npm run typecheck
npm run build
```

---

## 5. Running with Docker Compose

Ensure your root `.env` file is populated, then from `hotel-pms/`:

```bash
# Start backend + frontend
docker compose up --build

# Or include the optional Python FastAPI service
docker compose --profile python up --build
```

- **Frontend:** `http://localhost:5173` (Nginx proxies `/api/*` to `backend:4000`)
- **Backend API:** `http://localhost:4000/api/health`
- **Python Service (when `--profile python` is active):** `http://localhost:8000/health`

To stop containers:

```bash
docker compose --profile python down
```

---

## API Overview

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | API & database connectivity check |
| `POST` | `/api/auth/login` | Public (rate-limited) | Authenticate staff user & set refresh cookie |
| `POST` | `/api/auth/refresh` | Public (cookie, rate-limited) | Rotate refresh token & issue new access JWT |
| `POST` | `/api/auth/logout` | Public (cookie, rate-limited) | Revoke refresh token & clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Get current staff user profile |
| `POST` | `/api/auth/register` | `SUPER_ADMIN`, `MANAGER` | Create a new staff account |
| `GET` | `/api/users` | `SUPER_ADMIN`, `MANAGER` | List all staff accounts |
| `PATCH` | `/api/users/:id/role` | `SUPER_ADMIN`, `MANAGER` | Update a staff member's role (audited) |
| `PATCH` | `/api/users/:id/status` | `SUPER_ADMIN`, `MANAGER` | Activate/deactivate account & revoke tokens (audited) |

---

## Next Steps

1. **Provision Neon PostgreSQL** and configure `DATABASE_URL` + `DIRECT_DATABASE_URL` in `.env`, then run `npm run prisma:migrate:deploy` and `npm run prisma:seed`.
2. **Build User Management UI** inside `UsersPage` wired to `GET /api/users`, `POST /api/auth/register`, `PATCH /api/users/:id/role`, and `PATCH /api/users/:id/status`.
3. **Model Core Hotel Domain in Prisma**: `RoomType`, `Room`, `Guest`, `Reservation`, `Stay`, `Folio`, `FolioCharge`, `Payment`, and `HousekeepingTask`.
4. **Implement Front Desk & Housekeeping Workflows**: Check-in/check-out transitions, room status board, and night audit batch posting.
5. **Expand Testing**: Add integration tests against a test PostgreSQL database (Supertest) and frontend component/route tests (Vitest + Testing Library).
