'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createUser, updateUser } from '@/server/action/users.action';

type UserRow = {
  id: number;
  name: string;
  email: string;
  roleId: number;
  roleName: string;
  isActive: boolean;
};

type RoleOption = { id: number; name: string };

export function UserAdmin({
  users,
  roles,
  canWrite
}: {
  users: UserRow[];
  roles: RoleOption[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await createUser({
          name: String(formData.get('name') || ''),
          email: String(formData.get('email') || ''),
          password: String(formData.get('password') || ''),
          roleId: Number(formData.get('roleId'))
        });
        router.refresh();
      } catch {
        setError('Unable to create user.');
      }
    });
  }

  function onToggle(user: UserRow) {
    startTransition(async () => {
      await updateUser(user.id, {
        name: user.name,
        email: user.email,
        roleId: user.roleId,
        isActive: !user.isActive
      });
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {canWrite ? (
        <form action={onCreate} className="grid gap-4 rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm md:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" minLength={6} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="roleId">Role</Label>
            <select
              id="roleId"
              name="roleId"
              className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
              defaultValue={roles[0]?.id}
              required
            >
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          {error ? <p className="text-sm text-rose-600 md:col-span-2">{error}</p> : null}
          <div className="md:col-span-2">
            <Button type="submit" disabled={pending}>
              {pending ? 'Saving...' : 'Create User'}
            </Button>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-500">
            <tr>
              <th className="px-5 py-3 font-medium">Name</th>
              <th className="px-5 py-3 font-medium">Email</th>
              <th className="px-5 py-3 font-medium">Role</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {canWrite ? <th className="px-5 py-3 font-medium">Actions</th> : null}
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-t border-slate-100">
                <td className="px-5 py-3">{user.name}</td>
                <td className="px-5 py-3">{user.email}</td>
                <td className="px-5 py-3">{user.roleName}</td>
                <td className="px-5 py-3">{user.isActive ? 'Active' : 'Disabled'}</td>
                {canWrite ? (
                  <td className="px-5 py-3">
                    <Button size="sm" variant="outline" disabled={pending} onClick={() => onToggle(user)}>
                      {user.isActive ? 'Disable' : 'Enable'}
                    </Button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
