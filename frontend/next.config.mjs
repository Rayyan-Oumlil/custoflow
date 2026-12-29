/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [
      ...["/monitoring", "/analytics", "/agent-refinements"].map((source) => ({ source, destination: "/overview", permanent: false })),
      { source: "/login", destination: "/chat", permanent: false },
    ]
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
