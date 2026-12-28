import { useState } from "react";
import {
  BlockStack,
  Box,
  Button,
  InlineStack,
  Modal,
  Text,
  TextField,
  Thumbnail,
} from "@shopify/polaris";

type Props = {
  value: string;
  shopName: string;
  /** Store logo found in checkout branding / theme settings, if any. */
  detectedLogo: string | null;
  detecting: boolean;
  onChange: (url: string) => void;
  /** Applies the store logo, or re-runs detection when none was found yet. */
  onUseStoreLogo: () => void;
};

export function LogoPicker({
  value,
  shopName,
  detectedLogo,
  detecting,
  onChange,
  onUseStoreLogo,
}: Props) {
  const [replacing, setReplacing] = useState(false);
  const [draft, setDraft] = useState("");
  const logo = value.trim();
  const usingStoreLogo = Boolean(detectedLogo) && logo === detectedLogo;

  const isValidUrl = /^https:\/\/\S+$/i.test(draft.trim());

  return (
    <BlockStack gap="100">
      <Text as="span" variant="bodyMd">
        Logo
      </Text>
      <InlineStack gap="300" blockAlign="center" wrap={false}>
        {logo ? (
          <Thumbnail source={logo} alt={`${shopName} logo`} size="large" />
        ) : (
          <Box
            minWidth="80px"
            minHeight="80px"
            background="bg-surface-secondary"
            borderRadius="200"
            borderWidth="025"
            borderColor="border"
          />
        )}
        <BlockStack gap="100">
          <Text as="span" variant="bodySm" tone="subdued">
            {usingStoreLogo
              ? "Using your store logo"
              : logo
                ? "Custom logo"
                : "No logo selected"}
          </Text>
          <InlineStack gap="200" wrap>
            <Button
              size="slim"
              onClick={() => {
                setDraft(logo);
                setReplacing(true);
              }}
            >
              {logo ? "Replace" : "Add logo"}
            </Button>
            <Button
              size="slim"
              loading={detecting}
              disabled={usingStoreLogo}
              onClick={onUseStoreLogo}
            >
              Use store logo
            </Button>
            {logo ? (
              <Button
                size="slim"
                variant="plain"
                tone="critical"
                onClick={() => onChange("")}
              >
                Remove
              </Button>
            ) : null}
          </InlineStack>
        </BlockStack>
      </InlineStack>

      <Modal
        open={replacing}
        onClose={() => setReplacing(false)}
        title="Replace logo"
        primaryAction={{
          content: "Use this logo",
          disabled: !isValidUrl,
          onAction: () => {
            onChange(draft.trim());
            setReplacing(false);
          },
        }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setReplacing(false) },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="300">
            <TextField
              label="Image URL"
              value={draft}
              onChange={setDraft}
              autoComplete="off"
              placeholder="https://"
              helpText="Upload the image under Content → Files in your Shopify admin, then copy its link here."
              error={
                draft.trim() && !isValidUrl
                  ? "Enter a full link starting with https://"
                  : undefined
              }
            />
            {isValidUrl ? (
              <Box padding="300" background="bg-surface-secondary" borderRadius="200">
                <img
                  src={draft.trim()}
                  alt="New logo"
                  style={{ maxWidth: 160, maxHeight: 80, display: "block" }}
                />
              </Box>
            ) : null}
          </BlockStack>
        </Modal.Section>
      </Modal>
    </BlockStack>
  );
}
