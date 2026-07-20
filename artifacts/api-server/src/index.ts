import app from "./app";
import { logger } from "./lib/logger";
import { reconcileUsersFromSupabase } from "./lib/reconcile";
import { validateSmtpConfig } from "./lib/mailer";
import { seedWhatsappContacts } from "./lib/seed-whatsapp-contacts";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");

  // Validate SMTP configuration so misconfiguration is obvious in logs on boot.
  validateSmtpConfig();

  // Non-blocking: ensure every Supabase Auth user has a local users row.
  // Runs in the background after the server is already accepting requests.
  reconcileUsersFromSupabase().catch((reconcileErr) => {
    logger.error({ err: reconcileErr }, "Background user reconciliation threw unexpectedly");
  });

  // Ensure all WhatsApp contacts are in the DB and enabled.
  seedWhatsappContacts().catch(() => {/* already logged inside */});
});
