import { redirect } from 'next/navigation';
import { getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { listPrivileges, listRoles } from '@/server/action/roles.action';
import { RoleAdmin } from '@/components/role-admin';

export default async function RolesAdminPage() {
  const session = await getSession();
  if (!session?.user || !hasPrivilege(session.user.privileges, PRIVILEGES.ROLES_READ)) {
    redirect('/dashboard');
  }

  const [roles, privileges] = await Promise.all([listRoles(), listPrivileges()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Roles & Privileges</h1>
        <p className="mt-1 text-slate-500">Control what each role can access across the app.</p>
      </div>
      <RoleAdmin
        canWrite={hasPrivilege(session.user.privileges, PRIVILEGES.ROLES_WRITE)}
        roles={roles}
        privileges={privileges}
      />
    </div>
  );
}
