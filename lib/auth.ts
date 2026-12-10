import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth-options';
import { PRIVILEGES, type PrivilegeKey } from '@/lib/privileges';

export function getSession() {
  return getServerSession(authOptions);
}

export async function requireSession() {
  const session = await getSession();
  if (!session?.user) {
    throw new Error('UNAUTHORIZED');
  }
  return session;
}

export async function requirePrivilege(privilege: PrivilegeKey) {
  const session = await requireSession();
  if (!session.user.privileges.includes(privilege)) {
    throw new Error('FORBIDDEN');
  }
  return session;
}

export async function requireAnyPrivilege(required: PrivilegeKey[]) {
  const session = await requireSession();
  const allowed = required.some((privilege) => session.user.privileges.includes(privilege));
  if (!allowed) {
    throw new Error('FORBIDDEN');
  }
  return session;
}

export function hasPrivilege(privileges: string[] | undefined, privilege: PrivilegeKey) {
  return Boolean(privileges?.includes(privilege));
}

export function hasAnyPrivilege(privileges: string[] | undefined, required: PrivilegeKey[]) {
  return required.some((privilege) => Boolean(privileges?.includes(privilege)));
}

export function canAccessOwnEarnings(privileges: string[] | undefined) {
  return hasAnyPrivilege(privileges, [
    PRIVILEGES.EARNINGS_READ,
    PRIVILEGES.EARNINGS_WRITE,
    PRIVILEGES.EARNINGS_WRITE_ALL
  ]);
}
