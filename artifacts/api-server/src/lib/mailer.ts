import nodemailer from 'nodemailer';
import { logger } from './logger.js';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT ?? 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

/**
 * Validate SMTP configuration at startup.
 * Logs which required variables are present or missing — never their values.
 * Returns true when all required vars are set, false otherwise.
 */
export function validateSmtpConfig(): boolean {
  const required = ['SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_ADMIN_EMAIL'] as const;
  const optional = ['SMTP_SENDER_NAME'] as const;

  const missing: string[] = [];
  const present: string[] = [];

  for (const key of required) {
    if (process.env[key]) {
      present.push(key);
    } else {
      missing.push(key);
    }
  }

  for (const key of optional) {
    if (process.env[key]) present.push(`${key} (optional)`);
  }

  if (missing.length > 0) {
    logger.warn(
      { missingVars: missing, presentVars: present },
      '[mailer] SMTP configuration incomplete — admin notification emails will not be sent',
    );
    return false;
  }

  logger.info(
    { presentVars: present },
    '[mailer] SMTP configuration OK',
  );
  return true;
}

export async function sendMail(options: {
  to: string;
  subject: string;
  html: string;
}): Promise<void> {
  const from = process.env.SMTP_SENDER_NAME
    ? `"${process.env.SMTP_SENDER_NAME}" <${process.env.SMTP_USER}>`
    : process.env.SMTP_USER;

  const info = await transporter.sendMail({
    from,
    to: options.to,
    subject: options.subject,
    html: options.html,
  });

  // Log successful delivery with the SMTP message ID as proof
  logger.info(
    { to: options.to, subject: options.subject, messageId: (info as any).messageId ?? 'unknown' },
    '[mailer] ✉️ email delivered',
  );
}
