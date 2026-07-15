#!/usr/bin/env tsx
/**
 * Dalbo iyo Faa'iido — Supabase email-template pusher
 * ====================================================
 * Uploads all five branded email templates to Supabase via the
 * Management API and (optionally) configures custom SMTP so mail
 * is sent from support@dalboiyofaido.com.
 *
 * Required env var:
 *   SUPABASE_MANAGEMENT_TOKEN  — your Supabase Personal Access Token (PAT)
 *                                 from https://supabase.com/dashboard/account/tokens
 *
 * Optional SMTP env vars (only needed for custom sender):
 *   SMTP_SENDER_NAME   e.g. "Dalbo iyo Faa'iido"
 *   SMTP_ADMIN_EMAIL   e.g. "support@dalboiyofaido.com"
 *   SMTP_HOST          e.g. "smtp.sendgrid.net"
 *   SMTP_PORT          e.g. "587"
 *   SMTP_USER          e.g. "apikey"
 *   SMTP_PASS          e.g. "<your sendgrid / mailgun API key>"
 *
 * Run:
 *   pnpm tsx scripts/push-email-templates.ts
 */

import { subject as confirmationSubject, html as confirmationHtml } from './email-templates/confirmation.js';
import { subject as inviteSubject,       html as inviteHtml       } from './email-templates/invite.js';
import { subject as magicLinkSubject,    html as magicLinkHtml    } from './email-templates/magic-link.js';
import { subject as recoverySubject,     html as recoveryHtml     } from './email-templates/recovery.js';
import { subject as emailChangeSubject,  html as emailChangeHtml  } from './email-templates/email-change.js';

const PROJECT_REF = 'ejmjrlmgbjbtcgsmdywp';
const MANAGEMENT_API = `https://api.supabase.com/v1/projects/${PROJECT_REF}/config/auth`;

// ---------------------------------------------------------------------------
// Validate required env var
// ---------------------------------------------------------------------------
const PAT = process.env.SUPABASE_MANAGEMENT_TOKEN;
if (!PAT) {
  console.error(`
ERROR: SUPABASE_MANAGEMENT_TOKEN is not set.

To get your Personal Access Token (PAT):
  1. Go to https://supabase.com/dashboard/account/tokens
  2. Click "Generate new token"
  3. Copy the token and run:

     SUPABASE_MANAGEMENT_TOKEN=<token> pnpm tsx scripts/push-email-templates.ts
`);
  process.exit(1);
}

// ---------------------------------------------------------------------------
// Build the PATCH payload
// ---------------------------------------------------------------------------
const payload: Record<string, string | number> = {
  // ── Email subjects ────────────────────────────────────────────────────────
  mailer_subjects_confirmation: confirmationSubject,
  mailer_subjects_invite:       inviteSubject,
  mailer_subjects_magic_link:   magicLinkSubject,
  mailer_subjects_recovery:     recoverySubject,
  mailer_subjects_email_change: emailChangeSubject,

  // ── Email HTML bodies ─────────────────────────────────────────────────────
  mailer_templates_confirmation_content: confirmationHtml,
  mailer_templates_invite_content:       inviteHtml,
  mailer_templates_magic_link_content:   magicLinkHtml,
  mailer_templates_recovery_content:     recoveryHtml,
  mailer_templates_email_change_content: emailChangeHtml,
};

// ── SMTP (optional) ─────────────────────────────────────────────────────────
const smtpSenderName  = process.env.SMTP_SENDER_NAME  ?? "Dalbo iyo Faa'iido";
const smtpAdminEmail  = process.env.SMTP_ADMIN_EMAIL;
const smtpHost        = process.env.SMTP_HOST;
const smtpPort        = process.env.SMTP_PORT;
const smtpUser        = process.env.SMTP_USER;
const smtpPass        = process.env.SMTP_PASS;

const smtpConfigured = smtpHost && smtpUser && smtpPass;

if (smtpConfigured) {
  payload.smtp_sender_name  = smtpSenderName;
  payload.smtp_admin_email  = smtpAdminEmail ?? 'support@dalboiyofaido.com';
  payload.smtp_host         = smtpHost!;
  payload.smtp_port         = smtpPort ? parseInt(smtpPort, 10) : 587;
  payload.smtp_user         = smtpUser!;
  payload.smtp_pass         = smtpPass!;
  payload.smtp_max_frequency = 60; // max 1 email per minute per address
  console.log(`✓ SMTP config included — sender: ${payload.smtp_admin_email}`);
} else {
  console.log(`ℹ  No SMTP env vars found — skipping custom SMTP config.`);
  console.log(`   Mail will still be sent by Supabase's default sender but with branded templates.`);
  console.log(`   To enable support@dalboiyofaido.com, set SMTP_HOST / SMTP_USER / SMTP_PASS.`);
}

// ---------------------------------------------------------------------------
// Push to Supabase Management API
// ---------------------------------------------------------------------------
console.log('\nPushing branded email templates to Supabase…');

const res = await fetch(MANAGEMENT_API, {
  method: 'PATCH',
  headers: {
    'Authorization': `Bearer ${PAT}`,
    'Content-Type': 'application/json',
  },
  body: JSON.stringify(payload),
});

if (!res.ok) {
  const body = await res.text();
  console.error(`\nERROR ${res.status} ${res.statusText}`);
  console.error(body);
  console.error(`
Possible causes:
  • The PAT is incorrect or expired — generate a new one at
    https://supabase.com/dashboard/account/tokens
  • The PAT belongs to a different Supabase account than the project.
  • Your Supabase plan does not allow Management API access (needs Pro or above
    for custom SMTP; templates work on Free tier).
`);
  process.exit(1);
}

const result = await res.json() as Record<string, unknown>;

// ---------------------------------------------------------------------------
// Summary
// ---------------------------------------------------------------------------
console.log(`\n✅  All templates pushed successfully!\n`);
console.log(`Templates updated:`);
console.log(`  • Confirm signup   — "${confirmationSubject}"`);
console.log(`  • Invite user      — "${inviteSubject}"`);
console.log(`  • Magic link       — "${magicLinkSubject}"`);
console.log(`  • Password reset   — "${recoverySubject}"`);
console.log(`  • Email change     — "${emailChangeSubject}"`);

if (smtpConfigured) {
  console.log(`\nSMTP sender configured:`);
  console.log(`  • From:   ${payload.smtp_sender_name} <${payload.smtp_admin_email}>`);
  console.log(`  • Server: ${payload.smtp_host}:${payload.smtp_port}`);
}

console.log(`\nVerify live in the Supabase dashboard:`);
console.log(`  https://supabase.com/dashboard/project/${PROJECT_REF}/auth/templates`);

if (smtpConfigured) {
  console.log(`  https://supabase.com/dashboard/project/${PROJECT_REF}/settings/auth`);
}
