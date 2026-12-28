/**
 * Cart and session cookies Shopify sets on every online store, listed as
 * "Cookies Necessary for the Functioning of the Store" in Shopify's cookie
 * policy (https://www.shopify.com/legal/cookies#merchant-storefronts,
 * last updated December 14, 2026). Purposes are quoted from that page.
 * Shared by the server (defaults for new installs) and the settings page
 * ("Add Shopify's cookies" button), so it must stay free of server imports.
 */
export type StandardCookie = {
  cookie: string;
  domain: string;
  provider: string;
  type: string;
  purpose: string;
};

const SHOPIFY_COOKIES: Array<{ cookie: string; purpose: string }> = [
  {
    cookie: "_shopify_essential",
    purpose:
      "Contains essential information for the correct functionality of a store such as session and checkout information and anti-tampering data.",
  },
  { cookie: "cart", purpose: "Contains information related to the user's cart." },
  {
    cookie: "cart_currency",
    purpose:
      "Used after a checkout is completed to initialize a new empty cart with the same currency as the one just used.",
  },
  {
    cookie: "localization",
    purpose: "Used to localize the cart to the correct country.",
  },
  {
    cookie: "discount_code",
    purpose:
      "Stores a discount code (received from an online store visit with a URL parameter) in order to the next checkout.",
  },
];

export function shopifyStandardCookies(domain: string): StandardCookie[] {
  return SHOPIFY_COOKIES.map(({ cookie, purpose }) => ({
    cookie,
    domain,
    provider: "Shopify",
    type: "functional",
    purpose,
  }));
}
