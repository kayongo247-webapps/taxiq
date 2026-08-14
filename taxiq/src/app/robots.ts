import type { MetadataRoute } from 'next';

const SITE_ORIGIN = process.env.APP_ORIGIN ?? 'https://app.taxiq.africa';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/api/',
        '/account',
        '/profile',
        '/user-dashboard',
        '/user-preferences',
        '/my-documents',
        '/admin-insights',
        '/super-admin',
        '/firm-dashboard',
        '/firm-management',
        '/firm-subscription',
        '/offline',
      ],
    },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
