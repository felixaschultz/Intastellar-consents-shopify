import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData } from "@remix-run/react";
import { login } from "../../shopify.server";
import {
  INTASTELLAR_SUPPORT_LINKS,
  PUBLIC_SITE_URL,
  SHOPIFY_APP_META,
  shopifyAppStoreUrl,
} from "../../lib/shopify-app-seo";
import { APP_LEGAL_LINKS } from "../../lib/legal-content";
import { loginErrorMessage } from "./error.server";
import styles from "./styles.module.css";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const errors = loginErrorMessage(await login(request));
  const url = new URL(request.url);
  const shopFromQuery = url.searchParams.get("shop")?.trim() ?? "";

  return { errors, shopFromQuery };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const errors = loginErrorMessage(await login(request));
  return { errors };
};

export const meta = () => [
  { title: `${SHOPIFY_APP_META.title} — Log in` },
  {
    name: "description",
    content:
      "Log in to Intastellar Consents for Shopify. Enter your store domain to open the app in Shopify admin and manage cookie consent.",
  },
  { name: "robots", content: "index, follow" },
  { tagName: "link", rel: "canonical", href: `${PUBLIC_SITE_URL}auth/login` },
];

const APP_STORE_URL = shopifyAppStoreUrl();

const HIGHLIGHTS = [
  "Google Consent Mode v2 & Meta Pixel in sync",
  "Shopify Customer Privacy API, one consent ID",
  "EU-hosted, no theme code to edit",
] as const;

export default function AuthLoginPage() {
  const { errors, shopFromQuery } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const [shop, setShop] = useState(shopFromQuery);
  const fieldErrors = actionData?.errors ?? errors;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <Link to="/" className={styles.logoLink}>
            <img
              src="https://intastellar.eu/assets/logos/intastellar-consents-logo.svg"
              alt="Intastellar Consents by Intastellar Solutions, International"
              className={styles.logoImage}
            />
            <span className={styles.forShopifyPill}>for Shopify</span>
          </Link>
          <Link to="/" className={styles.homeLink}>
            <span aria-hidden="true">←</span> Back to site
          </Link>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.layout}>
          <section className={styles.card} aria-labelledby="login-heading">
            <h1 id="login-heading" className={styles.title}>
              Log in to your store
            </h1>
            <p className={styles.lead}>
              Enter your Shopify store domain and we&rsquo;ll open Intastellar
              Consents in your Shopify admin.
            </p>

            <Form className={styles.form} method="post" action="/auth/login">
              <div className={styles.field}>
                <label className={styles.fieldLabel} htmlFor="shop">
                  Shop domain
                </label>
                <input
                  id="shop"
                  className={`${styles.input}${fieldErrors.shop ? ` ${styles.inputError}` : ""}`}
                  type="text"
                  name="shop"
                  value={shop}
                  onChange={(e) => setShop(e.target.value)}
                  autoComplete="url"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  inputMode="url"
                  placeholder="your-store.myshopify.com"
                  aria-invalid={fieldErrors.shop ? "true" : "false"}
                  aria-describedby={fieldErrors.shop ? "shop-error" : "shop-help"}
                  required
                />
                {fieldErrors.shop ? (
                  <p id="shop-error" className={styles.fieldError} role="alert">
                    {fieldErrors.shop}
                  </p>
                ) : (
                  <p id="shop-help" className={styles.fieldHelp}>
                    Your .myshopify.com address, or a custom domain connected to
                    your store.
                  </p>
                )}
              </div>

              <button className={styles.submit} type="submit">
                Continue with Shopify →
              </button>
            </Form>

            <p className={styles.legal}>
              By continuing you agree to the{" "}
              <Link to={APP_LEGAL_LINKS.terms}>App Terms</Link> and{" "}
              <Link to={APP_LEGAL_LINKS.privacy}>Privacy Policy</Link>.
            </p>

            <div className={styles.installBox}>
              <span>Not installed yet?</span>
              <a href={APP_STORE_URL}>Get it on the Shopify App Store →</a>
            </div>
          </section>

          <aside className={styles.brandPanel} aria-label="About Intastellar Consents">
            <span className={styles.brandEyebrow}>Intastellar Consents</span>
            <p className={styles.brandTitle}>
              Cookie consent that keeps your ads tracking.
            </p>
            <ul className={styles.brandList}>
              {HIGHLIGHTS.map((item) => (
                <li key={item}>
                  <span className={styles.brandCheck} aria-hidden="true">
                    ✓
                  </span>
                  {item}
                </li>
              ))}
            </ul>
            <p className={styles.brandHelp}>
              Need help?{" "}
              <a
                href={INTASTELLAR_SUPPORT_LINKS.helpCenter.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit the help center
              </a>
            </p>
          </aside>
        </div>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>
            &copy; {new Date().getFullYear()} Intastellar Solutions, International
          </span>
          <nav className={styles.footerLinks} aria-label="Site links">
            <Link to={APP_LEGAL_LINKS.privacy}>App Privacy</Link>
            <Link to={APP_LEGAL_LINKS.terms}>App Terms</Link>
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
            <a
              href="https://www.intastellar.eu/legal/privacy"
              target="_blank"
              rel="noopener noreferrer"
            >
              General Privacy
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
