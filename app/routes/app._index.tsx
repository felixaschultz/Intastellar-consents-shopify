import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import {
  useFetcher,
  useLoaderData,
  type ShouldRevalidateFunction,
} from "@remix-run/react";
import {
  Page,
  Text,
  Card,
  Button,
  BlockStack,
  Box,
  TextField,
  Select,
  InlineStack,
  Banner,
  Collapsible,
  FooterHelp,
  FormLayout,
  Link,
} from "@shopify/polaris";
import { SaveBar, TitleBar, useAppBridge } from "@shopify/app-bridge-react";
import { AppEmbedStatusCard } from "../components/settings/AppEmbedStatusCard";
import { ColorField } from "../components/settings/ColorField";
import { LogoPicker } from "../components/settings/LogoPicker";
import { RequiredCookiesList } from "../components/settings/RequiredCookiesList";
import { TagInput } from "../components/settings/TagInput";
import { IntegrationStatusList } from "../components/settings/IntegrationStatusList";
import { shopifyStandardCookies } from "../lib/shopify-standard-cookies";
import { authenticate } from "../shopify.server";
import {
  defaultIntaConfig,
  fetchAppInstallationHomeRaw,
  parseIntaConfigFromMetafieldValue,
  parseOnboardingState,
  parseRequiredCookiesFromFormJson,
  saveAppInstallationIntaConfig,
  saveOnboardingState,
  type IntaConfig,
} from "../lib/intastellar-metafields.server";
import {
  BANNER_LANGUAGE_OPTIONS,
  normalizeBannerLanguage,
} from "../lib/intastellar-banner-languages";
import { fetchShopBrandAssets } from "../lib/shop-brand-logo.server";
import {
  buildThemeEditorAppEmbedUrl,
  fetchAppEmbedStatus,
} from "../lib/theme-app-extension.server";
import { throwGraphqlFailure } from "../lib/admin-graphql.server";
import { scanThemeForIntegrations } from "../lib/integration-detection.server";
import { publicSiteBase, SHOPIFY_APP_IDENTITY } from "../lib/shopify-app-seo";

// Code-split: most page loads are returning merchants who've already
// completed onboarding, so this shouldn't bloat everyone's initial bundle.
const IntastellarOnboardingModal = lazy(() =>
  import("../components/IntastellarOnboardingModal").then((mod) => ({
    default: mod.IntastellarOnboardingModal,
  })),
);

const DOCS_URL = SHOPIFY_APP_IDENTITY.developerDocsUrl;
const HELP_URL = SHOPIFY_APP_IDENTITY.helpCenterUrl;

