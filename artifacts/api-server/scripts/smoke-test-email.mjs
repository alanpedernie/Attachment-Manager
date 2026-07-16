/**
 * SMTP smoke test for admin notification email.
 *
 * Sends a test email directly through the same mailer transporter used by the
 * application so you can confirm delivery end-to-end without submitting a real
 * agent application.
 *
 * Usage:
 *   SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=... \
 *     SMTP_ADMIN_EMAIL=admin@example.com \
 *     node artifacts/api-server/scripts/smoke-test-email.mjs
 *
 * Expected result: an email with subject "SMOKE TEST – Admin notification email"
 * arrives in the SMTP_ADMIN_EMAIL inbox within a few seconds.
 */

import nodemailer from 'nodemailer';

const REQUIRED = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_ADMIN_EMAIL'];
const missing = REQUIRED.filter((k) => !process.env[k]);

if (missing.length > 0) {
  console.error('❌  Missing required environment variables:', missing.join(', '));
  console.error('    Set them before running this script.');
  process.exit(1);
}

const host = process.env.SMTP_HOST;
const port = Number(process.env.SMTP_PORT ?? 587);
const user = process.env.SMTP_USER;
const pass = process.env.SMTP_PASS;
const adminEmail = process.env.SMTP_ADMIN_EMAIL;
const senderName = process.env.SMTP_SENDER_NAME ?? 'Sourcing Pro (smoke test)';

console.log(`
SMTP smoke test
───────────────
  Host:         ${host}
  Port:         ${port}
  User:         ${user}
  Sender name:  ${senderName}
  To:           ${adminEmail}
`);

const transporter = nodemailer.createTransport({
  host,
  port,
  secure: port === 465,
  auth: { user, pass },
});

// 1. Verify connectivity
process.stdout.write('Verifying SMTP connection... ');
try {
  await transporter.verify();
  console.log('✅  Connected');
} catch (err) {
  console.error('❌  Connection failed:', err.message);
  process.exit(1);
}

// 2. Send the smoke-test email
process.stdout.write('Sending smoke-test email... ');
const from = `"${senderName}" <${user}>`;
const subject = 'SMOKE TEST – Admin notification email';
const html = `
  <h2>Smoke-test email</h2>
  <p>This is an automated smoke test confirming that the admin notification
  email pathway is correctly configured.</p>
  <table cellpadding="6" cellspacing="0">
    <tr><td><strong>SMTP host</strong></td><td>${host}:${port}</td></tr>
    <tr><td><strong>Sent at</strong></td><td>${new Date().toISOString()}</td></tr>
  </table>
  <p>If you can read this, the mailer is working correctly. ✅</p>
`.trim();

try {
  const info = await transporter.sendMail({ from, to: adminEmail, subject, html });
  console.log('✅  Sent');
  console.log(`   Message-ID: ${info.messageId}`);
  if (info.response) console.log(`   Server response: ${info.response}`);
} catch (err) {
  console.error('❌  Send failed:', err.message);
  process.exit(1);
}

console.log(`
All checks passed.
Check the inbox for ${adminEmail} for an email with subject:
  "${subject}"
`);
