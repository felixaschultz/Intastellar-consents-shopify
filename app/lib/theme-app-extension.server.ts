import { loadMainThemeSettingsJson } from "./shop-brand-logo.server";

/**
 * Theme app embed deep link — handle must match the Liquid block filename (without .liquid).
 * @see extensions/intastellar-consents-banner/blocks/intastellar-consents.liquid
 * @see https://shopify.dev/docs/apps/build/online-store/theme-app-extensions/configuration#app-embed-block-deep-linking
 */
export const THEME_APP_EMBED_BLOCK_HANDLE = "intastellar-consents";

export function buildThemeEditorAppEmbedUrl(
  myshopifyDomain: string,
  apiKey: string | undefined,
): string | null {
  const key = apiKey?.trim();
  if (!key) return null;
  const params = new URLSearchParams({
    context: "apps",
    template: "index",
    activateAppId: `${key}/${THEME_APP_EMBED_BLOCK_HANDLE}`,
  });
  return `https://${myshopifyDomain}/admin/themes/current/editor?${params.toString()}`;
}

export type AppEmbedStatus = "active" | "inactive" | "unknown";

type ThemeBlock = { type?: unknown; disabled?: unknown };

function blocksOf(section: unknown): ThemeBlock[] {
  if (!section || typeof section !== "object") return [];
  const blocks = (section as { blocks?: unknown }).blocks;
  if (!blocks || typeof blocks !== "object") return [];
  return Object.values(blocks as Record<string, ThemeBlock>);
}

/**
 * Whether our app embed is turned on in the published theme. App embeds live in
 * settings_data.json under `current.blocks` (or under the active preset when
 * `current` is a preset name), typed `shopify://apps/<app>/blocks/<handle>/<uuid>`,
 * with `disabled: true` when switched off in the theme editor.
 */
export async function fetchAppEmbedStatus(
  admin: Parameters<typeof loadMainThemeSettingsJson>[0],
): Promise<AppEmbedStatus> {
  const { parsed } = await loadMainThemeSettingsJson(admin);
  if (!parsed) return "unknown";

  let current: unknown = parsed.current;
  if (typeof current === "string") {
    const presets = parsed.presets as Record<string, unknown> | undefined;
    current = presets?.[current];
  }

  const marker = `/blocks/${THEME_APP_EMBED_BLOCK_HANDLE}/`;
  const ours = blocksOf(current).filter(
    (b) => typeof b.type === "string" && b.type.includes(marker),
  );
  return ours.some((b) => b.disabled !== true) ? "active" : "inactive";
}
