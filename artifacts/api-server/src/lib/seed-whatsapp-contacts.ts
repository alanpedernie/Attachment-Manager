/**
 * Ensures all three Dalbo iyo Faa'iido WhatsApp contacts exist in the DB
 * and are enabled. Safe to run on every boot — uses upsert logic.
 */
import { db, whatsappContactsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger";

const CONTACTS = [
  {
    label: "Ganacsiga & Xaranta / Business & Main",
    number: "252639231506",
    region: "somaliland",
    enabled: true,
  },
  {
    label: "Wakiilka Raadinta / Sourcing Agent",
    number: "252633873279",
    region: "somaliland",
    enabled: true,
  },
  {
    label: "Denmark",
    number: "4521363836",
    region: "denmark",
    enabled: true,
  },
] as const;

export async function seedWhatsappContacts(): Promise<void> {
  try {
    const existing = await db.select().from(whatsappContactsTable);

    for (const contact of CONTACTS) {
      const found = existing.find((r) => r.number === contact.number);
      if (!found) {
        await db.insert(whatsappContactsTable).values({
          label: contact.label,
          number: contact.number,
          region: contact.region,
          enabled: true,
        });
        logger.info({ number: contact.number }, "WhatsApp contact inserted");
      } else if (!found.enabled) {
        await db
          .update(whatsappContactsTable)
          .set({ enabled: true })
          .where(eq(whatsappContactsTable.id, found.id));
        logger.info({ number: contact.number }, "WhatsApp contact re-enabled");
      }
    }
  } catch (err) {
    logger.error({ err }, "seedWhatsappContacts failed — non-fatal");
  }
}
