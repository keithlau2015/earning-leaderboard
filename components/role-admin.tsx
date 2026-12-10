'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createRole, updateRole } from '@/server/action/roles.action';

type PrivilegeOption = { id: number; key: string; name: string };
type RoleRow = {
  id: number;
  name: string;
  description: string | null;
  excludeFromRanking: boolean;
  privileges: PrivilegeOption[];
};

export function RoleAdmin({
  roles,
  privileges,
  canWrite
}: {
  roles: RoleRow[];
  privileges: PrivilegeOption[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  function onCreate(formData: FormData) {
    setError(null);
    const privilegeIds = privileges
      .filter((item) => formData.get(`privilege-${item.id}`) === 'on')
      .map((item) => item.id);

    startTransition(async () => {
      try {
        await createRole({
          name: String(formData.get('name') || ''),
          description: String(formData.get('description') || ''),
          privilegeIds,
          excludeFromRanking: formData.get('excludeFromRanking') === 'on'
        });
        router.refresh();
      } catch {
        setError('Unable to create role.');
      }
    });
  }

  function onUpdate(roleId: number, formData: FormData) {
    setError(null);
    const privilegeIds = privileges
      .filter((item) => formData.get(`privilege-${item.id}`) === 'on')
      .map((item) => item.id);

    startTransition(async () => {
      try {
        await updateRole(roleId, {
          name: String(formData.get('name') || ''),
          description: String(formData.get('description') || ''),
          privilegeIds,
          excludeFromRanking: formData.get('excludeFromRanking') === 'on'
        });
        setEditingId(null);
        router.refresh();
      } catch {
        setError('Unable to update role.');
      }
    });
  }

  return (
    <div className="space-y-6">
      {canWrite ? (
        <form action={onCreate} className="space-y-4 rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <h3 className="font-semibold text-slate-900">Create Role</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Name</Label>
              <Input id="name" name="name" required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Input id="description" name="description" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" name="excludeFromRanking" className="rounded border-slate-300" />
            Hide this role from leaderboard ranking
          </label>
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {privileges.map((item) => (
              <label key={item.id} className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" name={`privilege-${item.id}`} className="rounded border-slate-300" />
                {item.name}
              </label>
            ))}
          </div>
          {error ? <p className="text-sm text-rose-600">{error}</p> : null}
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : 'Create Role'}
          </Button>
        </form>
      ) : null}

      <div className="space-y-4">
        {roles.map((role) => {
          const selected = new Set(role.privileges.map((item) => item.id));
          if (canWrite && editingId === role.id) {
            return (
              <form
                key={role.id}
                action={(formData) => onUpdate(role.id, formData)}
                className="space-y-4 rounded-2xl border border-teal-200 bg-white p-5 shadow-sm"
              >
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor={`edit-name-${role.id}`}>Name</Label>
                    <Input id={`edit-name-${role.id}`} name="name" defaultValue={role.name} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor={`edit-description-${role.id}`}>Description</Label>
                    <Input
                      id={`edit-description-${role.id}`}
                      name="description"
                      defaultValue={role.description ?? ''}
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    name="excludeFromRanking"
                    defaultChecked={role.excludeFromRanking}
                    className="rounded border-slate-300"
                  />
                  Hide this role from leaderboard ranking
                </label>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {privileges.map((item) => (
                    <label key={item.id} className="flex items-center gap-2 text-sm text-slate-700">
                      <input
                        type="checkbox"
                        name={`privilege-${item.id}`}
                        defaultChecked={selected.has(item.id)}
                        className="rounded border-slate-300"
                      />
                      {item.name}
                    </label>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Button type="submit" disabled={pending}>
                    Save
                  </Button>
                  <Button type="button" variant="secondary" onClick={() => setEditingId(null)}>
                    Cancel
                  </Button>
                </div>
              </form>
            );
          }

          return (
            <div key={role.id} className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{role.name}</h3>
                    {role.excludeFromRanking ? (
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                        Hidden from ranking
                      </span>
                    ) : null}
                  </div>
                  <p className="text-sm text-slate-500">{role.description || 'No description'}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {role.privileges.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800"
                      >
                        {item.name}
                      </span>
                    ))}
                  </div>
                </div>
                {canWrite ? (
                  <Button size="sm" variant="outline" onClick={() => setEditingId(role.id)}>
                    Edit
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
