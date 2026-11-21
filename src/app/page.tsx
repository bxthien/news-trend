import React from 'react';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import FeedView from '@/components/FeedView';
import AntdRegistry from '@/components/AntdRegistry';
import { Article, GitHubRepo, MorningBrief } from '@/lib/supabase/types';
import { getInitialDashboardData } from '@/lib/mock-data';

export const revalidate = 60;

export default async function Home() {
  let articles: Article[] = [];
  let repos: GitHubRepo[] = [];
  let brief: MorningBrief | null = null;
  let isDemo = false;

  const hasSupabaseUrl = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
  );
  const hasSupabaseKey = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY
  );

  if (hasSupabaseUrl && hasSupabaseKey) {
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

      if (articlesRes.error) {
        console.warn('[Page] Supabase articles error:', articlesRes.error);
      }
      if (reposRes.error) {
        console.warn('[Page] Supabase repos error:', reposRes.error);
      }
      if (briefRes.error) {
        console.warn('[Page] Supabase brief error:', briefRes.error);
      }

      if (articlesRes.data && articlesRes.data.length > 0) {
        articles = articlesRes.data as Article[];
      }
      if (reposRes.data && reposRes.data.length > 0) {
        repos = reposRes.data as GitHubRepo[];
      }
      if (briefRes.data) {
        brief = briefRes.data as MorningBrief;
      }
    } catch (err) {
      console.warn(
        '[Dashboard Page] Supabase error during live query, falling back to mock data:',
        err
      );
    }
  }

  // If Supabase credentials are missing or live query returns 0 rows, seamlessly hydrate with mock data
  if (articles.length === 0 && repos.length === 0) {
    const demoData = getInitialDashboardData();
    articles = demoData.articles;
    repos = demoData.repos;
    brief = demoData.brief;
    isDemo = true;
  }

  return (
    <AntdRegistry>
      <FeedView
        initialArticles={articles}
        initialRepos={repos}
        initialBrief={brief}
        isDemo={isDemo}
      />
    </AntdRegistry>
  );
}
