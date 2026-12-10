'use server';

import { and, desc, eq, sql } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db/db';
import { earningRecords } from '@/lib/db/schema/earning_records';
import { earningCategories } from '@/lib/db/schema/earning_categories';
import { users } from '@/lib/db/schema/users';
import { roles } from '@/lib/db/schema/roles';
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

async function requireEarningsWrite() {
  return requireAnyPrivilege([PRIVILEGES.EARNINGS_WRITE, PRIVILEGES.EARNINGS_WRITE_ALL]);
}

async function findCategoryByName(name: string) {
  const normalized = name.trim();
  if (!normalized) {
    return null;
  }
  const rows = await db.select().from(earningCategories);
  return rows.find((row) => row.name.toLowerCase() === normalized.toLowerCase()) ?? null;
}

export async function resolveCategoryId(input: {
  categoryId?: number;
  categoryName?: string;
}) {
  if (input.categoryName?.trim()) {
    const existing = await findCategoryByName(input.categoryName);
    if (existing) {
      return existing.id;
    }
    const [created] = await db
      .insert(earningCategories)
      .values({ name: input.categoryName.trim() })
      .returning({ id: earningCategories.id });
    return created.id;
  }

  if (input.categoryId && Number.isFinite(input.categoryId)) {
    return input.categoryId;
  }

  throw new Error('INVALID_CATEGORY');
}

export async function createEarningCategory(name: string) {
  await requireEarningsWrite();
  const normalized = name.trim();
  if (!normalized) {
    throw new Error('INVALID_INPUT');
  }

  const existing = await findCategoryByName(normalized);
  if (existing) {
    throw new Error('CATEGORY_EXISTS');
  }

  const [created] = await db
    .insert(earningCategories)
    .values({ name: normalized })
    .returning({
      id: earningCategories.id,
      name: earningCategories.name
    });

  revalidatePath('/earnings');
  revalidatePath('/earnings/categories');
  revalidatePath('/earnings/new');
  revalidatePath('/leaderboard');
  return created;
}

export async function updateEarningCategory(id: number, name: string) {
  await requireEarningsWrite();
  const normalized = name.trim();
  if (!normalized) {
    throw new Error('INVALID_INPUT');
  }

  const duplicate = await findCategoryByName(normalized);
  if (duplicate && duplicate.id !== id) {
    throw new Error('CATEGORY_EXISTS');
  }

  await db
    .update(earningCategories)
    .set({ name: normalized })
    .where(eq(earningCategories.id, id));

  revalidatePath('/earnings');
  revalidatePath('/earnings/categories');
  revalidatePath('/earnings/new');
  revalidatePath('/leaderboard');
}

export async function deleteEarningCategory(id: number) {
  await requireEarningsWrite();

  const [inUse] = await db
    .select({ id: earningRecords.id })
    .from(earningRecords)
    .where(eq(earningRecords.categoryId, id))
    .limit(1);

  if (inUse) {
    throw new Error('CATEGORY_IN_USE');
  }

  await db.delete(earningCategories).where(eq(earningCategories.id, id));

  revalidatePath('/earnings');
  revalidatePath('/earnings/categories');
  revalidatePath('/earnings/new');
  revalidatePath('/leaderboard');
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
  categoryId?: number;
  categoryName?: string;
  amount: number;
  note?: string;
  earnedAt?: string;
  userId?: number;
}) {
  const session = await requireEarningsWrite();
  const canWriteAll = session.user.privileges.includes(PRIVILEGES.EARNINGS_WRITE_ALL);
  const userId = canWriteAll && input.userId ? input.userId : Number(session.user.id);

  if (!Number.isFinite(input.amount) || input.amount <= 0) {
    throw new Error('INVALID_AMOUNT');
  }

  const categoryId = await resolveCategoryId({
    categoryId: input.categoryId,
    categoryName: input.categoryName
  });

  await db.insert(earningRecords).values({
    userId,
    categoryId,
    amount: input.amount.toFixed(2),
    note: input.note?.trim() || null,
    earnedAt: input.earnedAt ? new Date(input.earnedAt) : new Date()
  });

  revalidatePath('/earnings');
  revalidatePath('/earnings/categories');
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function updateEarningRecord(
  id: number,
  input: {
    categoryId?: number;
    categoryName?: string;
    amount: number;
    note?: string;
    earnedAt?: string;
  }
) {
  const session = await requireEarningsWrite();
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

  const categoryId = await resolveCategoryId({
    categoryId: input.categoryId,
    categoryName: input.categoryName
  });

  await db
    .update(earningRecords)
    .set({
      categoryId,
      amount: input.amount.toFixed(2),
      note: input.note?.trim() || null,
      earnedAt: input.earnedAt ? new Date(input.earnedAt) : new Date(existing.earnedAt),
      updatedAt: new Date()
    })
    .where(eq(earningRecords.id, id));

  revalidatePath('/earnings');
  revalidatePath('/earnings/categories');
  revalidatePath(`/earnings/${id}/edit`);
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function deleteEarningRecord(id: number) {
  const session = await requireEarningsWrite();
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
    .innerJoin(users, eq(earningRecords.userId, users.id))
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(and(eq(users.isActive, true), eq(roles.excludeFromRanking, false)))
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

  const [me] = await db
    .select({
      excludeFromRanking: roles.excludeFromRanking
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId))
    .limit(1);

  const ranking = await db
    .select({
      userId: users.id,
      name: users.name,
      total: sql<string>`coalesce(sum(${earningRecords.amount}), 0)`
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .leftJoin(earningRecords, eq(users.id, earningRecords.userId))
    .where(and(eq(users.isActive, true), eq(roles.excludeFromRanking, false)))
    .groupBy(users.id, users.name)
    .orderBy(sql`coalesce(sum(${earningRecords.amount}), 0) desc`, users.name);

  const rankedIndex = ranking.findIndex((row) => row.userId === userId);
  const hiddenFromRanking = Boolean(me?.excludeFromRanking);

  return {
    myTotal: Number(mine?.total ?? 0),
    myCount: Number(mine?.count ?? 0),
    myRank: hiddenFromRanking ? null : rankedIndex >= 0 ? rankedIndex + 1 : null,
    participantCount: ranking.length,
    hiddenFromRanking,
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
    .innerJoin(roles, eq(users.roleId, roles.id))
    .leftJoin(earningRecords, eq(users.id, earningRecords.userId))
    .where(and(eq(users.isActive, true), eq(roles.excludeFromRanking, false)))
    .groupBy(users.id, users.name)
    .orderBy(sql`coalesce(sum(${earningRecords.amount}), 0) desc`, users.name);

  return rows.map((row, index) => ({
    rank: index + 1,
    userId: row.userId,
    name: row.name,
    total: Number(row.total)
  }));
}
