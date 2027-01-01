/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  experimental: {
    // Client pages take photo uploads up to 4 MB; Next's server-action default is 1 MB.
    serverActions: { bodySizeLimit: '6mb' },
  },
}

module.exports = nextConfig
