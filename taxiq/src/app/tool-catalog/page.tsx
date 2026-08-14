import React from 'react';
import type { Metadata } from 'next';
import AppLayout from '@/components/AppLayout';
import ToolCatalogClient from './components/ToolCatalogClient';
import { getSession } from '@/lib/auth/session';
import { getCatalog, getCategories } from '@/lib/data/tools';
import { ErrorState } from '@/components/states/DataStates';
import { SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Tool Catalog | TaxIQ Africa',
  description:
    '56 tools across 9 categories for Rwanda, Kenya, Uganda, and Tanzania — tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance.',
  alternates: { canonical: `${SITE_ORIGIN}/tool-catalog` },
};

/**
 * Server Component.
 *
 * The catalog is public — a signed-out visitor sees every tool with the paid
 * ones marked locked, which is the point of a catalog. So this uses
 * getSession() rather than guardPage(): no session simply means role 'free'.
 *
 * 2 queries, both server-side. The heading counts are derived from the rows
 * instead of the hardcoded "47 tools across 10 categories" (it is 56 across 9).
 */
export default async function ToolCatalogPage() {
  const session = await getSession();
  const role = session?.role ?? 'free';

  let tools = null;
  let categories: string[] = [];
  let failed = false;
  try {
    [tools, categories] = await Promise.all([
      getCatalog(role, session?.id ?? null),
      getCategories(),
    ]);
  } catch (err) {
    console.error('[tool-catalog] load failed:', err);
    failed = true;
  }

  return (
    <AppLayout>
      <div className="max-w-screen-2xl mx-auto px-4 lg:px-8 xl:px-10 2xl:px-16 py-10">
        <div className="mb-8">
          <h1 className="font-display font-bold text-3xl md:text-4xl text-foreground">
            Tool Catalog
          </h1>
          <p className="text-muted-foreground mt-2">
            {tools
              ? `${tools.length} tools across ${categories.length} categories · Rwanda, Kenya, Uganda, Tanzania`
              : 'Rwanda, Kenya, Uganda, Tanzania'}
          </p>
        </div>

        {failed || !tools ? (
          <div className="bg-card border border-border rounded-2xl">
            <ErrorState
              title="The catalog did not load"
              body="We could not reach the tool registry just now. Reload to try again."
            />
          </div>
        ) : (
          <ToolCatalogClient tools={tools} categories={categories} signedIn={Boolean(session)} />
        )}
      </div>
    </AppLayout>
  );
}
