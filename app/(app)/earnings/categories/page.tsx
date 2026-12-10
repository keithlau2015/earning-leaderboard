import Link from 'next/link';
import { redirect } from 'next/navigation';
import { canAccessOwnEarnings, getSession, hasPrivilege } from '@/lib/auth';
import { PRIVILEGES } from '@/lib/privileges';
import { listEarningCategories } from '@/server/action/earnings.action';
import { CategoryManager } from '@/components/category-manager';
import { Button } from '@/components/ui/button';

export default async function CategoriesPage() {
  const session = await getSession();
  if (!session?.user || !canAccessOwnEarnings(session.user.privileges)) {
    redirect('/dashboard');
  }

  const categories = await listEarningCategories();
  const canWrite =
    hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE) ||
    hasPrivilege(session.user.privileges, PRIVILEGES.EARNINGS_WRITE_ALL);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900">Categories</h1>
          <p className="mt-1 text-slate-500">
            Add or rename categories freely. Same-name categories stay summed on the leaderboard.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/earnings">Back to Earnings</Link>
        </Button>
      </div>
      <CategoryManager categories={categories} canWrite={canWrite} />
    </div>
  );
}
