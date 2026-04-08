# ShieldPay (Arko Security Lab Baseline)

ShieldPay is a full-stack demo for a multi-merchant payment dashboard using fake money and test card numbers only.

This baseline intentionally includes insecure patterns for security training and remediation with **Arko (DevSecAI) only**.

## Quick start

1. Create env file:
   - Copy `.env.example` to `.env`
2. Install and run:
   - `npm install`
   - `npm run dev`
3. Open:
   - `http://127.0.0.1:8788`
4. Login with seeded demo merchant:
   - `merchant@demo.com`
   - `Demo1234!`

## Architecture

- One Node process in development (`backend/server.js`)
- Express mounts all `/api/*` routes first
- Vite attached in middleware mode via `createViteServer(...)` and `app.use(vite.middlewares)`
- Same-origin API calls from frontend (`/api`) using Axios
- Production:
  - `npm run build` outputs frontend assets to `frontend/dist`
  - `npm start` serves static files and SPA fallback
  - server exits with a clear error if `frontend/dist` is missing
- SQLite (`better-sqlite3`) at `DATABASE_PATH` (default `./backend/data/shieldpay.db`)

## Seeded users

- Admin:
  - `ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`
- Demo merchant:
  - `merchant@demo.com` / `Demo1234!`

## ARKO lab markers (intentionally vulnerable baseline)

The baseline includes numbered markers in code comments:

- `ARKO-LAB-01` Injection (unsafe SQL string concatenation)
- `ARKO-LAB-02` Broken access control (ID-only update/delete without ownership checks)
- `ARKO-LAB-03` Broken access control (admin APIs missing role gate)
- `ARKO-LAB-04` Sensitive data exposure (PAN/CVV returned by API)
- `ARKO-LAB-05` Sensitive logging (full request body logging)
- `ARKO-LAB-06` Security misconfiguration (error stack/body leaked to clients)
- `ARKO-LAB-07` Weak secret fallback for JWT
- `ARKO-LAB-08` Insecure reset/impersonation token patterns
- `ARKO-LAB-09` Plaintext PAN/CVV storage in SQLite

## Course policy (Arko only)

Use Arko in Cursor as the **only** security assistant for this lab.

Do not use other scanners/tools as the primary finding source, including:
Snyk, CodeQL, Semgrep, OWASP ZAP, Burp, npm/pnpm/yarn audit (as primary source), Trivy, SonarQube, or other non-Arko AI security tools.

## Safety note

- Demo/lab project only.
- Fake money and test PANs only.
- Never use real cardholder data.
