# AIRSP Partners — Pan-African Investment Platform v2.0

> Connecting investors across all 54 African nations to verified industrial factories.

---

## 🏗 Architecture

```
airsp-rebuild/
├── backend/                  # Node.js + Express API
│   ├── src/
│   │   ├── config/
│   │   │   ├── database.js   # PostgreSQL pool (pg)
│   │   │   ├── redis.js      # Redis client
│   │   │   └── africaData.js # 54-country reference data
│   │   ├── controllers/
│   │   │   ├── authController.js     # Register, login, verify, reset
│   │   │   ├── factoryController.js  # CRUD + stats
│   │   │   └── paymentController.js  # Paystack + webhook + verify
│   │   ├── middleware/
│   │   │   ├── auth.js       # JWT authenticate + authorize guards
│   │   │   └── validate.js   # Joi request validation schemas
│   │   ├── migrations/
│   │   │   ├── 001_schema.sql  # Full PostgreSQL schema
│   │   │   └── run.js          # Migration runner
│   │   ├── routes/
│   │   │   └── index.js      # All API routes
│   │   ├── services/
│   │   │   └── email.js      # Nodemailer HTML email templates
│   │   ├── utils/
│   │   │   ├── crypto.js     # AES-256 NIN encryption
│   │   │   └── geoUtils.js   # Country ID lookups
│   │   └── server.js         # Express app entry point
│   ├── .env.example
│   └── package.json
│
├── frontend/                 # React + Vite + Tailwind
│   ├── src/
│   │   ├── components/
│   │   │   └── layout/
│   │   │       └── DashboardLayout.jsx  # Shared sidebar layout
│   │   ├── context/
│   │   │   └── authStore.js  # Zustand global auth state
│   │   ├── hooks/
│   │   │   └── useApi.js     # React Query hooks for all endpoints
│   │   ├── lib/
│   │   │   └── api.js        # Axios instance + token interceptors
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx        # Public marketing page
│   │   │   ├── FactoriesPage.jsx      # Public factory browser
│   │   │   ├── auth/
│   │   │   │   ├── LoginPage.jsx
│   │   │   │   ├── RegisterPage.jsx   # 4-step wizard (member + agent)
│   │   │   │   └── VerifyEmailPage.jsx # + ForgotPassword + ResetPassword
│   │   │   ├── member/
│   │   │   │   └── Dashboard.jsx
│   │   │   ├── admin/
│   │   │   │   └── Dashboard.jsx
│   │   │   └── StubPages.jsx  # Ready-to-expand portal shells
│   │   ├── App.jsx            # Router + lazy loading + guards
│   │   ├── main.jsx
│   │   └── index.css          # Tailwind + custom design tokens
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── package.json
│
└── package.json              # Monorepo root with concurrently
```

---

## ⚡ Quick Start

### 1. Prerequisites

- Node.js ≥ 18
- PostgreSQL ≥ 14
- Redis ≥ 7

### 2. Clone & Install

```bash
git clone <your-repo>
cd airsp-rebuild

# Install all workspaces
npm run install:all
```

### 3. Configure Backend

```bash
cp backend/.env.example backend/.env
```

Edit `backend/.env`:

```env
# PostgreSQL
DB_HOST=localhost
DB_PORT=5432
DB_NAME=airsp
DB_USER=postgres
DB_PASSWORD=your_password

# Redis
REDIS_URL=redis://localhost:6379

# JWT (generate a secure 64-char secret)
JWT_SECRET=your_super_secret_key_64_chars_min

# Paystack
PAYSTACK_SECRET_KEY=sk_live_xxxx
PAYSTACK_PUBLIC_KEY=pk_live_xxxx
PAYSTACK_WEBHOOK_SECRET=whsec_xxxx

# Email (Gmail example)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@gmail.com
SMTP_PASS=your_app_password

# Encryption (32-byte hex = 64 hex chars)
ENCRYPTION_KEY=0102030405060708090a0b0c0d0e0f101112131415161718191a1b1c1d1e1f20

# Frontend URL
FRONTEND_URL=http://localhost:5173
```

