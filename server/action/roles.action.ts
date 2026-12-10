'use server';

import { eq, inArray } from 'drizzle-orm';
import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db/db';
import { roles } from '@/lib/db/schema/roles';
import { privileges } from '@/lib/db/schema/privileges';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';
import { requirePrivilege } from '@/lib/auth';
import { PRIVILEGES, SUPERADMIN_ROLE_NAMES } from '@/lib/privileges';
import { grantAllPrivilegesToSuperadminRoles } from '@/lib/sync-privileges';

export async function listRoles() {
  await requirePrivilege(PRIVILEGES.ROLES_READ);
  await grantAllPrivilegesToSuperadminRoles(db as never);

  const roleRows = await db.select().from(roles).orderBy(roles.name);
  const privilegeRows = await db
    .select({
      roleId: rolePrivileges.roleId,
      privilegeId: privileges.id,
      key: privileges.key,
      name: privileges.name
    })
    .from(rolePrivileges)
    .innerJoin(privileges, eq(rolePrivileges.privilegeId, privileges.id));

  return roleRows.map((role) => ({
    ...role,
    privileges: privilegeRows
      .filter((item) => item.roleId === role.id)
      .map((item) => ({ id: item.privilegeId, key: item.key, name: item.name }))
  }));
}

export async function listPrivileges() {
  await requirePrivilege(PRIVILEGES.ROLES_READ);
  return db.select().from(privileges).orderBy(privileges.key);
}

export async function listRolesForSelect() {
  await requirePrivilege(PRIVILEGES.USERS_READ);
  return db
    .select({
      id: roles.id,
      name: roles.name
    })
    .from(roles)
    .orderBy(roles.name);
}

export async function createRole(input: {
  name: string;
  description?: string;
  privilegeIds: number[];
  excludeFromRanking?: boolean;
}) {
  await requirePrivilege(PRIVILEGES.ROLES_WRITE);

  const name = input.name.trim();
  if (!name) {
    throw new Error('INVALID_INPUT');
  }

  const [created] = await db
    .insert(roles)
    .values({
      name,
      description: input.description?.trim() || null,
      excludeFromRanking: Boolean(input.excludeFromRanking)
    })
    .returning({ id: roles.id });

  if (input.privilegeIds.length > 0) {
    await db.insert(rolePrivileges).values(
      input.privilegeIds.map((privilegeId) => ({
        roleId: created.id,
        privilegeId
      }))
    );
  }

  const createdName = name.toLowerCase();
  if (SUPERADMIN_ROLE_NAMES.includes(createdName as (typeof SUPERADMIN_ROLE_NAMES)[number])) {
    await grantAllPrivilegesToSuperadminRoles(db as never);
  }

  revalidatePath('/admin/roles');
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}

export async function updateRole(
  id: number,
  input: {
    name: string;
    description?: string;
    privilegeIds: number[];
    excludeFromRanking?: boolean;
  }
) {
  await requirePrivilege(PRIVILEGES.ROLES_WRITE);

  const roleName = input.name.trim();

  await db
    .update(roles)
    .set({
      name: roleName,
      description: input.description?.trim() || null,
      excludeFromRanking: Boolean(input.excludeFromRanking)
    })
    .where(eq(roles.id, id));

  await db.delete(rolePrivileges).where(eq(rolePrivileges.roleId, id));

  if (input.privilegeIds.length > 0) {
    const existing = await db
      .select({ id: privileges.id })
      .from(privileges)
      .where(inArray(privileges.id, input.privilegeIds));

    if (existing.length > 0) {
      await db.insert(rolePrivileges).values(
        existing.map((item) => ({
          roleId: id,
          privilegeId: item.id
        }))
      );
    }
  }

  if (SUPERADMIN_ROLE_NAMES.includes(roleName.toLowerCase() as (typeof SUPERADMIN_ROLE_NAMES)[number])) {
    await grantAllPrivilegesToSuperadminRoles(db as never);
  }

  revalidatePath('/admin/roles');
  revalidatePath('/leaderboard');
  revalidatePath('/dashboard');
}
