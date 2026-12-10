import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { getDashboardStats } from '@/server/action/earnings.action';
import { formatMoney } from '@/lib/utils';
import { Button } from '@/components/ui/button';

export default async function DashboardPage() {
  const session = await getSession();
  if (!session?.user) {
    redirect('/auth/signin');
  }
  if (!hasPrivilege(session.user.privileges, PRIVILEGES.DASHBOARD_READ)) {
    redirect('/leaderboard');
  }

  const stats = await getDashboardStats();
  const topThree = stats.topThree;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Dashboard</h1>
        <p className="mt-1 text-slate-500">Welcome back, {session.user.name}.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <p className="text-sm text-slate-500">My Total Earnings</p>
          <p className="mt-2 text-3xl font-semibold text-teal-800">{formatMoney(stats.myTotal)}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <p className="text-sm text-slate-500">My Rank</p>
          {stats.hiddenFromRanking || stats.myRank == null ? (
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              Hidden
              <span className="ml-2 text-base font-normal text-slate-500">from ranking</span>
            </p>
          ) : (
            <p className="mt-2 text-3xl font-semibold text-slate-900">
              #{stats.myRank}
              <span className="ml-2 text-base font-normal text-slate-500">
                / {stats.participantCount}
              </span>
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
          <p className="text-sm text-slate-500">My Records</p>
          <p className="mt-2 text-3xl font-semibold text-slate-900">{stats.myCount}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Top Earners</h2>
            <p className="text-sm text-slate-500">Auto-sorted by overall earning totals</p>
          </div>
          {hasPrivilege(session.user.privileges, PRIVILEGES.LEADERBOARD_READ) ? (
            <Button asChild variant="outline">
              <Link href="/leaderboard">Open Leaderboard</Link>
            </Button>
          ) : null}
        </div>
        <div className="space-y-3">
          {topThree.map((row) => (
            <div
              key={row.userId}
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-700 text-sm font-semibold text-white">
                  {row.rank}
                </span>
                <span className="font-medium text-slate-900">{row.name}</span>
              </div>
              <span className="font-semibold text-teal-800">{formatMoney(row.total)}</span>
            </div>
          ))}
        </div>
      </div>

      {hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE) ||
      hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE_ALL) ? (
        <Button asChild>
          <Link href="/earnings/new">Add Earning Record</Link>
        </Button>
      ) : null}
    </div>
  );
}
