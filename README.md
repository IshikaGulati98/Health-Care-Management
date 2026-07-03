# Healthcare Appointment & Follow-up Manager

A full-stack platform with separate portals for patients, doctors, and admins.
Features AI-powered pre/post visit summaries, Google Calendar integration, email notifications, and bulletproof double-booking prevention.

## Tech Stack
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + Vite + TailwindCSS
- **Database**: PostgreSQL
- **Queue**: BullMQ + Redis
- **LLM**: Anthropic Claude API
- **Email**: Nodemailer (Gmail SMTP)
- **Calendar**: Google Calendar API v3

## Setup

### 1. Clone & install
```bash
git clone <repo>
cd healthcare-platform
cd backend  && npm install
cd ../frontend && npm install
```

### 2. Environment
```bash
cp backend/.env.example backend/.env
# Fill all values in backend/.env
```

### 3. Database
```bash
# Create DB
psql -U postgres -c "CREATE DATABASE healthcare_db;"
# Run migrations
cd backend && npm run migrate
```

### 4. Google Calendar OAuth Setup
1. Go to https://console.cloud.google.com
2. Create a project → Enable Google Calendar API
3. OAuth 2.0 → Create credentials → Web App
4. Add redirect URI: `http://localhost:5000/api/auth/google/callback`
5. Copy Client ID + Secret to `.env`
6. To connect a user's calendar: `GET /api/auth/google/connect?userId=<id>`

### 5. Run
```bash
# Terminal 1 — Backend
cd backend && npm run dev

# Terminal 2 — Frontend
cd frontend && npm run dev
```

## API Routes

### Auth
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | `/api/auth/register` | Public | Register user |
| POST | `/api/auth/login` | Public | Login, get JWT |
| GET | `/api/auth/me` | Any | Get current user |
| GET | `/api/auth/google/callback` | Public | OAuth callback |

### Admin
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | `/api/admin/doctors` | Admin | Create doctor profile |
| GET | `/api/admin/doctors` | Admin | List all doctors |
| PUT | `/api/admin/doctors/:id` | Admin | Update doctor |
| POST | `/api/admin/doctors/:id/leave` | Admin | Mark leave (triggers patient notifications) |
| GET | `/api/admin/doctors/:id/leaves` | Admin | Get doctor leave days |

### Doctors (Patient-facing)
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| GET | `/api/doctors/search?specialisation=&name=` | Patient | Search doctors |
| GET | `/api/doctors/:id` | Any | Doctor profile |
| GET | `/api/doctors/:id/slots/:date` | Patient | Available slots for date |

### Appointments
| Method | Route | Role | Description |
|--------|-------|------|-------------|
| POST | `/api/appointments/slots/:slotId/hold` | Patient | Hold slot for 10 min |
| POST | `/api/appointments` | Patient | Book appointment (atomic) |
| GET | `/api/appointments/my` | Patient | My appointments |
| DELETE | `/api/appointments/:id` | Patient | Cancel appointment |
| GET | `/api/appointments/doctor` | Doctor | Doctor's appointments |
| PUT | `/api/appointments/:id/notes` | Doctor | Submit post-visit notes |

## DB Schema
See `backend/src/db/migrations/001_init.sql`

## LLM Prompts
**Pre-visit**: Analyse symptoms → return `{urgency, chief_complaint, suggested_questions}`
**Post-visit**: Convert clinical notes → patient-friendly summary with medication schedule

Both wrapped in try/catch with graceful fallback — system never breaks on LLM failure.

## Deployment
- **Backend + DB + Redis**: Railway (railway.app)
- **Frontend**: Vercel (vercel.com)
