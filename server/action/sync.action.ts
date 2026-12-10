'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/db/db';
import { requirePrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { grantAllPrivilegesToSuperadminRoles } from '@/lib/sync-privileges';

export async function syncSuperadminPrivileges() {
  await requirePrivilege(PRIVILEGES.ROLES_WRITE);
  const synced = await grantAllPrivilegesToSuperadminRoles(db as never);
  revalidatePath('/admin/roles');
  revalidatePath('/admin/users');
  return synced;
}
