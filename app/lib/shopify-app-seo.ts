/**
 * Canonical SEO / entity naming for the Intastellar Consents Shopify app.
 *
 * Two domains, one deployment:
 *   PUBLIC_SITE_URL     — consentsplatform.com (landing, SEO, legal, install entry)
 *   SHOPIFY_APP_URL     — app.consentsmanagement.com (Shopify OAuth / embedded app)
 */

/**
 * This module is also imported by route components that run in the browser,
 * where `process` doesn't exist, and PUBLIC_SITE_URL below is evaluated at
 * import time. Reading `process.env` directly threw "process is not defined"
 * and broke client navigation to those routes, so fall back to the defaults.
 */
function readEnv(name: string): string | undefined {
  return typeof process === "undefined" ? undefined : process.env[name];
}

function normalizeBase(url: string | undefined): string | null {
  const trimmed = url?.trim().replace(/\/$/, "");
  return trimmed || null;
}

/** Public marketing / install landing (consentsplatform.com). */
export function publicSiteBase(): string {
  return (
    normalizeBase(readEnv("PUBLIC_SITE_URL")) ?? "https://consentsplatform.com"
  );
}

/** Shopify app server URL for OAuth callbacks (app.consentsmanagement.com). */
export function shopifyAppServerBase(): string {
  return (
    normalizeBase(readEnv("SHOPIFY_APP_URL")) ?? "https://app.consentsmanagement.com"
  );
}

export const PUBLIC_SITE_URL = `${publicSiteBase()}/`;

/** @deprecated Prefer PUBLIC_SITE_URL for SEO/landing; server URL is shopifyAppServerBase(). */
export const SHOPIFY_APP_URL = PUBLIC_SITE_URL;

export const INTASTELLAR_SUPPORT_LINKS = {
  helpCenter: {
    url: "https://help.intastellar.eu",
    label: "Help center",
  },
  developerDocs: {
    url: "https://inta.dev",
    label: "Documentation",
  },
} as const;

export const SHOPIFY_APP_IDENTITY = {
  logoUrl: "/assets/combined-intastellar-shopify.svg",
  name: "Intastellar Consents",
  productType: "Shopify app",
  fullTitle: "Intastellar Consents for Shopify | Official App",
  shortTitle: "Intastellar Consents — Shopify App",
  legacyTitle: "Intastellar Consents: Consent management for your Shopify store",
  description:
    "Intastellar Consents is the official Shopify app by Intastellar Solutions, International for GDPR-ready cookie consent banners, Shopify Customer Privacy API sync, and consent analytics.",
  alternateNames: [
    "Intastellar Consents Shopify App",
    "Intastellar Consents for Shopify",
    "Intastellar Consents: Consent management for your Shopify store",
    "Intastellar Consents cookie consent Shopify app",
  ],
  developer: "Intastellar Solutions, International",
  installPath: "/auth/login",
  appStoreUrl: "https://apps.shopify.com/intastellar-consents",
  helpCenterUrl: INTASTELLAR_SUPPORT_LINKS.helpCenter.url,
  developerDocsUrl: INTASTELLAR_SUPPORT_LINKS.developerDocs.url,
  linkedinUrl: "https://www.linkedin.com/company/intastellar-solutions/",
  linkedinProductUrl: "https://www.linkedin.com/products/intastellarsolutions-intastellar-consents/",
  productHuntUrl: "https://www.producthunt.com/products/intastellar-consents",
  saasHubUrl: "https://www.saashub.com/intastellar-consents",
  g2Url: "https://www.g2.com/products/intastellar-consents",
  githubUrl: "https://github.com/felixaschultz/intastellar-consents-banner",
  githubUrl2: "https://github.com/Intastellar-Solutions-International/intastellar-consents-platform",
  wordpressPluginUrl: "https://wordpress.org/plugins/intastellar-gdpr-cookie-banner/",
  /** Merchant help — used in JSON-LD `softwareHelp`. */
  helpUrl: INTASTELLAR_SUPPORT_LINKS.helpCenter.url,
  marketingUrl:
    "https://www.intastellar.eu",
  shopifyIntegrationUrl:
    "https://www.intastellar.eu/integrations/shopify",
  wordpressIntegrationUrl:
    "https://www.intastellar.eu/integrations/wordpress",
  platformUrl: "https://www.intastellarconsents.com",
  publicSiteHost: "consentsplatform.com",
  appServerHost: "app.consentsmanagement.com",
} as const;

export function shopifyAppSameAsLinks(): string[] {
  const links = [
    PUBLIC_SITE_URL,
    INTASTELLAR_SUPPORT_LINKS.helpCenter.url,
    INTASTELLAR_SUPPORT_LINKS.developerDocs.url,
    SHOPIFY_APP_IDENTITY.shopifyIntegrationUrl,
    SHOPIFY_APP_IDENTITY.marketingUrl,
    SHOPIFY_APP_IDENTITY.platformUrl,
    SHOPIFY_APP_IDENTITY.linkedinUrl,
    SHOPIFY_APP_IDENTITY.linkedinProductUrl,
    SHOPIFY_APP_IDENTITY.productHuntUrl,
    SHOPIFY_APP_IDENTITY.saasHubUrl,
    SHOPIFY_APP_IDENTITY.g2Url,
    SHOPIFY_APP_IDENTITY.githubUrl,
    SHOPIFY_APP_IDENTITY.githubUrl2
  ];
  links.unshift(shopifyAppStoreUrl());
  const serverBase = shopifyAppServerBase();
  if (serverBase !== publicSiteBase()) {
    links.push(`${serverBase}/`);
  }
  return links;
}

/** Public Shopify App Store listing; SHOPIFY_APP_STORE_LISTING_URL overrides it. */
export function shopifyAppStoreUrl(): string {
  return (
    readEnv("SHOPIFY_APP_STORE_LISTING_URL")?.trim() || SHOPIFY_APP_IDENTITY.appStoreUrl
  );
}

/** Merchant-facing install URL on the public site. */
export function shopifyAppInstallUrl(): string {
  return `${publicSiteBase()}${SHOPIFY_APP_IDENTITY.installPath}`;
}

export const SHOPIFY_APP_META = {
  title: SHOPIFY_APP_IDENTITY.fullTitle,
  description: SHOPIFY_APP_IDENTITY.description,
};
