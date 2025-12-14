/** @type {import('next').NextConfig} */
const nextConfig = {
  eslint: {
    // ❌ Do not run ESLint during builds
    ignoreDuringBuilds: true,
  },

  typescript: {
    // ❌ Skip type checking entirely
    ignoreBuildErrors: true,
  },
};

module.exports = nextConfig;
