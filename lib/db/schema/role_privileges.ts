import { integer, pgTable, primaryKey } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { roles } from '@/lib/db/schema/roles';
import { privileges } from '@/lib/db/schema/privileges';

export const rolePrivileges = pgTable(
  'role_privileges',
  {
    roleId: integer('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    privilegeId: integer('privilege_id')
      .notNull()
      .references(() => privileges.id, { onDelete: 'cascade' })
  },
  (table) => ({
    pk: primaryKey({ columns: [table.roleId, table.privilegeId] })
  })
);

export const rolePrivilegesRelations = relations(rolePrivileges, ({ one }) => ({
  role: one(roles, {
    fields: [rolePrivileges.roleId],
    references: [roles.id]
  }),
  privilege: one(privileges, {
    fields: [rolePrivileges.privilegeId],
    references: [privileges.id]
  })
}));
