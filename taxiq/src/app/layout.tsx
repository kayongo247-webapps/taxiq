import React from 'react';
import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import '../styles/tailwind.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-plus-jakarta-sans',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  // The address-bar / status-bar tint when installed. Ink blue in light,
  // near-black in dark — matches each theme's chrome.
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#5C6300' },
    { media: '(prefers-color-scheme: dark)', color: '#111110' },
  ],
};

const SITE_ORIGIN = process.env.APP_ORIGIN ?? 'https://app.taxiq.africa';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: 'TaxIQ Africa — Every Tool for Your Accounting Career',
    template: '%s',
  },
  description:
    'Tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools for East African accountants — Rwanda, Kenya, Uganda, Tanzania.',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    title: 'TaxIQ',
    statusBarStyle: 'default',
  },
  icons: {
    icon: [{ url: '/favicon.ico', type: 'image/x-icon' }],
    apple: [{ url: '/icons/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  openGraph: {
    siteName: 'TaxIQ Africa',
    title: 'TaxIQ Africa — Every Tool for Your Accounting Career',
    description:
      'Tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools for East African accountants.',
    url: SITE_ORIGIN,
    type: 'website',
    images: [{ url: `${SITE_ORIGIN}/assets/images/app_logo.png` }],
  },
  twitter: {
    card: 'summary',
    title: 'TaxIQ Africa — Every Tool for Your Accounting Career',
    description:
      'Tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools for East African accountants.',
  },
};

/*
 * FOUC guard (Phase 9, flipped to dark-default). Dark is the product default
 * now — matches the live taxiq.africa brand site. A user who has explicitly
 * chosen light has that saved under `taxiq-dark-mode` as the literal string
 * 'false'; anything else (unset, or 'true') means dark. AppLayout applies the
 * same class in an effect that runs AFTER first paint, so without this a
 * returning light-mode user would flash a dark screen before hydration
 * corrected it. This tiny synchronous script runs in <head> before any paint
 * and applies the default immediately. It reads only the value AppLayout
 * writes, so the two never disagree. Deliberately does NOT follow the OS
 * colour scheme for unset users: dark is this product's front door regardless
 * of OS, and a returning user's explicit choice is the only thing that
 * overrides it.
 */
const themeGuard = `
try {
  if (localStorage.getItem('taxiq-dark-mode') !== 'false') {
    document.documentElement.classList.add('dark');
  }
} catch (e) {}
`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  // suppressHydrationWarning: themeGuard below intentionally mutates this
  // element's class before React hydrates (that's the whole point — it beats
  // first paint). The server can't know localStorage, so server and client
  // HTML for this one attribute will always differ; that mismatch is
  // expected and controlled, not a bug, so it's silenced only here.
  return (
    <html lang="en" className={plusJakartaSans.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeGuard }} />
      </head>
      <body className={plusJakartaSans.className}>{children}</body>
    </html>
  );
}
