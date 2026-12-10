'use client';

import Link from 'next/link';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { formatMoney } from '@/lib/utils';
import { deleteEarningRecord, type EarningRecordView } from '@/server/action/earnings.action';

export function EarningsTable({
  records,
  canWrite
}: {
  records: EarningRecordView[];
  canWrite: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const grouped = Object.values(
    records.reduce<Record<string, { categoryName: string; total: number; items: EarningRecordView[] }>>(
      (acc, record) => {
        const key = String(record.categoryId);
        if (!acc[key]) {
          acc[key] = { categoryName: record.categoryName, total: 0, items: [] };
        }
        acc[key].total += record.amount;
        acc[key].items.push(record);
        return acc;
      },
      {}
    )
  );

  function onDelete(id: number) {
    startTransition(async () => {
      await deleteEarningRecord(id);
      router.refresh();
    });
  }

  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 p-10 text-center text-slate-500">
        No earning records yet. Create your first record to appear on the leaderboard.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {grouped.map((group) => (
        <section key={group.categoryName} className="overflow-hidden rounded-2xl border border-slate-200 bg-white/90 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3">
            <h3 className="font-semibold text-slate-900">{group.categoryName}</h3>
            <p className="text-sm font-medium text-teal-800">Category total: {formatMoney(group.total)}</p>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Note</th>
                  {canWrite ? <th className="px-5 py-3 font-medium">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {group.items.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="px-5 py-3">{new Date(item.earnedAt).toLocaleDateString()}</td>
                    <td className="px-5 py-3 font-medium">{formatMoney(item.amount)}</td>
                    <td className="px-5 py-3 text-slate-600">{item.note || '—'}</td>
                    {canWrite ? (
                      <td className="px-5 py-3">
                        <div className="flex gap-2">
                          <Button asChild size="sm" variant="outline">
                            <Link href={`/earnings/${item.id}/edit`}>Edit</Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={pending}
                            onClick={() => onDelete(item.id)}
                          >
                            Delete
                          </Button>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ))}
    </div>
  );
}
