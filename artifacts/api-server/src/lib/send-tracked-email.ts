import { sendMail } from './mailer.js';
import { db } from '@workspace/db';
import { emailFailuresTable } from '@workspace/db';
import { logger } from './logger.js';

export async function sendTrackedEmail(opts: {
  to: string;
  subject: string;
  html: string;
  context: string;
  orderId?: number;
}): Promise<void> {
  try {
    await sendMail({ to: opts.to, subject: opts.subject, html: opts.html });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    logger.error({ context: opts.context, orderId: opts.orderId, recipient: opts.to, err: msg }, '[email] send failed — logging failure');
    try {
      await db.insert(emailFailuresTable).values({
        orderId: opts.orderId ?? null,
        recipientEmail: opts.to,
        subject: opts.subject,
        errorMessage: msg,
        context: opts.context,
      });
    } catch (dbErr: any) {
      logger.error({ dbErr: dbErr?.message }, '[email] could not log failure to DB');
    }
    // Do NOT re-throw — email failure must never roll back the triggering operation
  }
}
