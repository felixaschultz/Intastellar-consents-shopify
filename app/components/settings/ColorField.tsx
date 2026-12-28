import { BlockStack, Box, InlineStack, Text, TextField } from "@shopify/polaris";

type Props = {
  id: string;
  label: string;
  value: string;
  fallback: string;
  helpText?: string;
  onChange: (value: string) => void;
};

/** Native color swatch plus a hex text field, kept in sync. */
export function ColorField({
  id,
  label,
  value,
  fallback,
  helpText,
  onChange,
}: Props) {
  return (
    <BlockStack gap="100">
      <Text as="span" variant="bodyMd">
        {label}
      </Text>
      <InlineStack gap="200" blockAlign="center" wrap={false}>
        <input
          id={id}
          type="color"
          value={/^#[0-9A-Fa-f]{6}$/.test(value) ? value : fallback}
          onChange={(e) => onChange(e.target.value)}
          aria-label={label}
          style={{
            width: 44,
            height: 36,
            padding: 2,
            border: "1px solid var(--p-color-border)",
            borderRadius: "var(--p-border-radius-200)",
            cursor: "pointer",
            backgroundColor: "transparent",
            flexShrink: 0,
          }}
        />
        <Box width="100%">
          <TextField
            labelHidden
            label={`${label} hex`}
            value={value}
            onChange={onChange}
            autoComplete="off"
            placeholder={fallback}
          />
        </Box>
      </InlineStack>
      {helpText ? (
        <Text as="p" variant="bodySm" tone="subdued">
          {helpText}
        </Text>
      ) : null}
    </BlockStack>
  );
}
