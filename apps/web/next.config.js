/** @type {import('next').NextConfig} */

/** Allow browser fetch/WebSocket calls to the Fastify API (separate origin). */
function getApiConnectOrigins() {
  const origins = new Set([
    "http://localhost:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
  ]);

  const apiUrl = process.env.NEXT_PUBLIC_API_URL;
  if (apiUrl) {
    try {
      origins.add(new URL(apiUrl).origin);
    } catch {
      // ignore malformed env
    }
  }

  const fallbackUrl = process.env.NEXT_PUBLIC_FALLBACK_API_URL;
  if (fallbackUrl) {
    try {
      origins.add(new URL(fallbackUrl).origin);
    } catch {
      // ignore malformed env
    }
  }

  const neonAuth = process.env.NEXT_PUBLIC_NEON_AUTH_BASE_URL;
  if (neonAuth) {
    try {
      origins.add(new URL(neonAuth).origin);
    } catch {
      // ignore malformed env
    }
  }

  return [...origins].join(" ");
}

const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@promptforge/shared", "@neondatabase/auth"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  
  // Output configuration for Docker
  output: 'standalone',
  
  // Performance optimizations
  experimental: {
    webVitalsAttribution: ['CLS', 'LCP'],
  },
  
  // Speed up production builds with parallel compilation
  swcMinify: true,
  
  // Optimize fonts
  optimizeFonts: true,
  
  // Only two auth logos use next/image; source assets are already WebP.
  // Disable the unnecessary built-in optimizer attack surface until the
  // planned supported Next.js upgrade (the static images still render).
  images: {
    unoptimized: true,
  },
  
  // Compression
  compress: true,

  // Proxy API requests to the local Fastify server in development (avoids CORS).
  async rewrites() {
    if (process.env.NODE_ENV !== "development") {
      return [];
    }

    const target = process.env.API_PROXY_TARGET || "http://localhost:3001";
    return [
      {
        source: "/api/v1/:path*",
        destination: `${target}/api/v1/:path*`,
      },
      {
        source: "/health",
        destination: `${target}/health`,
      },
    ];
  },
  
  // Bundle analysis
  webpack: (config, { dev, isServer }) => {
    // Bundle analyzer in dev mode
    if (dev && !isServer && process.env.ANALYZE === 'true') {
      const { BundleAnalyzerPlugin } = require('webpack-bundle-analyzer');
      config.plugins.push(
        new BundleAnalyzerPlugin({
          analyzerMode: 'server',
          openAnalyzer: true,
        })
      );
    }
    
    // Optimize chunk splitting
    if (!dev && !isServer) {
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            chunks: 'all',
            priority: 10,
          },
          common: {
            name: 'common',
            minChunks: 2,
            chunks: 'all',
            priority: 5,
            reuseExistingChunk: true,
          },
        },
      };
    }
    
    return config;
  },
  
  // Headers for caching and security
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          // DNS prefetch control
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          // Prevent clickjacking
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          // Prevent MIME type sniffing
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          // Referrer policy
          {
            key: 'Referrer-Policy',
            value: 'origin-when-cross-origin'
          },
          // Content Security Policy
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://js.stripe.com https://www.googletagmanager.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https:",
              "font-src 'self'",
              `connect-src 'self' ${getApiConnectOrigins()} https://api.stripe.com https://*.ingest.sentry.io https://www.google-analytics.com https://www.googletagmanager.com`,
              "frame-src https://js.stripe.com https://hooks.stripe.com",
              "object-src 'none'",
              "base-uri 'self'",
              "upgrade-insecure-requests"
            ].join('; '),
          },
          // Strict Transport Security
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains'
          },
          // XSS Protection
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          // Permissions Policy
          {
            key: 'Permissions-Policy',
            value: 'geolocation=(), microphone=(), camera=()'
          }
        ],
      },
      {
        source: '/static/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
};

const sentryWebpackPluginOptions = {
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  silent: !process.env.CI,
  disableLogger: true,
  widenClientFileUpload: true,
};

module.exports = process.env.NEXT_PUBLIC_SENTRY_DSN
  ? require("@sentry/nextjs").withSentryConfig(nextConfig, sentryWebpackPluginOptions)
  : nextConfig;