function parseStringArray(raw: string): string[] {
  const t = raw.trim();
  if (!t) return [];
  try {
    const parsed = JSON.parse(t) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((x): x is string => typeof x === "string");
    }
  } catch {
    /* fall through */
  }
  return t
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function buildPreviewSrc(previewUrl: string, config: IntaConfig): string {
  return `${previewUrl}#${encodeURIComponent(JSON.stringify(config))}`;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin } = await authenticate.admin(request);

  // The installation query doesn't depend on shop data for its own request
  // (only for parsing a fallback default afterward), so run both network
  // calls concurrently instead of awaiting them back-to-back.
  const [shopRes, homeDataRaw, appEmbedStatus] = await Promise.all([
    admin.graphql(
      `#graphql
      query IntaBannerLoader {
        shop {
          id
          name
          myshopifyDomain
          primaryDomain {
            host
          }
        }
      }`,
    ),
    fetchAppInstallationHomeRaw(admin),
    fetchAppEmbedStatus(admin),
  ]);
  const shopJson = (await shopRes.json()) as {
    data?: {
      shop?: {
        id: string;
        name?: string;
        myshopifyDomain?: string;
        primaryDomain?: { host?: string };
      };
    };
    errors?: { message?: string }[];
  };
  if (shopJson.errors?.length) {
    throwGraphqlFailure("Shop query failed", shopJson);
  }
  const shopNode = shopJson.data?.shop;
  if (!shopNode?.id) {
    throw new Response("Shop unavailable", { status: 500 });
  }

  const primaryDomainHost = shopNode.primaryDomain?.host ?? "";
  const shopCtx = {
    name: String(shopNode.name ?? ""),
    primaryDomainHost,
  };

  const config = parseIntaConfigFromMetafieldValue(
    homeDataRaw.bannerRaw,
    shopCtx,
  );
  const onboarding = parseOnboardingState(homeDataRaw.onboardingRaw);

  const themeEditorEmbedUrl =
    buildThemeEditorAppEmbedUrl(
      shopNode.myshopifyDomain as string,
      process.env.SHOPIFY_API_KEY,
    ) ??
    `https://${shopNode.myshopifyDomain}/admin/themes/current/editor?context=apps`;
  /** Settings → Customer privacy (cookie banner, regions, consent activity in Shopify admin). */
  // Shopify admin pages refuse to load inside the app iframe, so this link
  // must open in the top window (see AppEmbedStatusCard).
  const storeHandle = String(shopNode.myshopifyDomain).replace(
    /\.myshopify\.com$/,
    "",
  );
  const shopifyConsentLogOverviewUrl = `https://admin.shopify.com/store/${storeHandle}/settings/privacy/consent-log`;
  return {
    config,
    shop: {
      myshopifyDomain: shopNode.myshopifyDomain as string,
      name: shopCtx.name,
      primaryDomainHost,
    },
    themeEditorEmbedUrl,
    shopifyConsentLogOverviewUrl,
    appEmbedStatus,
    settingsSaved: Boolean(homeDataRaw.bannerRaw),
    storefrontUrl: `https://${primaryDomainHost || shopNode.myshopifyDomain}`,
    onboardingCompleted: onboarding.completed,
    // Must be a different site from the app so the preview runs in its own
    // process (see routes/banner-preview.ts). In dev, PUBLIC_SITE_URL points
    // at production, which doesn't know this route yet, so use the app itself.
    bannerPreviewUrl: `${
      process.env.NODE_ENV === "production" ? publicSiteBase() : ""
    }/banner-preview`,
  };
};

