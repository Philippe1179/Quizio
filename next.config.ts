import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
      { protocol: 'https', hostname: 'flagcdn.com' },
    ],
  },
  // Pages that the Practice screen replaced.
  async redirects() {
    return [
      { source: '/categories/:category', destination: '/practice?topic=:category', permanent: false },
      { source: '/categories/:category/quiz', destination: '/practice?topic=:category', permanent: false },
      { source: '/survival', destination: '/practice', permanent: false },
      { source: '/typing', destination: '/practice', permanent: false },
    ];
  },
};

export default nextConfig;
