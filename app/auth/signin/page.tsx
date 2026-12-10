import { Suspense } from 'react';
import { SignInForm } from '@/components/signin-form';

export default function SignInPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[radial-gradient(circle_at_top,#ccfbf1,transparent_35%),linear-gradient(160deg,#f8fafc_0%,#e2e8f0_100%)] px-4">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white/90 p-8 shadow-xl backdrop-blur">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-teal-700">EarnBoard</p>
        <h1 className="mt-3 text-3xl font-semibold text-slate-900">Sign in</h1>
        <p className="mt-2 text-sm text-slate-500">
          Access your dashboard, earnings, and the live leaderboard.
        </p>
        <div className="mt-8">
          <Suspense fallback={<div className="text-sm text-slate-500">Loading...</div>}>
            <SignInForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}
