import React from 'react';
import type { Metadata } from 'next';
import AuthPageClient from './components/AuthPageClient';
import { SITE_ORIGIN } from '@/components/seo/JsonLd';

export const metadata: Metadata = {
  title: 'Sign In or Create an Account | TaxIQ Africa',
  description:
    'Sign in or create a free TaxIQ Africa account — tax calculators, CPA/CAT exam prep, CPD tracking, and firm compliance tools.',
  alternates: { canonical: `${SITE_ORIGIN}/sign-up-login-screen` },
};

export default function SignUpLoginPage() {
  return <AuthPageClient />;
}
