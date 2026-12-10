'use server';

import { and, desc, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db/db';
import { earningRecords } from '@/lib/db/schema/earning_records';
import { earningCategories } from '@/lib/db/schema/earning_categories';
import { users } from '@/lib/db/schema/users';
import { requireAnyPrivilege, requirePrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';

const EARNINGS_ACCESS = [
  PRIVILEGES.EARNINGS_READ,
  PRIVILEGES.EARNINGS_WRITE,
  PRIVILEGES.EARNINGS_WRITE_ALL
] as const;

export type EarningRecordView = {
  id: number;
  amount: number;
  note: string | null;
  earnedAt: string;
  categoryId: number;
  categoryName: string;
  userId: number;
  userName: string;
};

export async function listEarningCategories() {
  await requireAnyPrivilege([...EARNINGS_ACCESS]);
  return db
    .select({
      id: earningCategories.id,
      name: earningCategories.name
    })
    .from(earningCategories)
    .orderBy(earningCategories.name);
}

export async function listEarningRecords(targetUserId?: number) {
  const session = await requireAnyPrivilege([...EARNINGS_ACCESS]);
  const canSeeAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  const userId = canSeeAll && targetUserId ? targetUserId : Number(session.user.id);

  const rows = await db
    .select({
      id: earningRecords.id,
      amount: earningRecords.amount,
      note: earningRecords.note,
      earnedAt: earningRecords.earnedAt,
      categoryId: earningRecords.categoryId,
      categoryName: earningCategories.name,
      userId: earningRecords.userId,
      userName: users.name
    })
    .from(earningRecords)
    .innerJoin(earningCategories, eq(earningRecords.categoryId, earningCategories.id))
    .innerJoin(users, eq(earningRecords.userId, users.id))
    .where(eq(earningRecords.userId, userId))
    .orderBy(desc(earningRecords.earnedAt), desc(earningRecords.id));

  return rows.map((row) => ({
    ...row,
    amount: Number(row.amount),
    earnedAt: row.earnedAt.toISOString()
  })) satisfies EarningRecordView[];
}

export async function getEarningRecord(id: number) {
  const session = await requireAnyPrivilege([...EARNINGS_ACCESS]);
  const [row] = await db
    .select({
      id: earningRecords.id,
      amount: earningRecords.amount,
      note: earningRecords.note,
      earnedAt: earningRecords.earnedAt,
      categoryId: earningRecords.categoryId,
      categoryName: earningCategories.name,
      userId: earningRecords.userId,
      userName: users.name
    })
    .from(earningRecords)
    .innerJoin(earningCategories, eq(earningRecords.categoryId, earningCategories.id))
    .innerJoin(users, eq(earningRecords.userId, users.id))
    .where(eq(earningRecords.id, id))
    .limit(1);

  if (!row) {
    return null;
  }

  const canSeeAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  if (!canSeeAll && row.userId !== Number(session.user.id)) {
    throw new Error('FORBIDDEN');
  }

  return {
    ...row,
    amount: Number(row.amount),
    earnedAt: row.earnedAt.toISOString()
  } satisfies EarningRecordView;
}

export async function createEarningRecord(input: {
  categoryId: number;
  amount: number;
  note?: string;
  earnedAt?: string;
  userId?: number;
}) {
  const session = await requireAnyPrivilege([
    PRIVILEGES.EARNINGS_WRITE,
    PRIVILEGES.EARNINGS_WRITE_ALL
  ]);
  const canWriteAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  const userId = canWriteAll && input.userId ? input.userId : Number(session.user.id);

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('INVALID_AMOUNT');
  }

  await db.insert(earningRecords).values({
    userId,
    categoryId: input.categoryId,
    amount: input.amount.toFixed(2),
    note: input.note?.trim() || null,
    earnedAt: input.earnedAt ? new Date(input.earnedAt) : new Date()
  });

  revalidatePath('/earnings');
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function updateEarningRecord(
  id: number,
  input: {
    categoryId: number;
    amount: number;
    note?: string;
    earnedAt?: string;
  }
) {
  const session = await requireAnyPrivilege([
    PRIVILEGES.EARNINGS_WRITE,
    PRIVILEGES.EARNINGS_WRITE_ALL
  ]);
  const existing = await getEarningRecord(id);
  if (!existing) {
    throw new Error('NOT_FOUND');
  }

  const canWriteAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  if (!canWriteAll && existing.userId !== Number(session.user.id)) {
    throw new Error('FORBIDDEN');
  }

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('INVALID_AMOUNT');
  }

  await db
    .update(earningRecords)
    .set({
      categoryId: input.categoryId,
      amount: input.amount.toFixed(2),
      note: input.note?.trim() || null,
      earnedAt: input.earnedAt ? new Date(input.earnedAt) : new Date(existing.earnedAt),
      updatedAt: new Date()
    })
    .where(eq(earningRecords.id, id));

  revalidatePath('/earnings');
  revalidatePath(`/earnings/${id}/edit`);
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function deleteEarningRecord(id: number) {
  const session = await requireAnyPrivilege([
    PRIVILEGES.EARNINGS_WRITE,
    PRIVILEGES.EARNINGS_WRITE_ALL
  ]);
  const existing = await getEarningRecord(id);
  if (!existing) {
    throw new Error('NOT_FOUND');
  }

  const canWriteAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  if (!canWriteAll && existing.userId !== Number(session.user.id)) {
    throw new Error('FORBIDDEN');
  }

  await db.delete(earningRecords).where(eq(earningRecords.id, id));
  revalidatePath('/earnings');
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function getCategoryTotalsForUser(userId: number) {
  await requirePrivilege(PRIVILEGES.LEADERBOARD_READ);

  const rows = await db
    .select({
      categoryId: earningCategories.id,
      categoryName: earningCategories.name,
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`
    })
    .from(earningRecords)
    .innerJoin(earningCategories, eq(earningRecords.categoryId, earningCategories.id))
    .where(eq(earningRecords.userId, userId))
    .groupBy(earningCategories.id, earningCategories.name)
    .orderBy(sql`sum(${earningRecords.amount}) desc`);

  return rows.map((row) => ({
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    total: Number(row.total)
  }));
}

export async function getOverallCategoryTotals() {
  await requirePrivilege(PRIVILEGES.LEADERBOARD_READ);

  const rows = await db
    .select({
      categoryId: earningCategories.id,
      categoryName: earningCategories.name,
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`
    })
    .from(earningRecords)
    .innerJoin(earningCategories, eq(earningRecords.categoryId, earningCategories.id))
    .groupBy(earningCategories.id, earningCategories.name)
    .orderBy(sql`sum(${earningRecords.amount}) desc`);

  return rows.map((row) => ({
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    total: Number(row.total)
  }));
}

export async function getDashboardStats() {
  const session = await requirePrivilege(PRIVILEGES.DASHBOARD_READ);
  const userId = Number(session.user.id);

  const [mine] = await db
    .select({
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`,
      count: sql<number>`count(*)::int`
    })
    .from(earningRecords)
    .where(eq(earningRecords.userId, userId));

  const ranking = await db
    .select({
      userId: users.id,
      name: users.name,
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`
    })
    .from(users)
    .leftJoin(earningRecords, eq(users.id, earningRecords.userId))
    .where(eq(users.isActive, true))
    .groupBy(users.id, users.name)
    .orderBy(sql`coalesce(sum(${earningRecords.amount}), 0) desc`, users.name);

  const myRank = ranking.findIndex((row) => row.userId === userId) + 1;

  return {
    myTotal: Number(mine?.total ?? 0),
    myCount: Number(mine?.count ?? 0),
    myRank: myRank || ranking.length,
    participantCount: ranking.length,
    topThree: ranking.slice(0, 3).map((row, index) => ({
      rank: index + 1,
      userId: row.userId,
      name: row.name,
      total: Number(row.total)
    }))
  };
}

export async function getLeaderboard() {
  await requirePrivilege(PRIVILEGES.LEADERBOARD_READ);

  const rows = await db
    .select({
      userId: users.id,
      name: users.name,
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`
    })
    .from(users)
    .leftJoin(earningRecords, eq(users.id, earningRecords.userId))
    .where(and(eq(users.isActive, true)))
    .groupBy(users.id, users.name)
    .orderBy(sql`coalesce(sum(${earningRecords.amount}), 0) desc`, users.name);

  return rows.map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    name: row.name,
    total: Number(row.total)
  }));
}