// "loadShopLogo" and "checkEmbed" only read data, so there's nothing to refresh
// afterwards. Revalidating re-ran this loader (auth + Admin API calls) and
// re-rendered the whole form a few seconds into every page load.
const READ_ONLY_INTENTS = new Set([
  "loadShopLogo",
  "checkEmbed",
  "detectIntegrations",
]);
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formData,
  defaultShouldRevalidate,
}) => {
  if (READ_ONLY_INTENTS.has(String(formData?.get("intent") ?? ""))) {
    return false;
  }
  return defaultShouldRevalidate;
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "detectIntegrations") {
    return {
      ok: true as const,
      intent: "detectIntegrations" as const,
      scan: await scanThemeForIntegrations(admin),
    };
  }

  if (intent === "checkEmbed") {
    return {
      ok: true as const,
      intent: "checkEmbed" as const,
      status: await fetchAppEmbedStatus(admin),
    };
  }

  const shopRes = await admin.graphql(
    `#graphql
    query IntaBannerActionContext {
      shop {
        id
        name
        primaryDomain { host }
      }
      currentAppInstallation {
        id
      }
    }`,
  );
  const shopJson = await shopRes.json();
  const shopNode = shopJson.data?.shop;
  const installationId = shopJson.data?.currentAppInstallation?.id as
    | string
    | undefined;
  if (!shopNode?.id || !installationId) {
    return {
      ok: false as const,
      message: "Shop or app installation unavailable",
    };
  }

  if (intent === "completeOnboarding") {
    const result = await saveOnboardingState(admin, installationId, {
      completed: true,
    });
    if (!result.ok) {
      return { ok: false as const, message: result.message };
    }
    return { ok: true as const, intent: "completeOnboarding" as const };
  }

  if (intent === "loadShopLogo") {
    try {
      const result = await fetchShopBrandAssets(admin);
      if (!result.logo) {
        return {
          ok: false as const,
          intent: "loadShopLogo" as const,
          message:
            "No logo found in checkout branding or your live theme. Add a logo under Online Store → Themes → Customize, or paste a logo URL manually.",
          diagnostics: result.loadDiagnostics,
        };
      }
      return {
        ok: true as const,
        intent: "loadShopLogo" as const,
        logo: result.logo,
        color: result.color,
      };
    } catch (err) {
      return {
        ok: false as const,
        intent: "loadShopLogo" as const,
        message:
          err instanceof Error ? err.message : "Could not load shop logo",
      };
    }
  }

  const primaryDomainHost = shopNode.primaryDomain?.host ?? "";
  const shopCtx = {
    name: String(shopNode.name ?? ""),
    primaryDomainHost,
  };

  const config: IntaConfig = {
    policy_link: String(form.get("policy_link") ?? "").trim(),
    settings: {
      ...defaultIntaConfig(shopCtx).settings,
      rootDomain: String(form.get("rootDomain") ?? "").trim(),
      company: String(form.get("company") ?? "").trim(),
      arrange:
        form.get("arrange") === "rtl"
          ? ("rtl" as const)
          : ("ltr" as const),
      color: String(form.get("color") ?? "").trim(),
      novaBackgroundColor: String(form.get("novaBackgroundColor") ?? "").trim(),
      logo: String(form.get("logo") ?? "").trim(),
      design: String(form.get("design") ?? "").trim(),
      language: normalizeBannerLanguage(form.get("language")),
      gtagId: String(form.get("gtagId") ?? "").trim(),
      requiredCookies: parseRequiredCookiesFromFormJson(
        String(form.get("requiredCookies") ?? ""),
      ),
      keepInLocalStorage: parseStringArray(
        String(form.get("keepInLocalStorage") ?? ""),
      ),
    },
  };

  if (!config.policy_link) {
    config.policy_link = defaultIntaConfig(shopCtx).policy_link;
  }
  if (!config.settings.rootDomain) {
    config.settings.rootDomain = defaultIntaConfig(shopCtx).settings.rootDomain;
  }
  if (!config.settings.company) {
    config.settings.company = defaultIntaConfig(shopCtx).settings.company;
  }
  if (!config.settings.design) {
    config.settings.design = defaultIntaConfig(shopCtx).settings.design;
  }
  if (!config.settings.color) {
    config.settings.color = defaultIntaConfig(shopCtx).settings.color;
  }
  if (!config.settings.novaBackgroundColor) {
    config.settings.novaBackgroundColor =
      defaultIntaConfig(shopCtx).settings.novaBackgroundColor;
  }

  const result = await saveAppInstallationIntaConfig(
    admin,
    installationId,
    config,
  );
  if (!result.ok) {
    return { ok: false as const, message: result.message };
  }
  return { ok: true as const, config };
};

const LAYOUT_OPTIONS = [
  { label: "Overlay", value: "overlay" },
  { label: "Full width banner", value: "banner" },
  { label: "Banner", value: "bannerV2" },
  { label: "Premium", value: "premium" },
  { label: "Nova", value: "nova" },
];

const POSITION_OPTIONS = [
  { label: "Left side", value: "ltr" },
  { label: "Right side", value: "rtl" },
];

const SAVE_BAR_ID = "inta-banner-settings-save-bar";

function cloneConfig(c: IntaConfig): IntaConfig {
  return {
    ...c,
    settings: {
      ...c.settings,
      requiredCookies: c.settings.requiredCookies.map((r) => ({ ...r })),
      keepInLocalStorage: [...c.settings.keepInLocalStorage],
    },
  };
}

function configToFormData(c: IntaConfig): FormData {
  const fd = new FormData();
  fd.set("policy_link", c.policy_link);
  fd.set("rootDomain", c.settings.rootDomain);
  fd.set("company", c.settings.company);
  fd.set("arrange", c.settings.arrange);
  fd.set("color", c.settings.color);
  fd.set("novaBackgroundColor", c.settings.novaBackgroundColor);
  fd.set("logo", c.settings.logo);
  fd.set("design", c.settings.design);
  fd.set("language", c.settings.language);
  fd.set("gtagId", c.settings.gtagId);
  fd.set("requiredCookies", JSON.stringify(c.settings.requiredCookies));
  fd.set("keepInLocalStorage", JSON.stringify(c.settings.keepInLocalStorage));
  return fd;
}

