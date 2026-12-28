import { Badge, BlockStack, Box, Divider, InlineStack, Link, Text } from "@shopify/polaris";
import type { AppEmbedStatus } from "./AppEmbedStatusCard";

/**
 * Built into uc.js on every plan with no setup (see intastellar.eu/integrations),
 * so each one is live exactly when the app embed is loading the banner.
 */
const INTEGRATIONS = [
  {
    name: "Google Consent Mode v2",
    detail: "Advanced mode, for GA4, Google Ads and Tag Manager",
  },
  {
    name: "Meta Pixel",
    detail: "Pixel blocked until the visitor consents",
  },
  {
    name: "Microsoft UET",
    detail: "Conversion events fire only after advertising consent",
  },
  {
    name: "Microsoft Clarity",
    detail: "Session recordings blocked until consent",
  },
  {
    name: "Shopify Customer Privacy API",
    detail: "Shares each visitor's choice with Shopify, your pixels and checkout",
  },
];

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

export function IntegrationStatusList({ embedStatus }: { embedStatus: AppEmbedStatus }) {
  const badge =
    embedStatus === "active" ? (
      <Badge tone="success">Connected</Badge>
    ) : embedStatus === "inactive" ? (
      <Badge tone="attention">Needs app embed</Badge>
    ) : (
      <Badge>Unknown</Badge>
    );

  return (
    <BlockStack gap="200">
      <Text as="h3" variant="headingSm">
        Integrations
      </Text>
      <Box borderWidth="025" borderColor="border" borderRadius="200">
        {INTEGRATIONS.map((integration, i) => (
          <div key={integration.name}>
            {i > 0 ? <Divider /> : null}
            <Box padding="300">
              <InlineStack align="space-between" blockAlign="center" gap="300" wrap={false}>
                <BlockStack gap="050">
                  <Text as="span" variant="bodyMd" fontWeight="semibold">
                    {integration.name}
                  </Text>
                  <Text as="span" variant="bodySm" tone="subdued">
                    {integration.detail}
                  </Text>
                </BlockStack>
                {badge}
              </InlineStack>
            </Box>
          </div>
        ))}
      </Box>
      <Text as="p" variant="bodySm" tone="subdued">
        Built into the banner. Nothing to set up. Also works with{" "}
        {ALSO_WORKS_WITH.slice(0, -1).join(", ")} and{" "}
        {ALSO_WORKS_WITH[ALSO_WORKS_WITH.length - 1]}.{" "}
        <Link url={INTEGRATIONS_URL} target="_blank">
          See all integrations
        </Link>
      </Text>
    </BlockStack>
  );
}
