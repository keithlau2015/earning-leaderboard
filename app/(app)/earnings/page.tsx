import Link from 'next/link';
import { redirect } from 'next/navigation';
import { canAccessOwnEarnings, getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { listEarningRecords } from '@/server/action/earnings.action';
import { EarningsTable } from '@/components/earnings-table';
import { Button } from '@/components/ui/button';

export default async function EarningsPage() {
  const session = await getSession();
  if (!session?.user || !canAccessOwnEarnings(session.user.privileges)) {
    redirect('/dashboard');
  }

  const records = await listEarningRecords();
  const canWrite =
    hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE) ||
    hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE_ALL);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Earning Records</h1>
          <p className="mt-1 text-slate-500">
            Manage records here. Matching categories are grouped and summed on this page and the leaderboard.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline">
            <Link href="/earnings/categories">Manage Categories</Link>
          </Button>
          {canWrite ? (
            <Button asChild>
              <Link href="/earnings/new">New Record</Link>
            </Button>
          ) : null}
        </div>
      </div>
      <EarningsTable records={records} canWrite={canWrite} />
    </div>
  );
}