// Narrow: one column — Appearance, then the preview, then everything else, so
// the preview sits right under the controls that change it most.
// Wide: the preview gets its own sticky column next to the form.
const SETTINGS_GRID_CSS = `
.inta-settings-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--p-space-400);
}
.inta-settings-preview-frame { height: 480px; }
@media (min-width: 48em) {
  .inta-settings-grid {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    align-items: start;
  }
  .inta-settings-appearance { grid-column: 1; grid-row: 1; }
  .inta-settings-rest { grid-column: 1; grid-row: 2; }
  .inta-settings-preview {
    grid-column: 2;
    grid-row: 1 / span 2;
    align-self: stretch;
  }
  .inta-settings-preview-sticky {
    position: sticky;
    top: var(--p-space-400);
  }
  .inta-settings-preview-frame { height: max(420px, calc(100vh - 160px)); }
}
`;

function BannerPreviewFrame({ src }: { src: string }) {
  return (
    <Box
      borderWidth="025"
      borderColor="border"
      borderRadius="200"
      overflowX="hidden"
      overflowY="hidden"
    >
      <iframe
        title="Intastellar Consents banner preview"
        sandbox="allow-scripts allow-same-origin allow-forms"
        className="inta-settings-preview-frame"
        style={{ width: "100%", border: "none", display: "block" }}
        src={src}
      />
    </Box>
  );
}

