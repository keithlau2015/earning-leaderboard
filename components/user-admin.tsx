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
  canCreate,
  canEdit
}: {
  users: UserRow[];
  roles: RoleOption[];
  canCreate: boolean;
  canEdit: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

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

  function onUpdate(userId: number, formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await updateUser(userId, {
          name: String(formData.get('name') || ''),
          email: String(formData.get('email') || ''),
          roleId: Number(formData.get('roleId')),
          isActive: formData.get('isActive') === 'on',
          password: String(formData.get('password') || '') || undefined
        });
        setEditingId(null);
        router.refresh();
      } catch {
        setError('Unable to update user.');
      }
    });
  }

  return (
    <div className="space-y-6">
      {canCreate ? (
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

      {!canCreate && error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="space-y-3">
        {users.map((user) => {
          if (canEdit && editingId === user.id) {
            return (
              <form
                key={user.id}
                action={(formData) => onUpdate(user.id, formData)}
                className="grid gap-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm md:grid-cols-2"
              >
                <div className="space-y-2">
                  <Label htmlFor={`edit-name-${user.id}`}>Name</Label>
                  <Input id={`edit-name-${user.id}`} name="name" defaultValue={user.name} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`edit-email-${user.id}`}>Email</Label>
                  <Input
                    id={`edit-email-${user.id}`}
                    name="email"
                    type="email"
                    defaultValue={user.email}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`edit-password-${user.id}`}>New password</Label>
                  <Input
                    id={`edit-password-${user.id}`}
                    name="password"
                    type="password"
                    minLength={6}
                    placeholder="Leave blank to keep current"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor={`edit-role-${user.id}`}>Role</Label>
                  <select
                    id={`edit-role-${user.id}`}
                    name="roleId"
                    className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
                    defaultValue={user.roleId}
                    required
                  >
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700 md:col-span-2">
                  <input
                    type="checkbox"
                    name="isActive"
                    defaultChecked={user.isActive}
                    className="rounded border-slate-300"
                  />
                  Active account
                </label>
                <div className="flex gap-2 md:col-span-2">
                  <Button type="submit" disabled={pending}>
                    Save Changes
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </form>
            );
          }

          return (
            <div
              key={user.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/90 px-5 py-4 shadow-sm"
            >
              <div>
                <p className="font-medium text-slate-900">{user.name}</p>
                <p className="text-sm text-slate-500">
                  {user.email} · {user.roleName} · {user.isActive ? 'Active' : 'Disabled'}
                </p>
              </div>
              {canEdit ? (
                <Button size="sm" variant="outline" onClick={() => setEditingId(user.id)}>
                  Edit
                </Button>
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
