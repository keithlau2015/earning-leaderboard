import { pgTable, serial, text, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';

export const privileges = pgTable('privileges', {
  id: serial('id').primaryKey(),
  key: varchar('key', { length: 80 }).notNull().unique(),
  name: varchar('name', { length: 120 }).notNull(),
  description: text('description')
});

export const privilegesRelations = relations(privileges, ({ many }) => ({
  rolePrivileges: many(rolePrivileges)
}));
