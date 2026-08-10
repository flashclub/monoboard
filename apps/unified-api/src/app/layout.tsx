import './globals.css';

/**
 * Root layout — a thin pass-through. The `<html>`/`<body>` tags and
 * locale-aware metadata live in `src/app/[locale]/layout.tsx`, because the
 * active locale (and thus `lang`) is only known one segment down. App Router
 * requires the root layout to render `children` without an `<html>` wrapper
 * when a nested layout owns the document shell.
 *
 * See https://next-intl-docs.vercel.app/docs/routing/middleware
 */
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
