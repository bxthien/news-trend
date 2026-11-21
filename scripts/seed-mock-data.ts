import { loadEnvConfig } from '@next/env';
import { createSupabaseServerClient } from '../src/lib/supabase/server';
import { MOCK_ARTICLES, MOCK_REPOS, MOCK_BRIEF } from '../src/lib/mock-data';
import type { Database } from '../src/lib/supabase/types';
import type { SupabaseClient } from '@supabase/supabase-js';

export interface SeedResult {
  success: boolean;
  articlesCount: number;
  reposCount: number;
  briefDate: string;
}

export async function seedMockData(
  customClient?: SupabaseClient<Database>
): Promise<SeedResult> {
  const supabase = customClient || createSupabaseServerClient();

  console.log('🌱 Starting seed mock data into Supabase...');

  // 1. Seed Articles
  const { error: articlesError } = await supabase
    .from('articles')
    .upsert(MOCK_ARTICLES, { onConflict: 'url' });

  if (articlesError) {
    console.error('❌ Failed to seed articles:', articlesError);
    throw new Error(`Failed to seed articles: ${articlesError.message}`);
  }
  console.log(`✅ Successfully seeded ${MOCK_ARTICLES.length} articles.`);

  // 2. Seed GitHub Repos
  const { error: reposError } = await supabase
    .from('github_repos')
    .upsert(MOCK_REPOS, { onConflict: 'repo_name' });

  if (reposError) {
    console.error('❌ Failed to seed github_repos:', reposError);
    throw new Error(`Failed to seed github_repos: ${reposError.message}`);
  }
  console.log(`✅ Successfully seeded ${MOCK_REPOS.length} github repos.`);

  // 3. Seed Morning Brief
  const { error: briefError } = await supabase
    .from('morning_briefs')
    .upsert(MOCK_BRIEF, { onConflict: 'date' });

  if (briefError) {
    console.error('❌ Failed to seed morning brief:', briefError);
    throw new Error(`Failed to seed morning brief: ${briefError.message}`);
  }
  console.log(`✅ Successfully seeded morning brief for date: ${MOCK_BRIEF.date}.`);

  return {
    success: true,
    articlesCount: MOCK_ARTICLES.length,
    reposCount: MOCK_REPOS.length,
    briefDate: MOCK_BRIEF.date,
  };
}

// Execute directly if run via CLI
if (
  typeof process !== 'undefined' &&
  process.argv &&
  process.argv[1]?.endsWith('seed-mock-data.ts')
) {
  loadEnvConfig(process.cwd());
  seedMockData()
    .then((result) => {
      console.log('🎉 Seed completed successfully:', result);
      process.exit(0);
    })
    .catch((err) => {
      console.error('💥 Seed process failed:', err);
      process.exit(1);
    });
}
