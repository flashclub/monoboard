'use client';

import { useState, useEffect, useTransition } from 'react';
import { useTranslations } from 'next-intl';

/**
 * Client-side API Key management section.
 *
 * Fetches the user's keys from /api/keys on mount, supports creating new keys
 * (raw key shown once in a modal), and revoking keys. All labels come from
 * the `dashboard.apiKeys` i18n namespace.
 */

interface ApiKeyRow {
  id: string;
  name: string;
  prefix: string;
  last4: string;
  totalRequests: number;
  createdAt: string;
}

interface CreatedKey {
  id: string;
  name: string;
  key: string;
  createdAt: string;
}

export function ApiKeysSection() {
  const t = useTranslations('dashboard.apiKeys');
  const [keys, setKeys] = useState<ApiKeyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [createdKey, setCreatedKey] = useState<CreatedKey | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    fetchKeys();
  }, []);

  async function fetchKeys() {
    setLoading(true);
    try {
      const res = await fetch('/api/keys');
      if (!res.ok) throw new Error('fetch failed');
      const data = await res.json();
      setKeys(data.keys ?? []);
    } catch {
      setError('Failed to load API keys');
    } finally {
      setLoading(false);
    }
  }

  async function createKey() {
    const name = window.prompt(t('createPrompt'), 'Production');
    if (!name) return;

    startTransition(async () => {
      try {
        const res = await fetch('/api/keys', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name }),
        });
        if (!res.ok) throw new Error('create failed');
        const data: CreatedKey = await res.json();
        setCreatedKey(data);
        setCopied(false);
        fetchKeys();
      } catch {
        setError('Failed to create API key');
      }
    });
  }

  async function revokeKey(id: string) {
    if (!window.confirm(t('revokeConfirm'))) return;
    startTransition(async () => {
      try {
        const res = await fetch(`/api/keys/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('revoke failed');
        fetchKeys();
      } catch {
        setError('Failed to revoke API key');
      }
    });
  }

  function copyKey() {
    if (!createdKey) return;
    navigator.clipboard.writeText(createdKey.key);
    setCopied(true);
  }

  const columns = t.raw('columns') as string[];

  return (
    <section>
      <div className="mb-3 flex items-end justify-between">
        <div>
          <h2 className="text-base font-semibold text-neutral-950 dark:text-neutral-100">{t('title')}</h2>
          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">{t('subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={createKey}
          disabled={isPending}
          className="inline-flex h-8 items-center justify-center rounded-md border border-neutral-900 bg-neutral-900 px-3 text-xs font-medium text-white transition hover:bg-neutral-700 disabled:opacity-50 dark:border-white dark:bg-white dark:text-neutral-950"
        >
          {t('action')}
        </button>
      </div>

      {error && <p className="mb-3 text-xs text-red-600 dark:text-red-400">{error}</p>}

      <div className="overflow-hidden rounded-lg border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 text-left text-xs uppercase tracking-wide text-neutral-500 dark:bg-neutral-900 dark:text-neutral-400">
            <tr>
              {columns.map((col, i) => (
                <th key={i} className={`px-4 py-2.5 font-medium ${i === columns.length - 1 ? 'text-right' : ''}`}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 bg-white dark:divide-neutral-800 dark:bg-neutral-900">
            {loading ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-neutral-400">…</td>
              </tr>
            ) : keys.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-6 text-center text-neutral-400">{t('empty')}</td>
              </tr>
            ) : (
              keys.map((key) => (
                <tr key={key.id}>
                  <td className="px-4 py-3 font-medium text-neutral-900 dark:text-neutral-100">{key.name}</td>
                  <td className="px-4 py-3 font-mono text-neutral-600 dark:text-neutral-400">{key.prefix}••••{key.last4}</td>
                  <td className="px-4 py-3 text-neutral-500 dark:text-neutral-400">{key.createdAt.slice(0, 10)}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => revokeKey(key.id)}
                      disabled={isPending}
                      className="inline-flex h-7 items-center justify-center rounded-md border border-red-200 px-2.5 text-xs font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950"
                    >
                      {t('rotate')}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Created key modal — shows raw key ONCE */}
      {createdKey && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={() => setCreatedKey(null)}>
          <div
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl dark:bg-neutral-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">{t('createdTitle')}</h3>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">{t('createdWarning')}</p>
            <div className="mt-4 flex items-center gap-2">
              <code className="flex-1 overflow-x-auto rounded-md bg-neutral-100 px-3 py-2 text-xs font-mono text-neutral-800 dark:bg-neutral-800 dark:text-neutral-200">
                {createdKey.key}
              </code>
              <button
                type="button"
                onClick={copyKey}
                className="inline-flex h-8 shrink-0 items-center rounded-md bg-neutral-900 px-3 text-xs font-medium text-white hover:bg-neutral-700 dark:bg-white dark:text-neutral-950"
              >
                {copied ? t('copied') : t('copy')}
              </button>
            </div>
            <button
              type="button"
              onClick={() => setCreatedKey(null)}
              className="mt-4 w-full rounded-md border border-neutral-300 px-4 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800"
            >
              {t('close')}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
