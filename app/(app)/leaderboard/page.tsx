import { redirect } from 'next/navigation';
import { getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import {
  getCategoryTotalsForUser,
  getLeaderboard,
  getOverallCategoryTotals
} from '@/server/action/earnings.action';
import { LeaderboardPanel } from '@/components/leaderboard-panel';

export default async function LeaderboardPage() {
  const session = await getSession();
  if (!session?.user || !hasPrivilege(session.user.privileges, PRIVILEGES.LEADERBOARD_READ)) {
    redirect('/dashboard');
  }

  const leaderboard = await getLeaderboard();
  const selectedUserId = Number(session.user.id);
  const [overallCategories, userCategories] = await Promise.all([
    getOverallCategoryTotals(),
    getCategoryTotalsForUser(selectedUserId)
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-slate-900">Leaderboard</h1>
        <p className="mt-1 text-slate-500">
          Click a person to inspect category share. Same-category records are summed automatically.
        </p>
      </div>
      <LeaderboardPanel
        rows={leaderboard}
        overallCategories={overallCategories}
        initialUserId={selectedUserId}
        initialUserCategories={userCategories}
      />
    </div>
  );
}
