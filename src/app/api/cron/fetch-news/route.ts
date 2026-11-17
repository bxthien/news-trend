import { NextResponse } from 'next/server';
import { verifyCronAuth } from '../auth';
import { syncAllFeeds } from '@/lib/ingestion/sync-service';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  return handleFetchNews(request);
}

export async function POST(request: Request) {
  return handleFetchNews(request);
}

async function handleFetchNews(request: Request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const result = await syncAllFeeds();
    const isPersistenceFailure =
      result.errors.length > 0 &&
      result.articlesInserted === 0 &&
      result.reposInserted === 0;

    return NextResponse.json(
      {
        success: result.errors.length === 0,
        timestamp: new Date().toISOString(),
        ...result,
      },
      { status: isPersistenceFailure ? 500 : 200 }
    );
  } catch (err) {
    console.error('[cron/fetch-news] Unexpected error during feed sync:', err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Internal Server Error',
      },
      { status: 500 }
    );
  }
}
