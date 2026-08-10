import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing, type Locale } from '@/i18n/routing';

const isKnownLocale = (l: string): l is Locale =>
  (routing.locales as readonly string[]).includes(l);

/**
 * Locale layout — owns the document shell (`<html lang>`, `<body>`) and the
 * NextIntlClientProvider. Prerenders every supported locale via
 * generateStaticParams and stamps the active locale onto the request so nested
 * pages render statically.
 */
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isKnownLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: 'metadata' });

  // hreflang alternates for every supported locale.
  const languages = Object.fromEntries(
    routing.locales.map((l) => [l, `/${l}`] as const),
  );

  return {
    title: t('title'),
    description: t('description'),
    alternates: { languages },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isKnownLocale(locale)) notFound();
  setRequestLocale(locale);

  return (
    <html lang={locale}>
      <body>
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