### 4. Create PostgreSQL Database

```bash
psql -U postgres -c "CREATE DATABASE airsp;"
```

### 5. Run Migrations

```bash
npm run migrate
```

This runs `001_schema.sql` which:
- Creates all 18 tables with correct indexes and triggers
- Seeds all 54 African countries with currencies, phone codes, and Paystack support flags
- Seeds default industrial sectors

### 6. Start Development Servers

```bash
# Both backend (port 5000) and frontend (port 5173) at once
npm run dev

# Or individually
npm run dev:backend
npm run dev:frontend
```

---

## 🗄 Database Schema (PostgreSQL)

### Core Tables

| Table | Description |
|---|---|
| `africa_countries` | All 54 African nations — currency, phone code, ECOWAS flag, Paystack support |
| `exchange_rates` | Daily FX snapshot (NGN base) for multi-currency investment |
| `members` | Investor accounts — individual and merger groups |
| `agents` | Agent accounts with commission tracking |
| `managers` | Back-office staff accounts |
| `factories` | Investment projects — location, financials, slot management |
| `investments` | Per-member investment ledger |
| `payments` | Paystack transaction records (multi-currency) |
| `factory_members` | Factory ↔ investor junction table |
| `airsp_account` | Platform's 8% fee ledger (per factory per day) |
| `agent_commissions` | Agent's 2% commission ledger |
| `slot_config` | Global and per-factory slot limits |
| `slot_history` | Audit log of all slot changes |
| `otp_codes` | MFA one-time passwords |
| `verification_codes` | Email verification at registration and password reset |
| `refresh_tokens` | JWT refresh token store (revocable) |
| `notifications` | In-app notifications per user |
| `audit_logs` | Full platform audit trail |

### Key Design Decisions

**PostgreSQL over MySQL:**
- `NUMERIC(20,2)` for precise financial calculations — no floating-point drift
- `UUID` primary keys for members/agents/managers — prevents enumeration attacks
- Row-level `updated_at` triggers — automatic timestamp maintenance
- `JSONB` on `gateway_response` — stores Paystack webhook data without schema changes
- `ON CONFLICT DO UPDATE` (upsert) — idempotent payment processing and fee accumulation
- `DISTINCT ON` for latest exchange rates — clean query for current FX

**Multi-currency architecture:**
- Every payment stores both `amount` (local currency) and `amount_ngn` (normalised NGN)
- `fx_rate` column tracks the rate used at time of payment — immutable audit trail
- Exchange rates table allows daily manual or API-driven updates per currency
- `preferred_currency` per member — Paystack charges in member's country currency

---

## 🔌 API Reference

### Auth
```
POST /api/auth/register/member   Register investor (individual or merger)
POST /api/auth/register/agent    Register agent
POST /api/auth/verify-email      Verify 6-digit email code
POST /api/auth/login             Login (all roles, returns JWT)
POST /api/auth/forgot-password   Send password reset code
POST /api/auth/reset-password    Set new password with code
```

### Reference Data (public)
```
GET  /api/countries              All 54 African countries
GET  /api/countries/regions      Countries grouped by region
GET  /api/sectors                Industrial sectors
GET  /api/industries?sector_id=  Industries by sector
GET  /api/exchange-rates         Latest FX rates
```

### Factories (public read, manager write)
```
GET    /api/factories            List active factories (paginated, filterable)
GET    /api/factories/:id        Single factory detail
POST   /api/factories            Create factory [manager]
PATCH  /api/factories/:id        Update factory [manager]
GET    /api/factories/dashboard/stats  Platform stats [manager]
```

### Payments (member)
```
POST /api/payments/initiate      Initialise Paystack payment
GET  /api/payments/verify?ref=   Verify after redirect
GET  /api/payments/history       Member payment history
POST /api/payments/webhook       Paystack webhook (raw body)
```

