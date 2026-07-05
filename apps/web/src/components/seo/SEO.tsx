import Head from 'next/head';

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string;
  ogImage?: string;
  ogType?: string;
  canonical?: string;
  noIndex?: boolean;
}

const defaultSEO = {
  title: 'PromptForge - AI-Powered Project Planning & Development',
  description: 'Generate comprehensive project documentation, architecture designs, and development roadmaps using advanced AI agents. From business analysis to deployment guides.',
  keywords: 'AI project planning, software architecture, development roadmap, PRD generator, technical documentation, AI agents',
  ogImage: '/og-image.png',
  ogType: 'website',
};

export function SEO({
  title,
  description = defaultSEO.description,
  keywords = defaultSEO.keywords,
  ogImage = defaultSEO.ogImage,
  ogType = defaultSEO.ogType,
  canonical,
  noIndex = false,
}: SEOProps) {
  const pageTitle = title ? `${title} | PromptForge` : defaultSEO.title;

  return (
    <Head>
      {/* Basic Meta Tags */}
      <title>{pageTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      {noIndex && <meta name="robots" content="noindex,nofollow" />}

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:title" content={pageTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:site_name" content="PromptForge" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={pageTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* Canonical URL */}
      {canonical && <link rel="canonical" href={canonical} />}

      {/* Favicon */}
      <link rel="icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
      <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
      <link rel="manifest" href="/site.webmanifest" />

      {/* Theme Color */}
      <meta name="theme-color" content="#000000" />
      <meta name="msapplication-TileColor" content="#000000" />

      {/* JSON-LD Structured Data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'PromptForge',
            description: defaultSEO.description,
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Web Browser',
            url: process.env.NEXT_PUBLIC_WEB_URL,
            author: {
              '@type': 'Organization',
              name: 'PromptForge',
            },
            offers: {
              '@type': 'Offer',
              priceCurrency: 'USD',
              price: '0',
              priceValidUntil: '2025-12-31',
            },
          }),
        }}
      />
    </Head>
  );
}