import { redirect } from 'next/navigation';
import { getSession, hasAnyPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { listEarningCategories } from '@/server/action/earnings.action';
import { EarningForm } from '@/components/earning-form';

export default async function NewEarningPage() {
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

  const categories = await listEarningCategories();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Create Earning</h1>
        <p className="mt-1 text-slate-500">Add a new earning record to your totals.</p>
      </div>
      <EarningForm categories={categories} mode="create" />
    </div>
  );
}