### Member Portal
```
GET  /api/member/profile         Profile + country info
GET  /api/member/investment      Investment account + factory
```

### Agent Portal
```
GET  /api/agent/profile          Agent profile + country
GET  /api/agent/members          All members referred by this agent
GET  /api/agent/commissions      Commission ledger
```

### Admin Portal
```
GET   /api/admin/overview              Platform-wide stats
GET   /api/admin/members               All members (paginated, filterable)
PATCH /api/admin/members/:id/status    Approve / suspend / ban
GET   /api/admin/agents                All agents with member counts
POST  /api/exchange-rates              Set FX rate [manager]
```

---

## 💳 Payment Flow

```
Member clicks "Invest"
        ↓
POST /payments/initiate
  → Creates pending payment row
  → Calls Paystack initialize API
  → Returns authorization_url
        ↓
Frontend redirects to Paystack checkout
        ↓
Paystack redirects to /investment/verify?ref=TX...
        ↓
GET /payments/verify?reference=TX...
  → Verifies with Paystack API
  → Updates payment → approved
  → Credits investment balance
  → Deducts factory available_slots
  → Calculates 8% platform fee
  → Calculates 2% agent commission
  → Sends confirmation email
        ↓
Paystack webhook (backup) → POST /payments/webhook
```

---

## 🌍 Africa Coverage

### Paystack-Supported Countries (live payments)
- 🇳🇬 Nigeria (NGN)
- 🇬🇭 Ghana (GHS)
- 🇰🇪 Kenya (KES)
- 🇿🇦 South Africa (ZAR)
- 🇪🇬 Egypt (EGP)

### All 54 Countries (manual/wire transfer fallback)
Full country list seeded in `africa_countries` table — all currencies, phone codes, and ECOWAS membership flags included. As Paystack expands African coverage, simply update `paystack_ready = TRUE` for that country row.

---

## 🔐 Security

- **JWT** — short-lived access tokens (7d) + revocable refresh tokens (30d)
- **bcrypt** — password hashing at cost factor 12
- **AES-256-CBC** — NIN (National ID Number) encrypted at rest
- **Helmet.js** — HTTP security headers
- **Rate limiting** — 300 req/15min global, 20 req/15min on `/auth/*`
- **Joi validation** — all request bodies validated before controller
- **CORS** — whitelist-only origins from `FRONTEND_URL`
- **Paystack webhook** — HMAC-SHA512 signature verification

---

## 🚀 Deployment

### Backend (Railway / Render / VPS)

```bash
# Set all environment variables on your platform
# Then:
npm run migrate   # Run once on first deploy
npm start         # Production server
```

### Frontend (Vercel / Netlify)

```bash
npm run build   # Outputs to frontend/dist/
```

Set `VITE_API_URL` if your backend is on a different domain, and update `vite.config.js` proxy accordingly.

### Database (Supabase / Neon / Railway Postgres)

```bash
# Get your connection string, set in DB_HOST/DB_USER/DB_PASSWORD/DB_NAME
# Enable SSL: DB_SSL=true
npm run migrate
```

---

## 📋 Next Steps (Sprint Roadmap)

1. **Member Investment page** — slot purchase widget, factory enrollment
2. **Member Profile page** — edit details, change password, MFA setup
3. **Factory Detail page** — full factory page with investment modal
4. **Admin Members page** — data table with approve/suspend actions
5. **Admin Factories page** — create/edit factory form with map picker
6. **Agent Dashboard** — commission charts, member table, referral link
7. **Real-time notifications** — Socket.io + Redis pub/sub
8. **FX rate automation** — scheduled job to pull rates from open exchange API
9. **SMS OTP** — Twilio/Termii integration for phone-based MFA
10. **Merger group portal** — group investment workflow

---

*Built with ❤️ for Africa's industrial revolution.*
