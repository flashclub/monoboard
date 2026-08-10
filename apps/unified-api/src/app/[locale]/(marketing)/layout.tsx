import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

/**
 * Shell for public marketing pages (/, /pricing, /docs).
 *
 * Pages here get the sticky header + footer. They render against dark hero
 * backgrounds and light content sections, so the shell itself adds no
 * background — each page owns its own surface color.
 *
 * The dashboard (/dashboard) and auth (/login) have their own shells and do
 * not use this layout.
 */
export default function MarketingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-white dark:bg-neutral-950">
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
    </div>
  );
}
