import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';

/**
 * API docs page (static). All endpoints, samples, and error codes are rendered
 * from the `docs` messages namespace. The auth section shows a masked demo key
 * and a fake curl example — nothing here is callable yet.
 */
export default function DocsPage() {
  const t = useTranslations('docs');

  return (
    <main className="min-h-screen bg-neutral-50 dark:bg-neutral-950">
      <div className="mx-auto max-w-7xl px-6 py-12">
        {/* Header */}
        <div className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <h1 className="text-3xl font-bold tracking-tight">{t('title')}</h1>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{t('subtitle')}</p>
          {/* Anchor nav */}
          <nav className="mt-5 flex flex-wrap gap-4 text-sm">
            <a href="#auth" className="text-neutral-700 hover:underline dark:text-neutral-300">{t('nav.auth')}</a>
            <a href="#x" className="text-neutral-700 hover:underline dark:text-neutral-300">{t('nav.x')}</a>
            <a href="#reddit" className="text-neutral-700 hover:underline dark:text-neutral-300">{t('nav.reddit')}</a>
            <a href="#errors" className="text-neutral-700 hover:underline dark:text-neutral-300">{t('nav.errors')}</a>
          </nav>
        </div>

        {/* Auth */}
        <section id="auth" className="mt-10 scroll-mt-6">
          <h2 className="text-xl font-semibold">{t('sections.auth.title')}</h2>
          <p className="mt-2 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t('sections.auth.desc')}</p>
          <CodeBlock language="http">{`Authorization: Bearer ua_live_••••••••••••••••wxyz`}</CodeBlock>
          <p className="mt-3 text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t('sections.auth.sampleLabel')}</p>
          <CodeBlock language="bash">{`curl https://api.unified.api/v1/x/search \\
  -H "Authorization: Bearer ua_live_••••••••••••••••wxyz" \\
  -H "Content-Type: application/json" \\
  -d '{"query": "I wish there was app lang:en", "searchType": "Latest"}'`}</CodeBlock>
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            {t('sections.auth.consoleHint')}<Link href="/dashboard" className="underline">{t('sections.auth.consoleLink')}</Link>
          </p>
        </section>

        {/* X */}
        <section id="x" className="mt-12 scroll-mt-6">
          <SectionHeader
            badge={<span className="text-xs font-semibold text-neutral-950">X</span>}
            badgeClass="bg-white text-neutral-950 ring-1 ring-inset ring-black/10"
            title={t('sections.x.title')}
            subtitle={t('sections.x.subtitle')}
          />
          <EndpointTable headers={t.raw('endpointsTable.headers') as string[]} endpoints={t.raw('endpoints.x') as EndpointRow[]} />
          <p className="mt-6 text-sm font-medium text-neutral-800 dark:text-neutral-200">{t('sections.x.sampleLabel')} · <code className="font-mono text-neutral-600 dark:text-neutral-400">POST /v1/x/search</code></p>
          <CodeBlock language="json">{`{
  "query": "\\"I wish there was\\" app lang:en",
  "searchType": "Latest",
  "tweets": [
    {
      "id": "1840123456789",
      "url": "https://x.com/user/status/1840123456789",
      "text": "I wish there was an app that unified all these APIs...",
      "createdAt": "2026-07-20T08:11:00.000Z",
      "language": "en",
      "author": {
        "name": "Jane Doe",
        "screenName": "janedoe",
        "avatar": "https://cdn.example.com/avatar.jpg",
        "followers": 1240,
        "verified": false
      },
      "metrics": {
        "bookmarks": 12,
        "favorites": 88,
        "quotes": 3,
        "replies": 7,
        "retweets": 21,
        "views": 9420
      }
    }
  ],
  "nextCursor": "cursor_abc123"
}`}</CodeBlock>
        </section>

        {/* Reddit */}
        <section id="reddit" className="mt-12 scroll-mt-6">
          <SectionHeader
            badge={<span className="text-xs font-semibold text-white">r/</span>}
            badgeClass="bg-[#FF4500] text-white"
            title={t('sections.reddit.title')}
            subtitle={t('sections.reddit.subtitle')}
          />
          <EndpointTable headers={t.raw('endpointsTable.headers') as string[]} endpoints={t.raw('endpoints.reddit') as EndpointRow[]} />
          <p className="mt-6 text-sm font-medium text-neutral-800 dark:text-neutral-200">{t('sections.reddit.sampleLabel')} · <code className="font-mono text-neutral-600 dark:text-neutral-400">GET /v1/reddit/search</code></p>
          <CodeBlock language="json">{`{
  "query": "side project ideas",
  "subreddit": "all",
  "posts": [
    {
      "id": "1abc23",
      "title": "What side project are you working on?",
      "author": "u/startup_dreamer",
      "subreddit": "startup",
      "url": "https://reddit.com/r/startup/comments/1abc23",
      "createdAt": "2026-07-19T14:32:00.000Z",
      "score": 342,
      "comments": 87,
      "text": "Curious what everyone is building this quarter..."
    }
  ]
}`}</CodeBlock>
        </section>

        {/* Errors */}
        <section id="errors" className="mt-12 scroll-mt-6">
          <h2 className="text-xl font-semibold">{t('sections.errors.title')}</h2>
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{t('sections.errors.desc')}</p>
          <CodeBlock language="json">{`{
  "error": {
    "code": "rate_limited",
    "message": "Rate limit exceeded. Retry after 12s or upgrade your plan."
  }
}`}</CodeBlock>
          <ErrorTable headers={t.raw('errorsTable.headers') as string[]} errors={t.raw('errors') as ErrorRow[]} />
        </section>
      </div>
    </main>
  );
}

