import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';
import { resolve } from 'node:path';
import versions from './src/content/versions.json';

const repositoryRoot = resolve(process.cwd(), '..');

const config: NextConfig = {
  output: 'export',
  outputFileTracingRoot: repositoryRoot,
  turbopack: { root: repositoryRoot },
  trailingSlash: false,
  images: { unoptimized: true },
  poweredByHeader: false,
  agentRules: false,
};

export default function nextConfig(phase: string): NextConfig {
  if (phase !== PHASE_DEVELOPMENT_SERVER) return config;

  return {
    ...config,
    // Resolve new documentation routes on demand in development.
    output: undefined,
    async redirects() {
      return versions.flatMap(({ segment, aliases = [] }) => segment ? [
        { source: `/docs/${segment}`, destination: `/docs/${segment}/introduction`, permanent: true },
        ...aliases.flatMap((alias) => [
          { source: `/docs/${alias}`, destination: `/docs/${segment}/introduction`, permanent: true },
          { source: `/docs/${alias}/:path+`, destination: `/docs/${segment}/:path+`, permanent: true },
        ]),
      ] : []);
    },
  };
}