export default function Index() {
  const {
    config: initial,
    themeEditorEmbedUrl,
    shopifyConsentLogOverviewUrl,
    appEmbedStatus: initialEmbedStatus,
    settingsSaved,
    storefrontUrl,
    shop,
    onboardingCompleted,
    bannerPreviewUrl,
  } = useLoaderData<typeof loader>();
  const shopify = useAppBridge();

  const fetcher = useFetcher<typeof action>();
  const logoFetcher = useFetcher<typeof action>();
  const embedFetcher = useFetcher<typeof action>();
  const integrationsFetcher = useFetcher<typeof action>();

  const [detectedShopLogo, setDetectedShopLogo] = useState<string | null>(null);
  const [logoLoadError, setLogoLoadError] = useState<string | null>(null);
  const [logoLoadDiagnostics, setLogoLoadDiagnostics] = useState<string[]>([]);
  const [shopBrandColor, setShopBrandColor] = useState<string | null>(null);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  // `saved` is what's stored on the shop; `config` is what's on screen. The
  // save bar shows whenever they differ.
  const [saved, setSaved] = useState<IntaConfig>(() => cloneConfig(initial));
  const [config, setConfig] = useState<IntaConfig>(() => cloneConfig(initial));

  const dirty = useMemo(
    () => JSON.stringify(saved) !== JSON.stringify(config),
    [saved, config],
  );

  const updateSettings = useCallback(
    (patch: Partial<IntaConfig["settings"]>) => {
      setConfig((c) => ({ ...c, settings: { ...c.settings, ...patch } }));
    },
    [],
  );

  // ---- App embed status ----------------------------------------------------
  const embedStatus =
    embedFetcher.data &&
    "intent" in embedFetcher.data &&
    embedFetcher.data.intent === "checkEmbed"
      ? embedFetcher.data.status
      : initialEmbedStatus;
  const checkingEmbed = embedFetcher.state !== "idle";

  const recheckEmbed = useCallback(() => {
    embedFetcher.submit({ intent: "checkEmbed" }, { method: "post" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Merchants activate the embed in another tab; check again when they return.
  useEffect(() => {
    if (embedStatus === "active") return;
    const onFocus = () => {
      if (embedFetcher.state === "idle") recheckEmbed();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [embedStatus, embedFetcher.state, recheckEmbed]);

  // ---- Integration detection -----------------------------------------------
  // Reads every snippet/section in the theme, so it runs after first paint.
  const detectIntegrations = useCallback(() => {
    integrationsFetcher.submit({ intent: "detectIntegrations" }, { method: "post" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    detectIntegrations();
  }, [detectIntegrations]);
  const integrationScan =
    integrationsFetcher.data &&
    "intent" in integrationsFetcher.data &&
    integrationsFetcher.data.intent === "detectIntegrations"
      ? integrationsFetcher.data.scan
      : null;

  // ---- Store logo / brand color detection ----------------------------------
  // true until the first (automatic) detection resolves; distinguishes the
  // passive on-mount attempt (prefill empty fields only) from an explicit
  // "Use store logo" click (always apply).
  const autoDetectRef = useRef(true);

  // Runs after the initial paint instead of blocking the loader — logo/color
  // auto-detection needs several sequential Admin API round-trips.
  useEffect(() => {
    logoFetcher.submit({ intent: "loadShopLogo" }, { method: "post" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const data = logoFetcher.data;
    if (!data || !("intent" in data) || data.intent !== "loadShopLogo") return;
    const isAutoDetect = autoDetectRef.current;
    autoDetectRef.current = false;

    if (data.ok && "logo" in data) {
      setDetectedShopLogo(data.logo);
      setShopBrandColor(data.color ?? null);
      setLogoLoadError(null);
      setLogoLoadDiagnostics([]);
      const apply = (c: IntaConfig): IntaConfig => ({
        ...c,
        settings: {
          ...c.settings,
          logo: isAutoDetect ? c.settings.logo || data.logo : data.logo,
          color: isAutoDetect
            ? c.settings.color || data.color || c.settings.color
            : data.color || c.settings.color,
        },
      });
      setConfig(apply);
      // The silent prefill on load fills gaps rather than being an edit by
      // the merchant, so it shouldn't pop the save bar on every visit.
      if (isAutoDetect) setSaved(apply);
      return;
    }
    if (!data.ok && "message" in data) {
      setLogoLoadDiagnostics(
        "diagnostics" in data && Array.isArray(data.diagnostics)
          ? data.diagnostics
          : [],
      );
      if (!isAutoDetect) setLogoLoadError(data.message);
    }
  }, [logoFetcher.data]);

  const useStoreLogo = useCallback(() => {
    setLogoLoadError(null);
    setLogoLoadDiagnostics([]);
    if (detectedShopLogo) {
      updateSettings({ logo: detectedShopLogo });
      return;
    }
    logoFetcher.submit({ intent: "loadShopLogo" }, { method: "post" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [detectedShopLogo, updateSettings]);

  // ---- Save / discard ------------------------------------------------------
  const saving = fetcher.state !== "idle";
  const saveError =
    fetcher.data && "ok" in fetcher.data && fetcher.data.ok === false
      ? fetcher.data.message
      : null;

  useEffect(() => {
    const data = fetcher.data;
    if (fetcher.state !== "idle") return;
    if (data && data.ok === true && "config" in data) {
      setSaved(cloneConfig(data.config));
      setConfig(cloneConfig(data.config));
      shopify.toast.show("Banner settings saved");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetcher.data, fetcher.state]);

  const save = () => fetcher.submit(configToFormData(config), { method: "post" });
  const discard = () => setConfig(cloneConfig(saved));

  // ---- Preview -------------------------------------------------------------
  // Each config change reloads the preview page (re-running uc.js). That runs
  // in the preview's own process, but reloading on every keystroke still
  // wastes work, so only update the preview after edits pause for a moment.
  const [debouncedPreviewConfig, setDebouncedPreviewConfig] = useState(config);
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedPreviewConfig(config), 400);
    return () => clearTimeout(timer);
  }, [config]);

  const previewSrc = useMemo(
    () => buildPreviewSrc(bannerPreviewUrl, debouncedPreviewConfig),
    [bannerPreviewUrl, debouncedPreviewConfig],
  );

  const previewHint = "This is how the banner will look on your store.";

  const s = config.settings;
  const standardCookies = useMemo(
    () => shopifyStandardCookies(s.rootDomain || shop.primaryDomainHost),
    [s.rootDomain, shop.primaryDomainHost],
  );

  const appearanceCard = (
    <Card>
      <BlockStack gap="400">
        <Text as="h2" variant="headingMd">
          Appearance
        </Text>
        <FormLayout>
          <FormLayout.Group>
            <Select
              label="Layout"
              options={LAYOUT_OPTIONS}
              value={s.design}
              onChange={(v) => updateSettings({ design: v })}
            />
            <Select
              label="Position"
              options={POSITION_OPTIONS}
              value={s.arrange}
              onChange={(v) =>
                updateSettings({ arrange: v === "rtl" ? "rtl" : "ltr" })
              }
            />
          </FormLayout.Group>
          <FormLayout.Group>
            <ColorField
              id="banner-color-picker"
              label="Accent color"
              value={s.color}
              fallback="#1a1a1a"
              onChange={(v) => updateSettings({ color: v })}
              helpText={
                shopBrandColor
                  ? "Prefilled from your store's brand color."
                  : undefined
              }
            />
            {s.design === "nova" ? (
              <ColorField
                id="nova-background-color-picker"
                label="Background color"
                value={s.novaBackgroundColor}
                fallback="#ffffff"
                onChange={(v) => updateSettings({ novaBackgroundColor: v })}
              />
            ) : null}
          </FormLayout.Group>
          {logoLoadError ? (
            <Banner
              tone="warning"
              onDismiss={() => {
                setLogoLoadError(null);
                setLogoLoadDiagnostics([]);
              }}
            >
              <BlockStack gap="200">
                <p>{logoLoadError}</p>
                {logoLoadDiagnostics.length > 0 ? (
                  <ul style={{ margin: 0, paddingLeft: "1.25rem" }}>
                    {logoLoadDiagnostics.map((line) => (
                      <li key={line}>
                        <Text as="span" variant="bodySm">
                          {line}
                        </Text>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </BlockStack>
            </Banner>
          ) : null}
          <LogoPicker
            value={s.logo}
            shopName={shop.name}
            detectedLogo={detectedShopLogo}
            detecting={logoFetcher.state !== "idle"}
            onChange={(logo) => updateSettings({ logo })}
            onUseStoreLogo={useStoreLogo}
          />
        </FormLayout>
      </BlockStack>
    </Card>
  );

  const otherCards = (
    <BlockStack gap="400">
      <Card>
        <BlockStack gap="400">
          <Text as="h2" variant="headingMd">
            Content
          </Text>
          <FormLayout>
            <TextField
              label="Company or brand name"
              value={s.company}
              onChange={(v) => updateSettings({ company: v })}
              autoComplete="organization"
            />
            <TextField
              label="Privacy policy URL"
              value={config.policy_link}
              onChange={(v) => setConfig((c) => ({ ...c, policy_link: v }))}
              autoComplete="url"
              helpText="Linked from the banner."
            />
            <Select
              label="Language"
              options={[...BANNER_LANGUAGE_OPTIONS]}
              value={s.language}
              onChange={(v) =>
                updateSettings({ language: normalizeBannerLanguage(v) })
              }
              helpText="Auto matches the language of your storefront."
            />
          </FormLayout>
        </BlockStack>
      </Card>

      <Card>
        <BlockStack gap="400">
          <Text as="h2" variant="headingMd">
            Tracking
          </Text>
          <TextField
            label="Google Analytics measurement ID"
            value={s.gtagId}
            onChange={(v) => updateSettings({ gtagId: v })}
            autoComplete="off"
            placeholder="G-XXXXXXXXXX"
            helpText="Optional."
          />
          <IntegrationStatusList
            embedStatus={embedStatus}
            scan={integrationScan}
            scanning={integrationsFetcher.state !== "idle"}
            onRescan={detectIntegrations}
            savedGtagId={saved.settings.gtagId}
          />
        </BlockStack>
      </Card>

      <Card>
        <BlockStack gap="400">
          <InlineStack align="space-between" blockAlign="center">
            <Text as="h2" variant="headingMd">
              Advanced
            </Text>
            <Button
              variant="plain"
              disclosure={advancedOpen ? "up" : "down"}
              onClick={() => setAdvancedOpen((o) => !o)}
              ariaExpanded={advancedOpen}
              ariaControls="inta-advanced-settings"
            >
              {advancedOpen ? "Hide" : "Show"}
            </Button>
          </InlineStack>
          <Collapsible id="inta-advanced-settings" open={advancedOpen}>
            <BlockStack gap="500">
              <BlockStack gap="200">
                <Text as="h3" variant="headingSm">
                  Required cookies
                </Text>
                <Text as="p" variant="bodySm" tone="subdued">
                  Cookies your store needs to work, such as cart or session
                  cookies.
                </Text>
                <RequiredCookiesList
                  standardCookies={standardCookies}
                  cookies={s.requiredCookies}
                  onChange={(requiredCookies) =>
                    updateSettings({ requiredCookies })
                  }
                />
              </BlockStack>
              <TagInput
                label="Keep in localStorage"
                placeholder="Type a key and press Enter"
                helpText="localStorage keys that should be kept."
                values={s.keepInLocalStorage}
                onChange={(keepInLocalStorage) =>
                  updateSettings({ keepInLocalStorage })
                }
              />
              <TextField
                label="Root domain"
                value={s.rootDomain}
                onChange={(v) => updateSettings({ rootDomain: v })}
                autoComplete="off"
                helpText={`Defaults to ${shop.primaryDomainHost || shop.myshopifyDomain}.`}
              />
            </BlockStack>
          </Collapsible>
        </BlockStack>
      </Card>
    </BlockStack>
  );

  return (
    <Page fullWidth>
      <TitleBar title="Intastellar Consents" />
      <SaveBar id={SAVE_BAR_ID} open={dirty} discardConfirmation>
        <button
          variant="primary"
          onClick={save}
          loading={saving ? "" : undefined}
          disabled={saving}
        />
        <button onClick={discard} disabled={saving} />
      </SaveBar>
      <Suspense fallback={null}>
        <IntastellarOnboardingModal
          themeEditorEmbedUrl={themeEditorEmbedUrl}
          docsUrl={DOCS_URL}
          storefrontUrl={storefrontUrl}
          onboardingCompleted={onboardingCompleted}
          settingsSaved={settingsSaved}
          embedStatus={embedStatus}
          checkingEmbed={checkingEmbed}
          onRecheckEmbed={recheckEmbed}
        />
      </Suspense>
      <BlockStack gap="500">
        <AppEmbedStatusCard
          status={embedStatus}
          checking={checkingEmbed}
          themeEditorEmbedUrl={themeEditorEmbedUrl}
          consentLogUrl={shopifyConsentLogOverviewUrl}
          onRecheck={recheckEmbed}
        />

        {saveError ? <Banner tone="critical">{saveError}</Banner> : null}

        <style>{SETTINGS_GRID_CSS}</style>
        <div className="inta-settings-grid">
          <div className="inta-settings-appearance">{appearanceCard}</div>
          <div className="inta-settings-preview">
            <div className="inta-settings-preview-sticky">
              <Card>
                <BlockStack gap="300">
                  <Text as="h2" variant="headingMd">
                    Preview
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {previewHint}
                  </Text>
                  <BannerPreviewFrame src={previewSrc} />
                </BlockStack>
              </Card>
            </div>
          </div>
          <div className="inta-settings-rest">{otherCards}</div>
        </div>
      </BlockStack>
      <FooterHelp>
        Need help? Read the{" "}
        <Link url={DOCS_URL} target="_blank">
          documentation
        </Link>{" "}
        or visit the{" "}
        <Link url={HELP_URL} target="_blank">
          help center
        </Link>
        .
      </FooterHelp>
    </Page>
  );
}
