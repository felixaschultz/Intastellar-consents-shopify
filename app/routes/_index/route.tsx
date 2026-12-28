import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { Form, Link, useLoaderData } from "@remix-run/react";
import { useEffect, useRef, useState } from "react";
import styles from "./styles.module.css";
import appScreen from "../../assets/app-screen.png";
import IntastellarShopifyGuideVideo from "../../assets/vid/Intastellar Consents - Shopify Install Guide.mp4";
import {
  buildLandingJsonLd,
  LANDING_FAQ,
  LANDING_FEATURES,
  LANDING_META,
  LANDING_URL,
} from "../../lib/landing-content";
import { APP_LEGAL_LINKS } from "../../lib/legal-content";
import {
  SHOPIFY_APP_IDENTITY,
  INTASTELLAR_SUPPORT_LINKS,
  shopifyAppStoreUrl,
} from "../../lib/shopify-app-seo";
import { getPlatformStats, type PlatformStats } from "../../lib/platform-stats.server";

/** JSON-LD for this landing route; root reads `handle.jsonLdSchema` into `<head>`. */
const jsonLdSchema = buildLandingJsonLd();

const APP_STORE_URL = shopifyAppStoreUrl();

/** Marketing-site banner config — scoped to `/` only via the loader's `landingHead` (never on embedded `/app`). */
const buildLandingIntaConfig = (rootDomain: string) => ({
  policy_link: {
    url: "https://intastellar.eu/legal/privacy",
    target: "_blank",
  },
  settings: {
    rootDomain,
    company: "Intastellar Solutions, International",
    color: "rgb(163, 133, 64)",
    language: "auto",
    gtagId: "G-86T4LDB766",
    arrange: "rtl",
    design: "nova",
    novaBackgroundColor: "#fff",
    requiredCookies: [],
    keepInLocalStorage: [],
    logo: "https://www.intastellar.eu/assets/logos/intastellar-consents-logo.svg",
  },
});

/** Read in root via useMatches() to inject JSON-LD and the banner scripts only on this route. */
export const handle = {
  jsonLdSchema,
  headScripts: [
    {
      src: "https://cdn.intastellar.eu/uc.js",
      async: false,
    },
    {
      src: "https://analytics.consentsmanagement.com/api/a",
      async: true,
      defer: true,
      attributes: {
        site: "lXZGCLTHEjB6_QwT"
      }
    }
  ],
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);

  if (url.searchParams.get("shop")) {
    throw redirect(`/app?${url.searchParams.toString()}`);
  }

  if (url.searchParams.get("install") === "direct") {
    throw redirect("/auth/login");
  }

  /**
   * Env-dependent head config comes from the loader, not `handle`: the client
   * bundle has no runtime env, so reading `process.env` in module scope gave the
   * browser different values than the server and broke hydration.
   * Set `VITE_GTM_CONTAINER_ID=GTM-XXXX` in `.env`.
   */
  return {
    platformStats: await getPlatformStats(),
    landingHead: {
      googleTagManagerId: process.env.VITE_GTM_CONTAINER_ID || "",
      intaConfig: buildLandingIntaConfig(
        process.env.VITE_INTA_LANDING_ROOT_DOMAIN || "consentsplatform.com",
      ),
    },
  };
};

export const meta = () => {
  const ogImage = appScreen.startsWith("http")
    ? appScreen
    : new URL(appScreen, LANDING_URL).href;

  return [
    { title: LANDING_META.title },
    { name: "description", content: LANDING_META.description },
    { name: "application-name", content: `${SHOPIFY_APP_IDENTITY.name} Shopify App` },
    { name: "robots", content: "index, follow" },
    { tagName: "link", rel: "canonical", href: LANDING_URL },
    { property: "og:image", content: ogImage },
    { property: "og:image:alt", content: "Intastellar Consents Shopify app admin preview" },
    { property: "og:title", content: LANDING_META.title },
    { property: "og:description", content: LANDING_META.description },
    { property: "og:url", content: LANDING_URL },
    { property: "og:type", content: "website" },
    { property: "og:site_name", content: "Intastellar Consents" },
    { property: "og:locale", content: "en_US" },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: LANDING_META.title },
    { name: "twitter:description", content: LANDING_META.description },
    { name: "twitter:image", content: ogImage },
  ];
};