interface EndpointRow {
  method: string;
  path: string;
  description: string;
  params: string;
}

interface ErrorRow {
  status: number;
  code: string;
  description: string;
}

function SectionHeader({
  badge,
  badgeClass,
  title,
  subtitle,
}: {
  badge: React.ReactNode;
  badgeClass: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span className={`inline-flex h-9 w-9 items-center justify-center rounded-lg ${badgeClass}`}>
        {badge}
      </span>
      <div>
        <h2 className="text-xl font-semibold">{title}</h2>
        <p className="text-xs text-neutral-500 dark:text-neutral-400">{subtitle}</p>
      </div>
    </div>
  );
}

function EndpointTable({ headers, endpoints }: { headers: string[]; endpoints: EndpointRow[] }) {
  return (
    <div className="mt-5 overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
      <table className="w-full text-sm">
        <thead className="bg-neutral-100 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className={`px-4 py-2.5 font-medium ${i === headers.length - 1 ? 'text-right' : ''}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
          {endpoints.map((ep) => (
            <tr key={`${ep.method} ${ep.path}`}>
              <td className="px-4 py-2.5">
                <span
                  className={
                    ep.method === 'GET'
                      ? 'rounded bg-emerald-50 px-1.5 py-0.5 font-mono text-xs font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400'
                      : 'rounded bg-blue-50 px-1.5 py-0.5 font-mono text-xs font-medium text-blue-700 dark:bg-blue-950 dark:text-blue-400'
                  }
                >
                  {ep.method}
                </span>
              </td>
              <td className="px-4 py-2.5 font-mono text-neutral-900 dark:text-neutral-100">{ep.path}</td>
              <td className="px-4 py-2.5 text-neutral-600 dark:text-neutral-400">{ep.description}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-neutral-500 dark:text-neutral-400">{ep.params}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ErrorTable({ headers, errors }: { headers: string[]; errors: ErrorRow[] }) {
  return (
    <div className="mt-5 overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
      <table className="w-full text-sm">
        <thead className="bg-neutral-100 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
          <tr>
            {headers.map((h, i) => (
              <th key={i} className="px-4 py-2.5 font-medium">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
          {errors.map((err) => (
            <tr key={err.status}>
              <td className="px-4 py-2.5 font-mono text-neutral-900 dark:text-neutral-100">{err.status}</td>
              <td className="px-4 py-2.5 font-mono text-neutral-600 dark:text-neutral-400">{err.code}</td>
              <td className="px-4 py-2.5 text-neutral-600 dark:text-neutral-400">{err.description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function CodeBlock({ children, language }: { children: string; language: string }) {
  return (
    <pre className="mt-3 overflow-x-auto rounded-lg bg-neutral-900 p-4 text-xs leading-5 text-neutral-100 dark:bg-neutral-900">
      <code className={`language-${language} font-mono`}>{children}</code>
    </pre>
  );
}
