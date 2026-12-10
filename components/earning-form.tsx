'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { createEarningRecord, updateEarningRecord } from '@/server/action/earnings.action';

type CategoryOption = { id: number; name: string };

const NEW_CATEGORY_VALUE = '__new__';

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
  const [categoryMode, setCategoryMode] = useState<'existing' | 'new'>(
    categories.length === 0 ? 'new' : 'existing'
  );
  const [selectedCategoryId, setSelectedCategoryId] = useState(
    String(record?.categoryId ?? categories[0]?.id ?? NEW_CATEGORY_VALUE)
  );
  const [newCategoryName, setNewCategoryName] = useState('');

  function onCategoryChange(value: string) {
    if (value === NEW_CATEGORY_VALUE) {
      setCategoryMode('new');
      setSelectedCategoryId(NEW_CATEGORY_VALUE);
      return;
    }
    setCategoryMode('existing');
    setSelectedCategoryId(value);
  }

  function onSubmit(formData: FormData) {
    setError(null);
    const amount = Number(formData.get('amount'));
    const note = String(formData.get('note') || '');
    const earnedAt = String(formData.get('earnedAt') || '');
    const payload =
      categoryMode === 'new'
        ? { categoryName: newCategoryName.trim(), amount, note, earnedAt }
        : { categoryId: Number(selectedCategoryId), amount, note, earnedAt };

    if (categoryMode === 'new' && !newCategoryName.trim()) {
      setError('Please enter a category name.');
      return;
    }

    startTransition(async () => {
      try {
        if (mode === 'create') {
          await createEarningRecord(payload);
          router.push('/earnings');
          router.refresh();
          return;
        }
        if (!record) {
          throw new Error('NOT_FOUND');
        }
        await updateEarningRecord(record.id, payload);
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
          value={selectedCategoryId}
          onChange={(event) => onCategoryChange(event.target.value)}
          className="flex h-10 w-full rounded-md border border-slate-300 bg-white px-3 text-sm"
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
          <option value={NEW_CATEGORY_VALUE}>+ Create new category</option>
        </select>
      </div>
      {categoryMode === 'new' ? (
        <div className="space-y-2">
          <Label htmlFor="categoryName">New category name</Label>
          <Input
            id="categoryName"
            value={newCategoryName}
            onChange={(event) => setNewCategoryName(event.target.value)}
            placeholder="e.g. Consulting"
            required
          />
        </div>
      ) : null}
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
