# ListoBook Founder Admin Console — Backend API Specification

This document defines the REST endpoints expected by the unlisted **Founder Admin Console** (`/admin.html`) and **Founder Support Mode** (`/?support_bid=<businessId>`) on your API server (currently `https://cita-api.onrender.com`).

> **Security Principle:** Never hardcode founder credentials in the static GitHub Pages frontend. Authorization MUST be enforced server-side on every `/api/admin/*` route.

---

## 1. Authentication & Admin Guard

1. Reuse your existing `POST /api/auth/login` endpoint (`{ email, password } -> { token, user }`).
2. Add an environment variable on Render:
   ```bash
   ADMIN_EMAILS=you@yourdomain.com
   ```
   (or a `role` column on your `users` table with values `'merchant' | 'admin'`).
3. Set `ADMIN_SETUP_CODE` (a long random secret, 12+ characters). `POST /api/auth/setup-password` (`{ email, password, setupCode }`) needs it to set or reset a founder password, and so does signing up with an `ADMIN_EMAILS` address. Without it, nobody can.
4. Create an Express/Fastify middleware `requireAdmin`:
   - Verifies the `Authorization: Bearer <jwt>` token.
   - Checks `user.role === 'admin'` OR `ADMIN_EMAILS.split(',').map(s => s.trim().toLowerCase()).includes(user.email.toLowerCase())`.
   - Returns `403 Forbidden` (`{ error: 'forbidden', message: 'Founder admin access required.' }`) for all non-admin users.
   - Apply stricter rate limiting (e.g., 60 req/min) to `/api/admin/*`.

---

## 2. Database Additions

### A. Business Status & Founder Metadata (`businesses` table)
Add optional columns (with safe defaults for existing rows):
```sql
ALTER TABLE businesses
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'paused' | 'suspended'
  ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'Pro',
  ADD COLUMN IF NOT EXISTS admin_notes TEXT NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS last_sync_at TIMESTAMPTZ DEFAULT NOW();
```
- When `status = 'suspended'`, return `404` or `403` on `/api/public/:slug*` and block merchant `/sync`.
- When `status = 'paused'`, allow viewing the business info or display a paused notice, and reject new `/api/public/:slug/bookings`.

### B. Support Audit Log (`admin_audit_logs` table)
```sql
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  admin_email TEXT NOT NULL,
  business_id TEXT,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_logs (created_at DESC);
```

---

## 3. Admin Endpoints

All routes below require `Authorization: Bearer <token>` + `requireAdmin`.

### `GET /api/admin/businesses`
Returns all signed-up businesses with their full current state (or summary + state for diagnostics).

**Response `200 OK`:**
```json
{
  "businesses": [
    {
      "id": "biz_123",
      "slug": "bellastudio",
      "status": "active",
      "plan": "Pro",
      "ownerEmail": "owner@bellastudio.com",
      "createdAt": "2026-11-12T15:00:00Z",
      "lastSyncAt": "2027-01-01T14:22:00Z",
      "notes": "Onboarded via Instagram referral",
      "state": {
        "business": { "...": "same schema as GET /api/businesses/:id/state" },
        "categories": [],
        "staff": [],
        "services": [],
        "bundles": [],
        "packages": [],
        "clients": [],
        "clientPackages": [],
        "giftCards": [],
        "photos": [],
        "waitlist": [],
        "appointments": []
      }
    }
  ]
}
```

### `GET /api/admin/businesses/:id/state`
Returns the exact same payload shape as `GET /api/businesses/:id/state`, allowing **Founder Support Mode** (`index.html?support_bid=<id>`) to open any merchant's workspace without needing their password.

### `PATCH /api/admin/businesses/:id`
Updates tenant-level founder fields and basic business metadata directly from the Admin Console Inspector.

**Request Body (all fields optional):**
```json
{
  "name": "Bella Studio",
  "slug": "bellastudio",
  "status": "active",
  "plan": "Pro",
  "notes": "Fixed Saturday hours per phone call",
  "address": "214 S Howard Ave, Tampa, FL",
  "phone": "(813) 555-0190",
  "features": {
    "bundles": true,
    "packages": true,
    "loyalty": true,
    "gifts": true,
    "gallery": true,
    "waitlist": true,
    "deposit": true
  }
}
```
- Validates slug uniqueness (`409 Conflict` if already taken by another business).
- Records a row in `admin_audit_logs`.
- Returns `200 OK` with `{ business: <updated tenant object> }`.

### `POST /api/admin/businesses/:id/sync`
Accepts the exact same diff payload as `POST /api/businesses/:id/sync` with only the changed rows. Quick fixes and JSON edits from `admin.html` add `quickFix: true`. A full `{ state }` is refused, because it would delete bookings made since the console loaded.
- Applies changes transactionally for business `:id`.
- Updates `last_sync_at = NOW()`.
- Records a row in `admin_audit_logs` (`action: 'support_sync'`).
- Returns `200 OK`.

### `GET /api/admin/audit-logs`
Returns the 100 most recent founder support actions.

**Response `200 OK`:**
```json
{
  "logs": [
    {
      "id": "aud_001",
      "adminEmail": "you@yourdomain.com",
      "businessId": "biz_123",
      "action": "quick_fix",
      "detail": "Restored default Mon–Sat 9:00 AM–6:00 PM hours.",
      "createdAt": "2027-01-01T18:45:00Z"
    }
  ]
}
```

---

## 4. CORS & Production Checklist

- Allow `https://listobook.com` (and `http://127.0.0.1:*` / `http://localhost:*` for local testing) in your API server's CORS `origin` allowlist.
- Keep `admin.html` unlisted (`<meta name="robots" content="noindex,nofollow">`) and bookmark `https://listobook.com/admin.html` privately.
- Never share your founder JWT; Support Mode stores it only in `sessionStorage` so closing the browser tab automatically clears it.

## Analytics tab

The Analytics tab needs no extra endpoint: `js/analytics.js` works everything out from `GET /api/admin/businesses` (each business's `state` and `billingEvents`). "All time" therefore covers the appointments the server includes in that state, about the last 400 days. Cancelled visits are left out, a no-show counts only its deposit, and visits still to come are not counted.
