import { Badge, BlockStack, Button, Card, InlineStack, Text } from "@shopify/polaris";

export type AppEmbedStatus = "active" | "inactive" | "unknown";

type Props = {
  status: AppEmbedStatus;
  checking: boolean;
  themeEditorEmbedUrl: string;
  consentLogUrl: string;
  onRecheck: () => void;
};

/**
 * Full card while the embed still needs to be turned on; once it's active it
 * shrinks to a single row with a green badge.
 */
export function AppEmbedStatusCard({
  status,
  checking,
  themeEditorEmbedUrl,
  consentLogUrl,
  onRecheck,
}: Props) {
  if (status === "active") {
    return (
      <InlineStack align="space-between" blockAlign="center" gap="300">
        <InlineStack gap="200" blockAlign="center">
          <Badge tone="success">App embed active</Badge>
          <Button variant="plain" url={themeEditorEmbedUrl} target="_blank">
            Manage in theme editor
          </Button>
        </InlineStack>
        <Button variant="plain" url={consentLogUrl} target="_top">
          Consent log
        </Button>
      </InlineStack>
    );
  }

  const unknown = status === "unknown";

  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack gap="200" blockAlign="center">
          <Text as="h2" variant="headingMd">
            App embed
          </Text>
          <Badge tone={unknown ? undefined : "attention"}>
            {unknown ? "Status unknown" : "Not active"}
          </Badge>
        </InlineStack>
        <Text as="p" variant="bodyMd">
          {unknown
            ? "We couldn't check your theme. Make sure the Intastellar Consents app embed is turned on, or the banner won't show on your store."
            : "The banner won't show on your store until the app embed is turned on. Activate it in the theme editor, then click Save there."}
        </Text>
        <InlineStack gap="200">
          <Button variant="primary" url={themeEditorEmbedUrl} target="_blank">
            Activate
          </Button>
          <Button loading={checking} onClick={onRecheck}>
            Check again
          </Button>
        </InlineStack>
      </BlockStack>
    </Card>
  );
}
