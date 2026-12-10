'use server';

import { eq } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db/db';
import { users } from '@/lib/db/schema/users';
import { roles } from '@/lib/db/schema/roles';
import { requirePrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';

export async function listUsers() {
  await requirePrivilege(PRIVILEGES.USERS_READ);

  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      roleId: users.roleId,
      roleName: roles.name,
      isActive: users.isActive,
      createdAt: users.createdAt
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .orderBy(users.name);
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
  roleId: number;
}) {
  await requirePrivilege(PRIVILEGES.USERS_WRITE);

  const email = input.email.toLowerCase().trim();
  const name = input.name.trim();
  if (!name || !email || input.password.length < 6) {
    throw new Error('INVALID_INPUT');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  await db.insert(users).values({
    name,
    email,
    passwordHash,
    roleId: input.roleId,
    isActive: true
  });

  revalidatePath('/admin/users');
}

export async function updateUser(
  id: number,
  input: {
    name: string;
    email: string;
    roleId: number;
    isActive: boolean;
    password?: string;
  }
) {
  await requirePrivilege(PRIVILEGES.USERS_WRITE);

  const payload: {
    name: string;
    email: string;
    roleId: number;
    isActive: boolean;
    updatedAt: Date;
    passwordHash?: string;
  } = {
    name: input.name.trim(),
    email: input.email.toLowerCase().trim(),
    roleId: input.roleId,
    isActive: input.isActive,
    updatedAt: new Date()
  };

  if (input.password && input.password.length >= 6) {
    payload.passwordHash = await bcrypt.hash(input.password, 10);
  }

  await db.update(users).set(payload).where(eq(users.id, id));
  revalidatePath('/admin/users');
}
