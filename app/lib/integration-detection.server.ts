import { themeFileBodyToUtf8 } from "./shop-brand-logo.server";

type AdminClient = {
  graphql: (
    query: string,
    options?: { variables?: Record<string, unknown> },
  ) => Promise<Response>;
};

export type DetectableIntegration = "google" | "meta" | "uet" | "clarity";

export type ThemeIntegrationScan = {
  /** false when the theme couldn't be read; `found` is then all false. */
  checked: boolean;
  found: Record<DetectableIntegration, boolean>;
};

/**
 * Tag signatures of each tool's standard install snippet. A storefront fetch
 * isn't an option (Shopify answers server requests with a bot challenge, and
 * dev stores are password-protected), so this reads the published theme.
 * Tools added through other apps' web pixels or Customer events aren't in the
 * theme and can't be seen from the Admin API.
 */
const SIGNATURES: Record<DetectableIntegration, RegExp[]> = {
  google: [
    /googletagmanager\.com\/(gtag\/js|gtm\.js)/i,
    /gtag\(\s*['"]config['"]\s*,\s*['"](G|AW|GT|UA)-/i,
  ],
  meta: [/connect\.facebook\.net\/[^"'\s]*\/fbevents\.js/i, /fbq\(\s*['"]init['"]/i],
  uet: [/bat\.bing\.com\/bat\.js/i, /\buetq\b/],
  clarity: [/clarity\.ms\/tag\//i],
};

// Where merchants and themes paste tracking snippets: the layout, snippets,
// sections, and "Custom liquid" blocks saved in template / section-group JSON.
const THEME_FILE_PATTERNS = [
  "layout/*.liquid",
  "snippets/*.liquid",
  "sections/*.liquid",
  "sections/*.json",
  "templates/*.json",
];

const MAX_PAGES = 5;

const THEME_FILES_QUERY = `#graphql
  query IntaIntegrationThemeFiles($filenames: [String!], $after: String) {
    themes(first: 1, roles: [MAIN]) {
      nodes {
        files(filenames: $filenames, first: 250, after: $after) {
          nodes {
            body {
              ... on OnlineStoreThemeFileBodyText { content }
              ... on OnlineStoreThemeFileBodyBase64 { contentBase64 }
              ... on OnlineStoreThemeFileBodyUrl { url }
            }
          }
          pageInfo { hasNextPage endCursor }
        }
      }
    }
  }`;

type FilesPage = {
  data?: {
    themes?: {
      nodes?: Array<{
        files?: {
          nodes?: { body?: Record<string, unknown> }[];
          pageInfo?: { hasNextPage?: boolean; endCursor?: string | null };
        };
      }>;
    };
  };
  errors?: unknown[];
};

export async function scanThemeForIntegrations(
  admin: AdminClient,
): Promise<ThemeIntegrationScan> {
  const found: Record<DetectableIntegration, boolean> = {
    google: false,
    meta: false,
    uet: false,
    clarity: false,
  };
  const keys = Object.keys(SIGNATURES) as DetectableIntegration[];

  try {
    let after: string | null = null;
    for (let page = 0; page < MAX_PAGES; page++) {
      const res = await admin.graphql(THEME_FILES_QUERY, {
        variables: { filenames: THEME_FILE_PATTERNS, after },
      });
      const json = (await res.json()) as FilesPage;
      const files = json.data?.themes?.nodes?.[0]?.files;
      if (json.errors?.length || !files) {
        return { checked: false, found };
      }

      for (const node of files.nodes ?? []) {
        const text = await themeFileBodyToUtf8(node.body);
        if (!text) continue;
        for (const key of keys) {
          if (!found[key] && SIGNATURES[key].some((re) => re.test(text))) {
            found[key] = true;
          }
        }
      }

      if (keys.every((k) => found[k])) break;
      if (!files.pageInfo?.hasNextPage) break;
      after = files.pageInfo.endCursor ?? null;
    }
    return { checked: true, found };
  } catch {
    return { checked: false, found };
  }
}
