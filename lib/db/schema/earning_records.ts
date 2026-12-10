import { integer, numeric, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { users } from '@/lib/db/schema/users';
import { earningCategories } from '@/lib/db/schema/earning_categories';

export const earningRecords = pgTable('earning_records', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  categoryId: integer('category_id')
    .notNull()
    .references(() => earningCategories.id, { onDelete: 'restrict' }),
  amount: numeric('amount', { precision: 14, scale: 2 }).notNull(),
  note: text('note'),
  earnedAt: timestamp('earned_at', { withTimezone: true }).defaultNow().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
});

export const earningRecordsRelations = relations(earningRecords, ({ one }) => ({
  user: one(users, {
    fields: [earningRecords.userId],
    references: [users.id]
  }),
  category: one(earningCategories, {
    fields: [earningRecords.categoryId],
    references: [earningCategories.id]
  })
}));
