import { defineRouting } from 'next-intl/routing';

/**
 * Central locale routing config consumed by the i18n middleware, navigation
 * helpers, and request config. Single source of truth for the supported
 * locales and the default.
 *
 * English is the default (`/` redirects to `/en`) per product decision.
 * `localePrefix: 'always'` keeps the prefix on every route, including the
 * default locale, so auth path matching and hreflang are unambiguous.
 */
export const routing = defineRouting({
  locales: ['en', 'zh', 'ja', 'de', 'fr'],
  defaultLocale: 'en',
  // 'as-needed': the default locale (en) has NO prefix — '/' is English.
  // Non-default locales keep their prefix (/zh, /ja, /de, /fr). Visiting /en
  // redirects to / (handled by next-intl middleware).
  localePrefix: 'as-needed',
});

export type Locale = (typeof routing.locales)[number];
