import { createNavigation } from 'next-intl/navigation';
import { routing } from './routing';

/**
 * Locale-aware navigation primitives. Use these INSTEAD of `next/link` and
 * `next/navigation` so internal links automatically carry the active locale
 * prefix — e.g. `<Link href="/pricing">` renders `/en/pricing` when the
 * active locale is English.
 *
 *   import { Link, usePathname, useRouter, redirect } from '@/i18n/navigation';
 */
export const { Link, redirect, usePathname, useRouter, getPathname } = createNavigation(routing);
