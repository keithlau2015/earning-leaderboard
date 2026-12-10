import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth';
import { AppShell } from '@/components/app-shell';

export const dynamic = 'force-dynamic';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session?.user) {
    redirect('/auth/signin');
  }

  return (
    <AppShell
      userName={session.user.name || session.user.email || 'User'}
      roleName={session.user.roleName}
      privileges={session.user.privileges}
    >
      {children}
    </AppShell>
  );
}
