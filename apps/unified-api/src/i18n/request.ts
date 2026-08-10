import { getRequestConfig } from 'next-intl/server';
import { routing, type Locale } from './routing';

/**
 * Request-scoped i18n config. Resolves the messages for the active locale.
 *
 * Cloudflare Workers cannot read from the filesystem at request time (no
 * `fs`), so messages are imported as ESM modules — they get bundled into the
 * worker at build time. Each locale's JSON is statically imported below so
 * the bundler includes exactly the five locales we ship.
 */
const messageImports = {
  en: () => import('../../messages/en.json'),
  zh: () => import('../../messages/zh.json'),
  ja: () => import('../../messages/ja.json'),
  de: () => import('../../messages/de.json'),
  fr: () => import('../../messages/fr.json'),
} as const;

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const isKnownLocale = (l: string | undefined): l is Locale =>
    !!l && (routing.locales as readonly string[]).includes(l);
  const locale = isKnownLocale(requested) ? requested : routing.defaultLocale;

  const messages = (await messageImports[locale]()).default;

  return { locale, messages };
});
