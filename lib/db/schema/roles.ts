import { boolean, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from '@/lib/db/schema/users';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';

export const roles = pgTable('roles', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 50 }).notNull().unique(),
  description: text('description'),
  excludeFromRanking: boolean('exclude_from_ranking').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const rolesRelations = relations(roles, ({ many }) => ({
  users: many(users),
  rolePrivileges: many(rolePrivileges)
}));
