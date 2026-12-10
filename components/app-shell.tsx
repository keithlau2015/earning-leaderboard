'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import {
  LayoutDashboard,
  Trophy,
  Wallet,
  Tags,
  Users,
  Shield,
  LogOut
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { PRIVILEGES, type PrivilegeKey } from '@/lib/privileges';

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  privileges: PrivilegeKey[];
};

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, privileges: [PRIVILEGES.DASHBOARD_READ] },
  { href: '/leaderboard', label: 'Leaderboard', icon: Trophy, privileges: [PRIVILEGES.LEADERBOARD_READ] },
  {
    href: '/earnings',
    label: 'Earnings',
    icon: Wallet,
    privileges: [PRIVILEGES.EARNINGS_READ, PRIVILEGES.EARNINGS_WRITE, PRIVILEGES.EARNINGS_WRITE_ALL]
  },
  {
    href: '/earnings/categories',
    label: 'Categories',
    icon: Tags,
    privileges: [PRIVILEGES.EARNINGS_READ, PRIVILEGES.EARNINGS_WRITE, PRIVILEGES.EARNINGS_WRITE_ALL]
  },
  { href: '/admin/users', label: 'Users', icon: Users, privileges: [PRIVILEGES.USERS_READ] },
  { href: '/admin/roles', label: 'Roles', icon: Shield, privileges: [PRIVILEGES.ROLES_READ] }
];

export function AppShell({
  children,
  userName,
  roleName,
  privileges
}: {
  children: React.ReactNode;
  userName: string;
  roleName: string;
  privileges: string[];
}) {
  const pathname = usePathname();
  const visibleItems = navItems.filter((item) =>
    item.privileges.some((privilege) => privileges.includes(privilege))
  );

  function isActive(href: string) {
    if (href === '/earnings') {
      return (
        pathname === '/earnings' ||
        pathname.startsWith('/earnings/new') ||
        /^\/earnings\/\d+(\/|$)/.test(pathname)
      );
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top_left,#d8f3ef,transparent_40%),radial-gradient(circle_at_bottom_right,#e8eef7,transparent_35%),linear-gradient(180deg,#f7fafc_0%,#eef3f7_100%)]">
      <div className="mx-auto flex min-h-screen max-w-7xl gap-6 px-4 py-6 lg:px-8">
        <aside className="hidden w-64 shrink-0 flex-col rounded-2xl border border-slate-200/80 bg-white/80 p-5 shadow-sm backdrop-blur md:flex">
          <div className="mb-8">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">EarnBoard</p>
            <h1 className="mt-2 text-xl font-semibold text-slate-900">Earning Hub</h1>
          </div>
          <nav className="flex flex-1 flex-col gap-1">
            {visibleItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-teal-700 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-6 border-t border-slate-200 pt-4">
            <p className="truncate text-sm font-medium text-slate-900">{userName}</p>
            <p className="text-xs text-slate-500">{roleName}</p>
            <Button
              variant="ghost"
              className="mt-3 w-full justify-start px-2"
              onClick={() => signOut({ callbackUrl: '/auth/signin' })}
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </div>
        </aside>
        <main className="flex-1">
          <div className="mb-4 flex gap-2 overflow-x-auto md:hidden">
            {visibleItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'whitespace-nowrap rounded-full px-3 py-1.5 text-sm',
                  isActive(item.href) ? 'bg-teal-700 text-white' : 'bg-white text-slate-700'
                )}
              >
                {item.label}
              </Link>
            ))}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
}
