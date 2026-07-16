# SMTP Smoke Test — Admin Email Notification

This document describes how to verify that the admin notification email
is correctly delivered when an agent application is submitted.

---

## Quick automated check (recommended)

Run the smoke-test script against the live SMTP credentials.
It verifies connectivity and actually sends a message to `SMTP_ADMIN_EMAIL`
without touching the database or creating a real application.

```bash
# From the project root
SMTP_HOST=your-host \
SMTP_PORT=587 \
SMTP_USER=your-user \
SMTP_PASS=your-pass \
SMTP_ADMIN_EMAIL=admin@yourdomain.com \
node artifacts/api-server/scripts/smoke-test-email.mjs
```

The script will:
1. Print which SMTP vars are set (never their values).
2. Verify the SMTP connection with `transporter.verify()`.
3. Send a labelled smoke-test email to `SMTP_ADMIN_EMAIL`.
4. Exit 0 on success, 1 on any failure — safe to run in CI.

Expected output (success):

```
SMTP smoke test
───────────────
  Host:         smtp.example.com
  Port:         587
  User:         noreply@example.com
  Sender name:  Sourcing Pro (smoke test)
  To:           admin@example.com

Verifying SMTP connection... ✅  Connected
Sending smoke-test email... ✅  Sent
   Message-ID: <...>

All checks passed.
Check the inbox for admin@example.com for an email with subject:
  "SMOKE TEST – Admin notification email"
```

---

## Manual end-to-end checklist

Use this when you want to confirm the full flow — auth → form submission →
database record → email delivery — in one pass.

### Prerequisites
- [ ] Dev server is running (`pnpm --filter @workspace/api-server run dev`)
- [ ] All SMTP env vars are set (see "Startup log" below)
- [ ] You have access to the `SMTP_ADMIN_EMAIL` inbox

### Steps

1. **Open the app** at `http://localhost:<PORT>` (or the Replit preview URL).

2. **Sign in** as a non-agent, non-admin user (role: `customer` or `user`).

3. **Navigate to the agent application form** (`/become-an-agent` or similar).

4. **Fill in all required fields** with test data, e.g.:
   - Full name: `Smoke Test Agent`
   - Agent type: any
   - Country / city: any

5. **Submit the form.**

6. **Confirm** the API returns HTTP 200 and the UI shows a success state.

7. **Check the `SMTP_ADMIN_EMAIL` inbox** — within 30 seconds you should
   receive an email with subject:
   > `New agent application from Smoke Test Agent`

8. **Check the server logs** for either:
   - `[mailer] SMTP configuration OK` — vars all present at boot
   - No `[agent/apply] Failed to send admin notification email` line

### Failure triage

| Symptom | Likely cause |
|---|---|
| `[mailer] SMTP configuration incomplete` in boot log | One or more SMTP env vars missing |
| `[agent/apply] Failed to send admin notification email` in logs | SMTP credentials wrong, host unreachable, or firewall blocking port |
| Email arrives in spam / not at all | Sender domain lacks SPF/DKIM records |
| Form returns non-200 | Unrelated application error — check API logs |

---

## Startup log — what to look for

When the API server starts, it logs the SMTP configuration status.
**No secret values are ever logged** — only which variable names are present.

Healthy startup (all vars set):
```
[mailer] SMTP configuration OK  { presentVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_ADMIN_EMAIL'] }
```

Misconfigured startup (missing vars):
```
[mailer] SMTP configuration incomplete — admin notification emails will not be sent
{ missingVars: ['SMTP_PASS', 'SMTP_ADMIN_EMAIL'], presentVars: ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER'] }
```

Set the missing variables in the Replit Secrets panel (or your `.env` file)
and restart the server.
