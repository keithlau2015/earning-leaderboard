import { eq, inArray } from 'drizzle-orm';
import type { NeonHttpDatabase } from 'drizzle-orm/neon-http';
import { privileges } from '@/lib/db/schema/privileges';
import { roles } from '@/lib/db/schema/roles';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';
import { ALL_PRIVILEGES, SUPERADMIN_ROLE_NAMES } from '@/lib/privileges';

type AppDb = NeonHttpDatabase<Record<string, never>>;

export async function syncPrivilegesCatalog(db: AppDb) {
  for (const item of ALL_PRIVILEGES) {
    const [existing] = await db.select().from(privileges).where(eq(privileges.key, item.key)).limit(1);
    if (!existing) {
      await db.insert(privileges).values({
        key: item.key,
        name: item.name,
        description: item.name
      });
      continue;
    }
    if (existing.name !== item.name) {
      await db
        .update(privileges)
        .set({ name: item.name, description: item.name })
        .where(eq(privileges.id, existing.id));
    }
  }

  return db.select().from(privileges);
}

export async function grantAllPrivilegesToSuperadminRoles(db: AppDb) {
  const privilegeRows = await syncPrivilegesCatalog(db);
  const superadminRoles = await db
    .select()
    .from(roles)
    .where(inArray(roles.name, [...SUPERADMIN_ROLE_NAMES]));

  for (const role of superadminRoles) {
    await db.delete(rolePrivileges).where(eq(rolePrivileges.roleId, role.id));
    if (privilegeRows.length === 0) {
      continue;
    }
    await db.insert(rolePrivileges).values(
      privilegeRows.map((privilege) => ({
        roleId: role.id,
        privilegeId: privilege.id
      }))
    );
    await db
      .update(roles)
      .set({
        excludeFromRanking: true,
        description: 'Full system access, hidden from ranking'
      })
      .where(eq(roles.id, role.id));
  }

  return superadminRoles.map((role) => role.name);
}
