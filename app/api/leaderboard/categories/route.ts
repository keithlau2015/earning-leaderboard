import { NextResponse } from 'next/server';
import { getCategoryTotalsForUser } from '@/server/action/earnings.action';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = Number(searchParams.get('userId'));
    if (!Number.isFinite(userId)) {
      return NextResponse.json({ error: 'Invalid userId' }, { status: 400 });
    }
    const data = await getCategoryTotalsForUser(userId);
    return NextResponse.json(data);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'ERROR';
    if (message === 'UNAUTHORIZED') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (message === 'FORBIDDEN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
    return NextResponse.json({ error: 'Failed to load categories' }, { status: 500 });
  }
}
