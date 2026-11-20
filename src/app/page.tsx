import React from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import FeedView from '@/components/FeedView';
import AntdRegistry from '@/components/AntdRegistry';
import { Article, GitHubRepo, MorningBrief } from '@/lib/supabase/types';

export const revalidate = 60;

export default async function Home() {
  let articles: Article[] = [];
  let repos: GitHubRepo[] = [];
  let brief: MorningBrief | null = null;

  try {
    const supabase = createSupabaseServerClient();

    const [articlesRes, reposRes, briefRes] = await Promise.all([
      supabase
        .from('articles')
        .select('*')
        .order('published_at', { ascending: false })
        .limit(60),
      supabase
        .from('github_repos')
        .select('*')
        .order('stars_today', { ascending: false })
        .limit(30),
      supabase
        .from('morning_briefs')
        .select('*')
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);

    if (articlesRes.data) {
      articles = articlesRes.data as Article[];
    }
    if (reposRes.data) {
      repos = reposRes.data as GitHubRepo[];
    }
    if (briefRes.data) {
      brief = briefRes.data as MorningBrief;
    }
  } catch (err) {
    // If Supabase is unconfigured or network is unavailable, gracefully fall back
    console.warn(
      '[Dashboard Page] Supabase unconfigured or offline, falling back to empty state:',
      err
    );
  }

  return (
    <AntdRegistry>
      <FeedView
        initialArticles={articles}
        initialRepos={repos}
        initialBrief={brief}
      />
    </AntdRegistry>
  );
}
