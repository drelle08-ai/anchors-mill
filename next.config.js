/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Client pages take up to 5 photos of 4 MB each per upload; Next's server-action default is 1 MB.
    serverActions: { bodySizeLimit: '20mb' },
  },
}

module.exports = nextConfig
