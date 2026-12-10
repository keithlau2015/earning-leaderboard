import { pgTable, serial, timestamp, varchar } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { earningRecords } from '@/lib/db/schema/earning_records';

export const earningCategories = pgTable('earning_categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 80 }).notNull().unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull()
});

export const earningCategoriesRelations = relations(earningCategories, ({ many }) => ({
  earningRecords: many(earningRecords)
}));
