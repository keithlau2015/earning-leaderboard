import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/db';
import { users } from '@/lib/db/schema/users';
import { roles } from '@/lib/db/schema/roles';
import { rolePrivileges } from '@/lib/db/schema/role_privileges';
import { privileges } from '@/lib/db/schema/privileges';

export async function loadUserAccess(userId: number) {
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      isActive: users.isActive,
      roleId: users.roleId,
      roleName: roles.name
    })
    .from(users)
    .innerJoin(roles, eq(users.roleId, roles.id))
    .where(eq(users.id, userId))
    .limit(1);

  if (!row || !row.isActive) {
    return null;
  }

  const privilegeRows = await db
    .select({ key: privileges.key })
    .from(rolePrivileges)
    .innerJoin(privileges, eq(rolePrivileges.privilegeId, privileges.id))
    .where(eq(rolePrivileges.roleId, row.roleId));

  return {
    id: String(row.id),
    name: row.name,
    email: row.email,
    roleId: row.roleId,
    roleName: row.roleName,
    privileges: privilegeRows.map((item) => item.key)
  };
}
