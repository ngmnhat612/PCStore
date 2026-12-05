/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  output: 'standalone',
  eslint: {
    // ESLint warnings/errors không block production build
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
