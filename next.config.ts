import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'export',
  reactStrictMode: false,
  images: { unoptimized: true },
  // `next dev` would otherwise write an AGENTS.md with Next's instructions
  // when it runs inside an AI coding agent; this repo's are in CLAUDE.md
  agentRules: false,
  // app/global-not-found.tsx: the site has two root layouts (specs/0005-sitemap)
  experimental: { globalNotFound: true, agentUpgrade: 'security' },
};

export default nextConfig;
