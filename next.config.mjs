/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable gzip/brotli response compression
  compress: true,

  // Remove the X-Powered-By: Next.js header (minor security + bandwidth)
  poweredByHeader: false,

  // React compiler at top level (required by Next.js 16+)
  reactCompiler: true,

  // Tree-shake heavy packages — only import what is actually used
  experimental: {
    optimizePackageImports: ['@supabase/supabase-js', '@supabase/ssr'],
  },
};

export default nextConfig;
