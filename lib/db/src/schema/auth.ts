import { pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

// Users table — synced from Supabase Auth on first login.
// Supabase manages credentials; we store role and display info here.
export const usersTable = pgTable('users', {
  id: varchar('id').primaryKey(), // Supabase UUID (sub)
  email: varchar('email').unique(),
  firstName: varchar('first_name'),
  lastName: varchar('last_name'),
  phone: varchar('phone'),
  profileImageUrl: varchar('profile_image_url'),
  role: varchar('role').notNull().default('customer'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type UpsertUser = typeof usersTable.$inferInsert;
export type User = typeof usersTable.$inferSelect;
