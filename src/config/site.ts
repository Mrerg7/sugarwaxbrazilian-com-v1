export const SITE = {
  name: 'SugarWaxBrazilian.com',
  domain: 'sugarwaxbrazilian.com',
  brand: 'SugarWaxBrazilian',
  title: 'sugarwaxbrazilian.com | Premium Domain for Sale | SugarWaxBrazilian',
  description:
    'Buy sugarwaxbrazilian.com for $4,995 — SEO-superior premium domain for Brazilian sugar waxing. Secure escrow, fast transfer. Make an offer or inquire now.',
  keywords:
    'buy sugarwaxbrazilian domain, sugarwaxbrazilian.com for sale, premium domain names, Brazilian sugar waxing domain, sugaring salon domain, investment domains',
  url: 'https://sugarwaxbrazilian.com',
  email: 'sales@desertrich.com',
  locale: 'en_US',
  googleSiteVerification: 'dL66d2EUkVuFaUtJc1ujqNyDjeOHbjcl9BuJWBQfXzQ',
} as const;

/** Asking price for Product/Offer structured data (must match visible page content). */
export const DOMAIN_OFFER = {
  price: '4995.00',
  priceCurrency: 'USD',
  priceValidUntil: '2027-07-09',
} as const;

export const CF_IMAGES = {
  accountHash: '-sPAUAWeA405NiWJ0SNIQA',
  heroImageId: 'e31b3977-fdd0-4d57-5099-110e8c640a00',
} as const;

export function cfImageUrl(imageId: string, variant = 'public'): string {
  return `https://imagedelivery.net/${CF_IMAGES.accountHash}/${imageId}/${variant}`;
}

export const HERO_IMAGE = cfImageUrl(CF_IMAGES.heroImageId);
export const OG_IMAGE = HERO_IMAGE;

export const ACQUISITION_MAILTO = `mailto:${SITE.email}?subject=${encodeURIComponent(`Acquisition Inquiry - ${SITE.domain}`)}&body=${encodeURIComponent(`Hello,\n\nI am interested in acquiring ${SITE.domain}. Please provide details and next steps.\n\nBest regards,`)}`;

export const DISCLAIMER =
  'This website is for demonstration and informational purposes only. It does not constitute an offer of services, a commitment to deploy, or a guarantee of outcomes. All statistics, projections, and references to specific technologies are based on publicly available information as of July 8, 2026 and are subject to change.';
