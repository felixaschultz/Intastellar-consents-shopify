import { Badge, BlockStack, Box, Button, Divider, InlineStack, Link, Text } from "@shopify/polaris";
import type { AppEmbedStatus } from "./AppEmbedStatusCard";

type Detectable = "google" | "meta" | "uet" | "clarity";

type Scan = {
  checked: boolean;
  found: Record<Detectable, boolean>;
};

type Props = {
  embedStatus: AppEmbedStatus;
  /** Result of scanning the published theme; null until it arrives. */
  scan: Scan | null;
  scanning: boolean;
  onRescan: () => void;
  /** The saved (not just typed) Analytics ID, which the banner loads itself. */
  savedGtagId: string;
};

type Row = {
  name: string;
  detail: string;
  /** Why we know it's in use, or null if we can't tell. */
  evidence: string | null;
};

const ALSO_WORKS_WITH = [
  "Pinterest",
  "HubSpot",
  "Klaviyo",
  "VWO",
  "Optimizely",
  "Matomo",
  "Segment",
  "Amazon Ads",
  "OpenAI Ads",
];

const INTEGRATIONS_URL = "https://intastellar.eu/integrations";

/**
 * Every integration is built into the banner (intastellar.eu/integrations),
 * so each one is "Supported". It's only "Connected" when we can verify the tool
 * is on this store: from the app's own settings, or its tag in the theme.
 */
export function IntegrationStatusList({
  embedStatus,
  scan,
  scanning,
  onRescan,
  savedGtagId,
}: Props) {
  const inTheme = (key: Detectable) =>
    scan?.found[key] ? "Found in your theme" : null;

  const rows: Row[] = [
    {
      name: "Google Consent Mode v2",
      detail: "Advanced mode, for GA4, Google Ads and Tag Manager",
      evidence: savedGtagId.trim()
        ? `Using your Analytics ID ${savedGtagId.trim()}`
        : inTheme("google"),
    },
    {
      name: "Meta Pixel",
      detail: "Pixel blocked until the visitor consents",
      evidence: inTheme("meta"),
    },
    {
      name: "Microsoft UET",
      detail: "Conversion events fire only after advertising consent",
      evidence: inTheme("uet"),
    },
    {
      name: "Microsoft Clarity",
      detail: "Session recordings blocked until consent",
      evidence: inTheme("clarity"),
    },
    {
      name: "Shopify Customer Privacy API",
      detail: "Shares each visitor's choice with Shopify, your pixels and checkout",
      // The banner itself writes to this API, so it's in use whenever the
      // banner runs on the store.
      evidence: "Built into the banner",
    },
  ];

  const badgeFor = (row: Row) => {
    if (!row.evidence) return <Badge>Supported</Badge>;
    if (embedStatus === "active") return <Badge tone="success">Connected</Badge>;
    if (embedStatus === "inactive") {
      return <Badge tone="attention">Needs app embed</Badge>;
    }
    return <Badge>Supported</Badge>;
  };

  return (
    <BlockStack gap="200">
      <InlineStack align="space-between" blockAlign="center">
        <Text as="h3" variant="headingSm">
          Integrations
        </Text>
        <Button variant="plain" onClick={onRescan} loading={scanning}>
          Check theme again
        </Button>
      </InlineStack>
      <Box borderWidth="025" borderColor="border" borderRadius="200">
        {rows.map((row, i) => (
          <div key={row.name}>
            {i > 0 ? <Divider /> : null}
            <Box padding="300">
              <InlineStack align="space-between" blockAlign="center" gap="300" wrap={false}>
                <BlockStack gap="050">
                  <Text as="span" variant="bodyMd" fontWeight="semibold">
                    {row.name}
                  </Text>
                  <Text as="span" variant="bodySm" tone="subdued">
                    {row.evidence && row.name !== "Shopify Customer Privacy API"
                      ? `${row.evidence} · ${row.detail}`
                      : row.detail}
                  </Text>
                </BlockStack>
                {badgeFor(row)}
              </InlineStack>
            </Box>
          </div>
        ))}
      </Box>
      <Text as="p" variant="bodySm" tone="subdued">
        {scan && !scan.checked
          ? "We couldn't read your theme, so only the settings above were checked. "
          : null}
        Connected means we found the tool in your theme or app settings. Tools
        added through other Shopify apps or Customer events don&apos;t show up
        here, but the banner still covers them through Shopify&apos;s Customer
        Privacy API.
      </Text>
      <Text as="p" variant="bodySm" tone="subdued">
        Also supported: {ALSO_WORKS_WITH.slice(0, -1).join(", ")} and{" "}
        {ALSO_WORKS_WITH[ALSO_WORKS_WITH.length - 1]}.{" "}
        <Link url={INTEGRATIONS_URL} target="_blank">
          See all integrations
        </Link>
      </Text>
    </BlockStack>
  );
}
