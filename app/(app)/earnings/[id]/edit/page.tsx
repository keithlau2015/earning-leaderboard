import { redirect, notFound } from 'next/navigation';
import { getSession, hasAnyPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { getEarningRecord, listEarningCategories } from '@/server/action/earnings.action';
import { EarningForm } from '@/components/earning-form';

export default async function EditEarningPage({
  params
}: {
  params: { id: string };
}) {
  const session = await getSession();
  if (
    !session?.user ||
    !hasAnyPrivilege(session.user.privileges, [
      PRIVILEGES.EARNINGS_WRITE,
      PRIVILEGES.EARNINGS_WRITE_ALL
    ])
  ) {
    redirect('/earnings');
  }

  const id = Number(params.id);
  if (!Number.isFinite(id)) {
    notFound();
  }

  const [record, categories] = await Promise.all([getEarningRecord(id), listEarningCategories()]);
  if (!record) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Edit Earning</h1>
        <p className="mt-1 text-slate-500">Update amount, category, or note for this record.</p>
      </div>
      <EarningForm
        categories={categories}
        mode="edit"
        record={{
          id: record.id,
          categoryId: record.categoryId,
          amount: record.amount,
          note: record.note,
          earnedAt: record.earnedAt
        }}
      />
    </div>
  );
}
