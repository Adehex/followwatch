/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    // X/Twitter profile images are served from these hosts.
    remotePatterns: [
      { protocol: 'https', hostname: 'pbs.twimg.com' },
      { protocol: 'https', hostname: 'abs.twimg.com' },
      // Used only by MockXProvider for local development demo data.
      { protocol: 'https', hostname: 'i.pravatar.cc' },
    ],
  },
  // Deployment-agnostic: no Vercel-specific config baked in.
};

module.exports = nextConfig;
