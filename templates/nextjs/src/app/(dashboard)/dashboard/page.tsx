import { auth } from '@/lib/auth';

export default async function DashboardPage() {
  const session = await auth();
  return (
    <div>
      <h1 className="text-2xl font-bold">Welcome</h1>
      <p className="mt-2 text-neutral-600 dark:text-neutral-400">
        Signed in as {session?.user?.email}.
      </p>
      <p className="mt-4 text-sm">
        This is a protected page scaffolded by the MonoBoard SaaS template.
        Replace it with your product&apos;s core feature.
      </p>
    </div>
  );
}
