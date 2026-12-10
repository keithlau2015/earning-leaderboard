import { redirect } from 'next/navigation';
import { getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { listUsers } from '@/server/action/users.action';
import { listRolesForSelect } from '@/server/action/roles.action';
import { UserAdmin } from '@/components/user-admin';

export default async function UsersAdminPage() {
  const session = await getSession();
  if (!session?.user || !hasPrivilege(session.user.privileges, PRIVILEGES.USERS_READ)) {
    redirect('/dashboard');
  }

  const [users, roles] = await Promise.all([listUsers(), listRolesForSelect()]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">User Management</h1>
        <p className="mt-1 text-slate-500">Create users and assign roles.</p>
      </div>
      <UserAdmin
        canWrite={hasPrivilege(session.user.privileges, PRIVILEGES.USERS_WRITE)}
        users={users.map((user) => ({
          id: user.id,
          name: user.name,
          email: user.email,
          roleId: user.roleId,
          roleName: user.roleName,
          isActive: user.isActive
        }))}
        roles={roles}
      />
    </div>
  );
}
