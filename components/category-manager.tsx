'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  createEarningCategory,
  deleteEarningCategory,
  updateEarningCategory
} from '@/server/action/earnings.action';

type CategoryRow = { id: number; name: string };

export function CategoryManager({
  categories,
  canWrite
}: {
  categories: CategoryRow[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');

  function mapError(message: string) {
    if (message.includes('CATEGORY_EXISTS')) {
      return 'Category name already exists.';
    }
    if (message.includes('CATEGORY_IN_USE')) {
      return 'Category is used by earning records and cannot be deleted.';
    }
    return 'Unable to update categories.';
  }

  function onCreate(formData: FormData) {
    setError(null);
    startTransition(async () => {
      try {
        await createEarningCategory(String(formData.get('name') || ''));
        router.refresh();
      } catch (err) {
        setError(mapError(err instanceof Error ? err.message : ''));
      }
    });
  }

  function onSave(id: number) {
    setError(null);
    startTransition(async () => {
      try {
        await updateEarningCategory(id, editName);
        setEditingId(null);
        router.refresh();
      } catch (err) {
        setError(mapError(err instanceof Error ? err.message : ''));
      }
    });
  }

  function onDelete(id: number) {
    setError(null);
    startTransition(async () => {
      try {
        await deleteEarningCategory(id);
        router.refresh();
      } catch (err) {
        setError(mapError(err instanceof Error ? err.message : ''));
      }
    });
  }

  return (
    <div className="space-y-6">
      {canWrite ? (
        <form action={onCreate} className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm sm:flex-row sm:items-end">
          <div className="flex-1 space-y-2">
            <Label htmlFor="name">New category</Label>
            <Input id="name" name="name" placeholder="e.g. Consulting" required />
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? 'Saving...' : 'Add Category'}
          </Button>
        </form>
      ) : null}

      {error ? <p className="text-sm text-rose-600">{error}</p> : null}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm">
        {categories.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">No categories yet.</div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {categories.map((category) => (
              <li key={category.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                {editingId === category.id ? (
                  <>
                    <Input
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      className="max-w-sm flex-1"
                    />
                    <Button size="sm" disabled={pending} onClick={() => onSave(category.id)}>
                      Save
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setEditingId(null)}>
                      Cancel
                    </Button>
                  </>
                ) : (
                  <>
                    <span className="flex-1 font-medium text-slate-900">{category.name}</span>
                    {canWrite ? (
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(category.id);
                            setEditName(category.name);
                            setError(null);
                          }}
                        >
                          Rename
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={pending}
                          onClick={() => onDelete(category.id)}
                        >
                          Delete
                        </Button>
                      </div>
                    ) : null}
                  </>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