export const links = () => [
  { rel: "preconnect", href: "https://intastellar.eu" },
  { rel: "apple-touch-icon", sizes: "57x57", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-57x57.png" },
  { rel: "apple-touch-icon", sizes: "60x60", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-60x60.png" },
  { rel: "apple-touch-icon", sizes: "72x72", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-72x72.png" },
  { rel: "apple-touch-icon", sizes: "76x76", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-76x76.png" },
  { rel: "apple-touch-icon", sizes: "114x114", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-114x114.png" },
  { rel: "apple-touch-icon", sizes: "120x120", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-120x120.png" },
  { rel: "apple-touch-icon", sizes: "144x144", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-144x144.png" },
  { rel: "apple-touch-icon", sizes: "152x152", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-152x152.png" },
  { rel: "apple-touch-icon", sizes: "180x180", href: "https://www.intastellarsolutions.com/assets/icons/fav/apple-icon-180x180.png" },
  { rel: "icon", type: "image/png", sizes: "192x192", href: "https://www.intastellarsolutions.com/assets/icons/fav/android-icon-192x192.png" },
  { rel: "icon", type: "image/png", sizes: "32x32", href: "https://www.intastellarsolutions.com/assets/icons/fav/favicon-32x32.png" },
  { rel: "icon", type: "image/png", sizes: "96x96", href: "https://www.intastellarsolutions.com/assets/icons/fav/favicon-96x96.png" },
  { rel: "icon", type: "image/png", sizes: "16x16", href: "https://www.intastellarsolutions.com/assets/icons/fav/favicon-16x16.png" },
];

const COMPLIANCE_BADGES = ["GDPR", "CCPA/CPRA", "LGPD", "POPIA", "PDPA", "DMA"];

/** Defers the 22MB install-guide video until it's about to scroll into view, so it never competes with above-the-fold resources. */
function LazyInstallVideo() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || shouldLoad) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px 0px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoad]);

  return (
    <div ref={containerRef} className={styles.installDemoFrame}>
      {shouldLoad ? (
        <video
          src={IntastellarShopifyGuideVideo}
          width="100%"
          height="342"
          className={styles.installDemoVideo}
          autoPlay
          muted
          loop
          playsInline
          preload="none"
          aria-label="How to install Intastellar Consents on Shopify"
        />
      ) : null}
    </div>
  );
}

function FeatureIcon({ index }: { index: number }) {
  const icons: Array<{ viewBox?: string; paths: string[]; extra?: JSX.Element }> = [
    { paths: ["M13 2 3 14h9l-1 8 10-12h-9l1-8z"] },
    { paths: ["M3 3v18h18", "m7 15 4-4 3 3 5-6"] },
    {
      paths: [
        "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7",
        "M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
      ],
    },
    {
      paths: ["M3 12h18", "M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18z"],
      extra: <circle cx="12" cy="12" r="9" />,
    },
    {
      paths: ["M7 14v2M12 10v6M17 7v9"],
      extra: <rect x="3" y="4" width="18" height="16" rx="2" />,
    },
    {
      paths: ["M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6l-8-3z", "m9 12 2 2 4-4"],
    },
  ];
  const icon = icons[index] ?? icons[0];
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icon.extra}
      {icon.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

const AD_CHANNELS = [
  { label: "Google Search · Brand", pct: 78 },
  { label: "Meta · Retargeting", pct: 54 },
  { label: "Google PMax", pct: 41 },
  { label: "TikTok · Prospecting", pct: 33 },
];

const COMPARISON_ROWS = [
  {
    label: "Stores consent via Customer Privacy API",
    builtIn: "Yes",
    intastellar: "Yes, same consent ID",
  },
  {
    label: "Consent analytics by country & device",
    builtIn: "No",
    intastellar: "Yes",
  },
  {
    label: "Ad-click vs. consent reconciliation",
    builtIn: "No",
    intastellar: "Yes",
  },
];

function formatAsOf(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00Z`);
  return Number.isNaN(date.getTime())
    ? isoDate
    : date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

/** Live, aggregated figures from intastellarconsents.com; hidden when unavailable. */
function PlatformStatsSection({ stats }: { stats: PlatformStats }) {
  // The headline figures (consents, countries, accept-all) live in the stats
  // strip under the hero; these tiles cover the rest so nothing repeats.
  const tiles = [
    { value: stats.sitesScanned.toLocaleString("en-US"), label: "sites scanned for trackers" },
    { value: String(stats.medianTrackingServices), label: "tracking services on the median site" },
    { value: `${stats.declineAllPct}%`, label: "of visitors decline all" },
    ...(stats.euAcceptPct !== null
      ? [{ value: `${stats.euAcceptPct}%`, label: "of EU visitors accept all" }]
      : []),
  ];

  return (
    <section className={styles.section} aria-labelledby="platform-stats-heading">
      <div className={styles.adSection}>
        <div className={styles.adCopy}>
          <span className={styles.sectionEyebrow}>Live platform data</span>
          <h2 id="platform-stats-heading" className={styles.sectionTitle}>
            What we see across the Intastellar Consents Platform
          </h2>
          <p className={styles.adLead}>
            Aggregated, anonymous figures from every site running the banner,
            plus what our tracker scanner finds across the web.
          </p>
          <div className={styles.liveStatGrid}>
            {tiles.map((tile) => (
              <div key={tile.label} className={styles.liveStatTile}>
                <div className={styles.liveStatNumber}>{tile.value}</div>
                <div className={styles.liveStatLabel}>{tile.label}</div>
              </div>
            ))}
          </div>
        </div>
        {stats.topTrackers.length > 0 ? (
          <div className={styles.adCard}>
            <div className={styles.adCardHead}>
              <span>Most common trackers</span>
              <span className={styles.adCardHeadNote}>As of {formatAsOf(stats.asOf)}</span>
            </div>
            <div className={styles.adBars}>
              {stats.topTrackers.map((tracker) => (
                <div key={tracker.name}>
                  <div className={styles.adBarLabel}>
                    <span>{tracker.name}</span>
                    <span>{tracker.pct}% of sites</span>
                  </div>
                  <div className={styles.adBarTrack}>
                    <div
                      className={styles.adBarFill}
                      style={{ width: `${Math.min(100, Math.max(0, tracker.pct))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export default function App() {
  const { platformStats } = useLoaderData<typeof loader>();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>

      <header className={styles.siteHeader}>
        <div className={styles.siteHeaderInner}>
          <Link to="#top" className={styles.logoLink}>
            <img
              src="https://intastellar.eu/assets/logos/intastellar-consents-logo.svg"
              alt="Intastellar Consents by Intastellar Solutions, International"
              className={styles.logoImage}
            />
            <span className={styles.forShopifyPill}>for Shopify</span>
          </Link>
          <button
            type="button"
            className={styles.menuToggle}
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              {menuOpen ? (
                <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              ) : (
                <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              )}
            </svg>
          </button>
          {/* Inline on desktop; a dropdown panel below the bar on small screens. */}
          <div
            id="site-nav"
            className={`${styles.navPanel} ${menuOpen ? styles.navPanelOpen : ""}`}
          >
            <nav aria-label="Main" className={styles.mainNav} onClick={closeMenu}>
              <a href="#features">Features</a>
              <a href="#ads">Ad tracking</a>
              <a href="#how">How it works</a>
              <a href="#pricing">Pricing</a>
              <a href="#faq">FAQ</a>
            </nav>
            <div className={styles.headerActions}>
              <Link to="/auth/login" className={styles.headerLoginBtn}>
                Log in
              </Link>
              <a href={APP_STORE_URL} className={styles.headerInstallBtn}>
                Install free
              </a>
            </div>
          </div>
        </div>
      </header>

      <main id="main-content">
        <section id="top" className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroInner}>
            <span className={styles.heroBadge}>
              <span className={styles.heroBadgeDot} aria-hidden="true" />
              <span>
                Now on the Shopify App Store · Free to install
                <span className={styles.heroBadgeExtra}> · EU-hosted</span>
              </span>
            </span>
            <h1 id="hero-heading" className={styles.heading}>
              Cookie consent for Shopify that{" "}
              <span className={styles.headingAccent}>keeps your ads tracking</span>
            </h1>
            <p className={styles.lead}>
              Google Consent Mode v2, Meta Pixel and Shopify&rsquo;s Customer Privacy
              API all receive the same consent signal. Compliant under GDPR, CCPA and
              other major privacy laws, with no theme code to edit.
            </p>

            <a href={APP_STORE_URL} className={styles.appStoreButton}>
              Get it on the Shopify App Store →
            </a>
            <p className={styles.installAlt}>Or install directly with your shop domain:</p>

            <Form id="install" className={styles.installForm} method="post" action="/auth/login">
              <label className={styles.installLabel} htmlFor="shop">
                Shop domain
              </label>
              <input
                id="shop"
                className={styles.installInput}
                type="text"
                name="shop"
                autoComplete="url"
                placeholder="your-store.myshopify.com"
                required
              />
              <button className={styles.installButton} type="submit">
                Install on Shopify →
              </button>
            </Form>
            <p className={styles.formLegal}>
              Opens in your Shopify admin · Free plan available · By continuing you
              agree to the <Link to={APP_LEGAL_LINKS.terms}>App Terms</Link> and{" "}
              <Link to={APP_LEGAL_LINKS.privacy}>Privacy Policy</Link>
            </p>

            <div className={styles.complianceRow}>
              <span className={styles.complianceLabel}>Compliant with</span>
              {COMPLIANCE_BADGES.map((badge) => (
                <span key={badge} className={styles.complianceBadge}>
                  {badge}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.previewFrame} aria-hidden="true">
            <div className={styles.previewChrome}>
              <span className={styles.previewDot} />
              <span className={styles.previewDot} />
              <span className={styles.previewDot} />
              <span className={styles.previewUrl}>your-store.myshopify.com</span>
            </div>
            <div className={styles.previewBody}>
              <div className={styles.previewStoreBar}>
                <span className={styles.previewStoreName}>Your Store</span>
                <span className={styles.previewStoreNav}>
                  <span>Shop</span>
                  <span>Collections</span>
                  <span>About</span>
                  <span>Cart (0)</span>
                </span>
              </div>
              <div className={styles.previewGrid}>
                <div className={styles.previewTile} />
                <div className={styles.previewTile} />
                <div className={styles.previewTile} />
                <div className={styles.previewTile} />
              </div>
              <div
                role="dialog"
                aria-label="Cookie consent banner preview"
                className={styles.previewBanner}
              >
                <div className={styles.previewBannerTitle}>We value your privacy</div>
                <div className={styles.previewBannerBody}>
                  We use cookies to run the store, measure traffic and show relevant
                  ads. Choose what you allow.
                </div>
                <div className={styles.previewBannerActions}>
                  <span className={styles.previewBtn}>Accept all</span>
                  <span className={styles.previewBtn}>Reject all</span>
                  <span className={styles.previewBtnGhost}>Settings</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className={styles.sectionNavy} aria-label="Key numbers">
          <div className={styles.statsGrid}>
            {platformStats ? (
              <>
                <div className={styles.statCell}>
                  <div className={styles.statNumber}>
                    {platformStats.consentRecords30d.toLocaleString("en-US")}
                  </div>
                  <div className={styles.statLabel}>consent choices in the last 30 days</div>
                </div>
                <div className={styles.statCell}>
                  <div className={styles.statNumber}>{platformStats.countries30d}</div>
                  <div className={styles.statLabel}>visitor countries in the last 30 days</div>
                </div>
                <div className={styles.statCell}>
                  <div className={styles.statNumber}>{platformStats.acceptAllPct}%</div>
                  <div className={styles.statLabel}>of visitors accept all, no dark patterns</div>
                </div>
              </>
            ) : null}
            <div className={styles.statCell}>
              <div className={styles.statNumber}>~2 min</div>
              <div className={styles.statLabel}>average time to go live</div>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-label="Trusted by">
          <div className={styles.trustedByLabel}>TRUSTED BY</div>
          <div className={styles.clientLogos}>
            <img
              src="https://www.cykelfaergen.info/assets/img/logo-88.webp?v=1796115921"
              alt="Cykelfærgen Flensborg fjord logo"
              className={styles.clientLogo}
              loading="lazy"
            />
            <img
              src="https://asasoftware.aero/wp-content/uploads/2020/04/ASA.svg"
              alt="ASA Software logo"
              className={styles.clientLogo}
              loading="lazy"
            />
            <img
              src="https://laesoe-booking.dk/images/logo.png"
              alt="Læsø Booking logo"
              className={`${styles.clientLogo} ${styles.largerLogo}`}
              loading="lazy"
            />
            <img
              src="https://waterless.dk/wp-content/uploads/2025/11/Waterless-scandinavia.png"
              alt="Waterless Scandinavia logo"
              className={`${styles.clientLogo} ${styles.largerLogo}`}
              loading="lazy"
            />
          </div>
        </section>

        <section id="features" className={styles.section} aria-labelledby="features-heading">
          <div className={styles.sectionHead}>
            <span className={styles.sectionEyebrow}>Features</span>
            <h2 id="features-heading" className={styles.sectionTitle}>
              Everything a Shopify store needs. Nothing it doesn&rsquo;t.
            </h2>
          </div>
          <ul className={styles.featureGrid}>
            {LANDING_FEATURES.map((feature, index) => (
              <li key={feature.title} className={styles.featureCard}>
                <span className={styles.featureIcon} aria-hidden="true">
                  <FeatureIcon index={index} />
                </span>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureBody}>{feature.body}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="ads" className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="ads-heading">
          <div className={styles.adSection}>
            <div className={styles.adCopy}>
              <span className={styles.sectionEyebrow}>Ad platform reconciliation</span>
              <h2 id="ads-heading" className={styles.sectionTitle}>
                Stop paying for ad clicks that vanish after the consent wall
              </h2>
              <p className={styles.adLead}>
                Compare paid clicks from Google and Meta with what your analytics
                actually sees after consent. Find out which campaigns lose the most
                and what each consented visitor costs.
              </p>
              <ul className={styles.adChecklist}>
                <li>
                  <span className={styles.adCheck}>✓</span>Clicks vs. consented
                  sessions, per campaign
                </li>
                <li>
                  <span className={styles.adCheck}>✓</span>Cost per consented visitor
                </li>
                <li>
                  <span className={styles.adCheck}>✓</span>Before/after snapshots when
                  you change the banner
                </li>
              </ul>
              <div className={styles.adCtaRow}>
                <a href={APP_STORE_URL} className={styles.installButton}>
                  Start free trial →
                </a>
                <span className={styles.adCtaNote}>Included on the Pro plan</span>
              </div>
            </div>
            <div className={styles.adCard}>
              <div className={styles.adCardHead}>
                <span>Campaign visibility</span>
                <span className={styles.adCardHeadNote}>Illustrative example</span>
              </div>
              <div className={styles.adBars}>
                {AD_CHANNELS.map((channel) => (
                  <div key={channel.label}>
                    <div className={styles.adBarLabel}>
                      <span>{channel.label}</span>
                      <span>{channel.pct}% visible</span>
                    </div>
                    <div className={styles.adBarTrack}>
                      <div
                        className={styles.adBarFill}
                        style={{ width: `${channel.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
              <div className={styles.adCardFoot}>
                <span>% of clicks visible in analytics</span>
                <span>cost / consent</span>
              </div>
            </div>
          </div>
        </section>

        {platformStats ? <PlatformStatsSection stats={platformStats} /> : null}

        <section id="how" className={styles.section} aria-labelledby="how-heading">
          <div className={styles.sectionHeadCentered}>
            <span className={styles.sectionEyebrow}>How it works</span>
            <h2 id="how-heading" className={styles.sectionTitle}>
              Live in three steps
            </h2>
          </div>
          <div className={styles.stepGrid}>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>1</div>
              <h3 className={styles.stepTitle}>Install the app</h3>
              <p className={styles.stepBody}>
                Add it from the Shopify App Store (or enter your store domain above)
                and approve the permissions in Shopify admin.
              </p>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>2</div>
              <h3 className={styles.stepTitle}>Style your banner</h3>
              <p className={styles.stepBody}>
                Pick colors, copy and cookie categories. Your privacy policy link is
                filled in automatically.
              </p>
            </div>
            <div className={styles.stepCard}>
              <div className={styles.stepNumber}>3</div>
              <h3 className={styles.stepTitle}>Enable the app embed</h3>
              <p className={styles.stepBody}>
                Online Store → Themes → Customize → App embeds. Toggle it on and save.
                Done.
              </p>
            </div>
          </div>
          <div className={styles.installDemo}>
            <LazyInstallVideo />
            <p className={styles.installDemoCaption}>
              The install flow, start to finish, inside Shopify admin.
            </p>
          </div>
        </section>

        <section className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="compare-heading">
          <div className={styles.sectionHeadCentered}>
            <span className={styles.sectionEyebrow}>Why not Shopify&rsquo;s built-in banner?</span>
            <h2 id="compare-heading" className={styles.sectionTitle}>
              Shopify stores consent. We help you use it.
            </h2>
          </div>
          <div className={styles.compareWrap}>
            <table className={styles.compareTable}>
              <thead>
                <tr>
                  <th aria-hidden="true"></th>
                  <th>Shopify built-in</th>
                  <th>Intastellar Consents</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map((row) => (
                  <tr key={row.label}>
                    <td>{row.label}</td>
                    <td>{row.builtIn}</td>
                    <td>{row.intastellar}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={styles.sectionNote}>
            <Link to="/shopify-customer-privacy-api">
              Read: how Shopify consent data works, and where it falls short →
            </Link>
          </p>
        </section>

        <section id="pricing" className={styles.section} aria-labelledby="pricing-heading">
          <div className={styles.sectionHeadCentered}>
            <span className={styles.sectionEyebrow}>Pricing</span>
            <h2 id="pricing-heading" className={styles.sectionTitle}>
              The Shopify app is free. Upgrade inside the app when you need insight.
            </h2>
            <p>
              Every store can install and use the banner with Shopify's own consent
              log at no charge. A paid plan unlocks the Intastellar Consents
              Platform — consent analytics and ad-platform reconciliation. Plans
              are billed monthly through Shopify; subscribe from{" "}
              <strong>Plans &amp; billing</strong> inside the app after install.
            </p>
          </div>
          <div className={styles.pricingGrid}>
            <div className={styles.pricingCard}>
              <div className={styles.pricingName}>Free</div>
              <div>
                <span className={styles.pricingPrice}>€0</span>
                <span className={styles.pricingPriceUnit}> / month</span>
              </div>
              <ul className={styles.pricingList}>
                <li>✓ Cookie banner &amp; Customer Privacy API sync</li>
                <li>✓ Google Consent Mode v2</li>
                <li>✓ Unlimited banner views</li>
              </ul>
              <a href={APP_STORE_URL} className={styles.pricingCta}>
                Install free
              </a>
            </div>
            <div className={styles.pricingCard}>
              <div className={styles.pricingName}>Personal</div>
              <div>
                <span className={styles.pricingPrice}>€5</span>
                <span className={styles.pricingPriceUnit}> / month</span>
              </div>
              <ul className={styles.pricingList}>
                <li>✓ Everything in Free</li>
                <li>✓ Intastellar Consents Platform access</li>
              </ul>
              <span className={styles.pricingCta}>Subscribe from the app</span>
            </div>
            <div className={`${styles.pricingCard} ${styles.pricingCardFeatured}`}>
              <span className={styles.pricingBadge}>Most popular</span>
              <div className={styles.pricingName}>Starter</div>
              <div>
                <span className={styles.pricingPrice}>€15</span>
                <span className={styles.pricingPriceUnit}> / month</span>
              </div>
              <ul className={styles.pricingList}>
                <li>✓ Everything in Personal</li>
                <li>✓ Consent analytics dashboard</li>
              </ul>
              <span className={`${styles.pricingCta} ${styles.pricingCtaPrimary}`}>
                Subscribe from the app
              </span>
            </div>
            <div className={styles.pricingCard}>
              <div className={styles.pricingName}>Growth</div>
              <div>
                <span className={styles.pricingPrice}>€30</span>
                <span className={styles.pricingPriceUnit}> / month</span>
              </div>
              <ul className={styles.pricingList}>
                <li>✓ Everything in Starter</li>
                <li>✓ Ad-platform reconciliation</li>
              </ul>
              <span className={styles.pricingCta}>Subscribe from the app</span>
            </div>
            <div className={styles.pricingCard}>
              <div className={styles.pricingName}>Agency Pro</div>
              <div>
                <span className={styles.pricingPrice}>€79</span>
                <span className={styles.pricingPriceUnit}> / month</span>
              </div>
              <ul className={styles.pricingList}>
                <li>✓ Everything in Growth</li>
                <li>✓ Multi-client management</li>
              </ul>
              <span className={styles.pricingCta}>Subscribe from the app</span>
            </div>
          </div>
        </section>

        <section id="faq" className={`${styles.section} ${styles.sectionAlt}`} aria-labelledby="faq-heading">
          <div className={styles.sectionHeadCentered}>
            <span className={styles.sectionEyebrow}>FAQ</span>
            <h2 id="faq-heading" className={styles.sectionTitle}>
              Frequently asked questions
            </h2>
          </div>
          <dl className={styles.faq}>
            {LANDING_FAQ.map((item) => (
              <div key={item.question} className={styles.faqItem}>
                <dt className={styles.faqQuestion}>{item.question}</dt>
                <dd className={styles.faqAnswer}>
                  {item.answer}
                  {"link" in item ? (
                    <>
                      {" "}
                      <a className={styles.faqLink} href={item.link.href}>
                        {item.link.label} →
                      </a>
                    </>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>

        <section className={styles.sectionNavy} aria-labelledby="final-cta-heading">
          <div className={styles.finalCta}>
            <h2 id="final-cta-heading" className={styles.sectionTitle}>
              Your consent banner should feed your analytics
            </h2>
            <p className={styles.finalCtaLead}>
              Install free in two minutes. Upgrade only when you want the insight.
            </p>
            <a href={APP_STORE_URL} className={styles.finalCtaButton}>
              Install on Shopify →
            </a>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>
            &copy; {new Date().getFullYear()} Intastellar Solutions, International
          </span>
          <nav aria-label="Footer" className={styles.footerLinks}>
            <Link to="/legal/privacy">App Privacy Policy</Link>
            <Link to="/legal/terms">App Terms</Link>
            <Link
              to="https://www.intastellar.eu/legal/dpa"
              target="_blank"
              rel="noopener noreferrer"
            >
              DPA
            </Link>
            <a
              href={INTASTELLAR_SUPPORT_LINKS.helpCenter.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {INTASTELLAR_SUPPORT_LINKS.helpCenter.label}
            </a>
            <a
              href={INTASTELLAR_SUPPORT_LINKS.developerDocs.url}
              target="_blank"
              rel="noopener noreferrer"
            >
              {INTASTELLAR_SUPPORT_LINKS.developerDocs.label}
            </a>
            <Link to="/shopify-customer-privacy-api">Customer Privacy API</Link>
            <Link to="https://intastellar.eu" target="_blank" rel="noopener noreferrer">
              intastellar.eu
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
