'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  DEMO_REDDIT_RESULTS,
  DEMO_X_RESULTS,
  type DemoRedditResult,
  type DemoXResult,
} from '@/lib/demo-data';

/**
 * Landing-page "try it" demo — embedded in the hero.
 *
 * Fully static: the "Try it" button does NOT call the network. It runs a short
 * fake loading spinner, then renders one of two canned result sets from
 * demo-data based on the selected source. The point is to let visitors feel
 * the response shape in 5 seconds without signing up. Real acquisition wires
 * in later; until then the demo is honestly labeled "sample response".
 */
type Source = 'x' | 'reddit';

export function LiveDemo() {
  const t = useTranslations('landing.demo');
  const [source, setSource] = useState<Source>('x');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<DemoXResult[] | DemoRedditResult[] | null>(null);
  const [activeSource, setActiveSource] = useState<Source | null>(null);

  const runDemo = () => {
    setLoading(true);
    setResults(null);
    // Fake latency to feel like a real request; no network call happens.
    window.setTimeout(() => {
      setResults(source === 'x' ? DEMO_X_RESULTS : DEMO_REDDIT_RESULTS);
      setActiveSource(source);
      setLoading(false);
    }, 550);
  };

  return (
    <div className="w-full overflow-hidden rounded-xl border border-white/10 bg-neutral-900/80 shadow-2xl backdrop-blur">
      {/* Window chrome — looks like a dev console / API explorer */}
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-red-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/70" />
        <span className="h-2.5 w-2.5 rounded-full bg-green-500/70" />
        <span className="ml-2 font-mono text-xs text-neutral-400">{t('windowLabel')}</span>
      </div>

      {/* Source toggle + input */}
      <div className="space-y-3 p-4">
        <div className="inline-flex rounded-lg border border-white/10 p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setSource('x')}
            className={
              source === 'x'
                ? 'rounded-md bg-neutral-950 px-3 py-1.5 font-medium text-white'
                : 'rounded-md px-3 py-1.5 text-neutral-400 hover:text-white'
            }
          >
            {t('sourceX')}
          </button>
          <button
            type="button"
            onClick={() => setSource('reddit')}
            className={
              source === 'reddit'
                ? 'rounded-md bg-[#FF4500] px-3 py-1.5 font-medium text-white'
                : 'rounded-md px-3 py-1.5 text-neutral-400 hover:text-white'
            }
          >
            {t('sourceReddit')}
          </button>
        </div>

        <div className="flex gap-2">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runDemo();
            }}
            placeholder={source === 'x' ? t('placeholderX') : t('placeholderReddit')}
            className="h-10 min-w-0 flex-1 rounded-md border border-white/10 bg-neutral-950 px-3 font-mono text-sm text-neutral-100 outline-none transition placeholder:text-neutral-600 focus:border-white/30"
          />
          <button
            type="button"
            onClick={runDemo}
            disabled={loading}
            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-white px-4 text-sm font-semibold text-neutral-950 transition hover:bg-neutral-200 disabled:opacity-60"
          >
            {loading ? <SpinnerIcon className="h-4 w-4 animate-spin" /> : <PlayIcon className="h-3.5 w-3.5" />}
            {loading ? t('loadingButton') : t('tryButton')}
          </button>
        </div>

        {/* Results */}
        <div className="min-h-[14rem]">
          {loading ? (
            <div className="space-y-2 pt-2">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-16 animate-pulse rounded-md bg-white/5" />
              ))}
            </div>
          ) : results ? (
            <div className="space-y-2 pt-1">
              <p className="px-1 text-xs text-neutral-500">
                {t('resultsHeader', {
                  source: activeSource === 'x' ? t('sourceX') : t('sourceReddit'),
                  count: results.length,
                })}
                <span className="ml-2 rounded bg-white/5 px-1.5 py-0.5 font-mono text-[10px] text-neutral-400">200 OK</span>
              </p>
              {activeSource === 'x'
                ? (results as DemoXResult[]).map((r) => <XResultCard key={r.handle} r={r} />)
                : (results as DemoRedditResult[]).map((r) => <RedditResultCard key={r.title} r={r} />)}
            </div>
          ) : (
            <div className="flex h-56 flex-col items-center justify-center rounded-md border border-dashed border-white/10 text-center">
              <PlayIcon className="h-5 w-5 text-neutral-600" />
              <p className="mt-2 text-sm text-neutral-400">{t('emptyTitle')}</p>
              <p className="mt-1 text-xs text-neutral-600">{t('emptySubtitle')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function XResultCard({ r }: { r: DemoXResult }) {
  return (
    <div className="rounded-md border border-white/10 bg-neutral-950/60 p-3">
      <div className="flex items-center gap-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-neutral-800 text-xs font-semibold text-neutral-300">
          {r.avatarInitial}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-neutral-100">{r.author}</p>
          <p className="truncate text-xs text-neutral-500">@{r.handle} · {r.createdAt}</p>
        </div>
      </div>
      <p className="mt-2 text-sm leading-5 text-neutral-300">{r.text}</p>
      <div className="mt-2 flex gap-4 font-mono text-xs text-neutral-500">
        <span>👁 {r.views}</span>
        <span>↩ {r.replies}</span>
        <span>⟳ {r.retweets}</span>
        <span>♥ {r.likes}</span>
      </div>
    </div>
  );
}

function RedditResultCard({ r }: { r: DemoRedditResult }) {
  return (
    <div className="rounded-md border border-white/10 bg-neutral-950/60 p-3">
      <div className="flex items-center gap-2 text-xs">
        <span className="rounded bg-[#FF4500]/15 px-1.5 py-0.5 font-medium text-[#FF4500]">{r.subreddit}</span>
        <span className="text-neutral-500">{r.author} · {r.createdAt}</span>
      </div>
      <p className="mt-1.5 text-sm font-medium text-neutral-100">{r.title}</p>
      <p className="mt-1 text-xs leading-5 text-neutral-400">{r.excerpt}</p>
      <div className="mt-2 flex gap-4 font-mono text-xs text-neutral-500">
        <span>▲ {r.score}</span>
        <span>💬 {r.comments}</span>
      </div>
    </div>
  );
}

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

function SpinnerIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
