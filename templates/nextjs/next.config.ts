import type { NextConfig } from 'next';

// serverExternalPackages is REQUIRED for Prisma + @opennextjs/cloudflare.
// Without it, the generated client is not correctly bundled for the Workers runtime.
const nextConfig: NextConfig = {
  serverExternalPackages: ['@prisma/client', '.prisma/client'],
};

export default nextConfig;
