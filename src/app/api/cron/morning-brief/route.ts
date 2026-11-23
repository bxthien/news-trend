import { NextResponse } from 'next/server';
import { verifyCronAuth } from '../auth';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { generateMorningBrief } from '@/lib/gemini/client';
import type { RawArticle, RawRepo } from '@/lib/ingestion/types';
import type { TopRepoBriefItem } from '@/lib/supabase/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

export async function GET(request: Request) {
  return handleMorningBrief(request);
}

export async function POST(request: Request) {
  return handleMorningBrief(request);
}

async function handleMorningBrief(request: Request) {
  if (!verifyCronAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let supabase;
    try {
      supabase = createSupabaseServerClient();
    } catch (clientErr) {
      const msg = `Supabase initialization error: ${clientErr instanceof Error ? clientErr.message : String(clientErr)}`;
      console.warn(`[cron/morning-brief] ${msg}`);
      return NextResponse.json({ success: false, error: msg }, { status: 500 });
    }

    // 1. Query top recent articles (up to 15)
    const { data: articlesData, error: articlesErr } = await supabase
      .from('articles')
      .select('*')
      .order('published_at', { ascending: false })
      .limit(15);

    if (articlesErr) {
      console.warn('[cron/morning-brief] Failed to fetch articles:', articlesErr.message);
    }

    // 2. Query top trending repos by stars_today
    const { data: reposData, error: reposErr } = await supabase
      .from('github_repos')
      .select('*')
      .order('stars_today', { ascending: false })
      .order('stars', { ascending: false })
      .limit(10);

    if (reposErr) {
      console.warn('[cron/morning-brief] Failed to fetch github_repos:', reposErr.message);
    }

    const topArticles: RawArticle[] = (articlesData || []).map((a) => ({
      title: a.title,
      url: a.url,
      source: a.source,
      category: a.category,
      excerpt: a.ai_summary || a.excerpt || '',
      published_at: a.published_at,
    }));

    const topRepos: RawRepo[] = (reposData || []).map((r) => ({
      repo_name: r.repo_name,
      url: r.url,
      stars: r.stars,
      stars_today: r.stars_today,
      description: r.ai_vibe_note || r.description || '',
      language: r.language || 'Unknown',
      vibe_tags: r.vibe_tags || [],
    }));

    // 3. Generate synthesized morning brief
    const brief = await generateMorningBrief(topArticles, topRepos);
    const todayDate = new Date().toISOString().slice(0, 10);

    // 4. Map top repos into structured TopRepoBriefItem[]
    const matchedRepos = topRepos.filter((r) =>
      brief.top_repo_ids?.some((id) => id.toLowerCase() === r.repo_name.toLowerCase())
    );
    const finalRepos = matchedRepos.length > 0 ? matchedRepos : topRepos.slice(0, 3);

    const structuredTopRepos: TopRepoBriefItem[] = finalRepos.map((r) => ({
      repo_name: r.repo_name,
      url: r.url,
      stars_today: r.stars_today,
      ai_vibe_note: r.description,
    }));

    // 5. Upsert into morning_briefs table (date is unique)
    const { data: savedBrief, error: upsertErr } = await supabase
      .from('morning_briefs')
      .upsert(
        {
          date: todayDate,
          content_markdown: brief.markdown,
          key_takeaways: brief.key_takeaways,
          top_repos: structuredTopRepos,
        },
        { onConflict: 'date' }
      )
      .select()
      .single();

    if (upsertErr) {
      console.error('[cron/morning-brief] Failed to upsert morning brief:', upsertErr.message);
      return NextResponse.json(
        {
          success: false,
          error: `Failed to save morning brief: ${upsertErr.message}`,
          brief: {
            date: todayDate,
            content_markdown: brief.markdown,
            key_takeaways: brief.key_takeaways,
            top_repos: structuredTopRepos,
          },
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        date: todayDate,
        brief: savedBrief || {
          date: todayDate,
          content_markdown: brief.markdown,
          key_takeaways: brief.key_takeaways,
          top_repos: structuredTopRepos,
        },
      },
      { status: 200 }
    );
  } catch (err) {
    console.error('[cron/morning-brief] Unexpected error:', err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : 'Internal Server Error',
      },
      { status: 500 }
    );
  }
}
