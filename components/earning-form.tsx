'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createEarningRecord, updateEarningRecord } from '@/server/action/earnings.action';

type CategoryOption = { id: number; name: string };

export function EarningForm({
  categories,
  mode,
  record
}: {
  categories: CategoryOption[];
  mode: 'create' | 'edit';
  record?: {
    id: number;
    categoryId: number;
    amount: number;
    note: string | null;
    earnedAt: string;
  };
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function onSubmit(formData: FormData) {
    setError(null);
    const categoryId = Number(formData.get('categoryId'));
    const amount = Number(formData.get('amount'));
    const note = String(formData.get('note') || '');
    const earnedAt = String(formData.get('earnedAt') || '');

    startTransition(async () => {
      try {
        if (mode === 'create') {
          await createEarningRecord({ categoryId, amount, note, earnedAt });
          router.push('/earnings');
          router.refresh();
          return;
        }
        if (!record) {
          throw new Error('NOT_FOUND');
        }
        await updateEarningRecord(record.id, { categoryId, amount, note, earnedAt });
        router.push('/earnings');
        router.refresh();
      } catch {
        setError('Unable to save earning record. Check the values and try again.');
      }
    });
  }

  const defaultDate = record
    ? new Date(record.earnedAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  return (
    <form action={onSubmit} className="space-y-4 rounded-2xl border border-slate-200 bg-white/90 p-6 shadow-sm">
      <div className="space-y-2">
        <Label htmlFor="categoryId">Category</Label>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={record?.categoryId ?? categories[0]?.id}
          className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
          required
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <Input
          id="amount"
          name="amount"
          type="number"
          min="0.01"
          step="0.01"
          defaultValue={record?.amount ?? ''}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="earnedAt">Date</Label>
        <Input id="earnedAt" name="earnedAt" type="date" defaultValue={defaultDate} required />
      </div>
      <div className="space-y-2">
        <Label htmlFor="note">Note</Label>
        <Input id="note" name="note" defaultValue={record?.note ?? ''} placeholder="Optional note" />
      </div>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? 'Saving...' : mode === 'create' ? 'Create Record' : 'Save Changes'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.push('/earnings')}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
