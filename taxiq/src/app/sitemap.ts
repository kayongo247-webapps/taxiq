import type { MetadataRoute } from 'next';
import { getAllToolCodes } from '@/lib/data/tools';
import { listPublishedSlugs } from '@/lib/data/articles';

const SITE_ORIGIN = process.env.APP_ORIGIN ?? 'https://app.taxiq.africa';

/**
 * Static + generated routes only. Deliberately excludes every authenticated
 * surface — /account, /profile, /user-dashboard, /user-preferences,
 * /my-documents, /admin-insights, /super-admin, /firm-*, /offline — none of
 * those have content to index and several are per-user, so listing them
 * would just be noise (or, for admin/firm routes, a map of surfaces to a
 * crawler that has no business finding them).
 */
const STATIC_ROUTES = [
  '',
  '/tool-catalog',
  '/tool-interface-screen',
  '/learning-exam-prep-hub',
  '/upgrade',
  '/sign-up-login-screen',
  '/articles',
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [toolCodes, articleSlugs] = await Promise.all([
    getAllToolCodes().catch(() => [] as string[]),
    listPublishedSlugs().catch(() => [] as string[]),
  ]);

  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((path) => ({
    url: `${SITE_ORIGIN}${path}`,
    lastModified: now,
    changeFrequency: path === '' ? 'daily' : 'weekly',
    priority: path === '' ? 1 : 0.7,
  }));

  const toolEntries: MetadataRoute.Sitemap = toolCodes.map((code) => ({
    url: `${SITE_ORIGIN}/tool-catalog/${code}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.6,
  }));

  const articleEntries: MetadataRoute.Sitemap = articleSlugs.map((slug) => ({
    url: `${SITE_ORIGIN}/articles/${slug}`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.8,
  }));

  return [...staticEntries, ...toolEntries, ...articleEntries];
}
