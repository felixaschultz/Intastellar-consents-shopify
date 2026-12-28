import { useState } from "react";
import {
  BlockStack,
  Box,
  Button,
  Divider,
  FormLayout,
  InlineStack,
  Modal,
  Text,
  TextField,
} from "@shopify/polaris";

export type RequiredCookie = {
  cookie: string;
  domain: string;
  provider: string;
  type: string;
  purpose: string;
};

const EMPTY: RequiredCookie = {
  cookie: "",
  domain: "",
  provider: "",
  type: "",
  purpose: "",
};

type Props = {
  cookies: RequiredCookie[];
  onChange: (cookies: RequiredCookie[]) => void;
  /** Shopify's own cart/session cookies, offered as a one-click add. */
  standardCookies: RequiredCookie[];
};

/** Compact list of cookies; adding and editing happen in a modal. */
export function RequiredCookiesList({
  cookies,
  onChange,
  standardCookies,
}: Props) {
  // null = closed, -1 = adding a new cookie, n = editing row n
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState<RequiredCookie>(EMPTY);

  const open = (index: number) => {
    setDraft(index >= 0 ? { ...cookies[index] } : { ...EMPTY });
    setEditing(index);
  };
  const close = () => setEditing(null);

  const existing = new Set(cookies.map((c) => c.cookie.trim()));
  const missingStandard = standardCookies.filter((c) => !existing.has(c.cookie));

  const save = () => {
    const row = {
      cookie: draft.cookie.trim(),
      domain: draft.domain.trim(),
      provider: draft.provider.trim(),
      type: draft.type.trim(),
      purpose: draft.purpose.trim(),
    };
    onChange(
      editing === -1
        ? [...cookies, row]
        : cookies.map((c, i) => (i === editing ? row : c)),
    );
    close();
  };

  const field = (key: keyof RequiredCookie) => ({
    value: draft[key],
    onChange: (v: string) => setDraft((d) => ({ ...d, [key]: v })),
    autoComplete: "off",
  });

  return (
    <BlockStack gap="300">
      {cookies.length === 0 ? (
        <Text as="p" variant="bodySm" tone="subdued">
          No cookies added yet.
        </Text>
      ) : (
        <Box
          borderWidth="025"
          borderColor="border"
          borderRadius="200"
          overflowX="hidden"
        >
          {cookies.map((c, i) => {
            const meta = [c.domain, c.provider, c.type].filter(Boolean).join(" · ");
            return (
              <div key={`${c.cookie}-${i}`}>
                {i > 0 ? <Divider /> : null}
                <Box padding="300">
                  <InlineStack
                    align="space-between"
                    blockAlign="start"
                    gap="300"
                    wrap={false}
                  >
                    <BlockStack gap="050">
                      <Text as="span" variant="bodyMd" fontWeight="semibold" breakWord>
                        {c.cookie || "Unnamed cookie"}
                      </Text>
                      {meta ? (
                        <Text as="span" variant="bodySm" tone="subdued" breakWord>
                          {meta}
                        </Text>
                      ) : null}
                      {c.purpose ? (
                        <Text as="span" variant="bodySm" breakWord>
                          {c.purpose}
                        </Text>
                      ) : null}
                    </BlockStack>
                    <InlineStack gap="200" wrap={false}>
                      <Button variant="plain" onClick={() => open(i)}>
                        Edit
                      </Button>
                      <Button
                        variant="plain"
                        tone="critical"
                        onClick={() =>
                          onChange(cookies.filter((_, j) => j !== i))
                        }
                      >
                        Remove
                      </Button>
                    </InlineStack>
                  </InlineStack>
                </Box>
              </div>
            );
          })}
        </Box>
      )}
      <InlineStack gap="200" wrap>
        <Button onClick={() => open(-1)}>Add cookie</Button>
        {missingStandard.length > 0 ? (
          <Button
            variant={cookies.length === 0 ? "primary" : undefined}
            onClick={() => onChange([...cookies, ...missingStandard])}
          >
            {cookies.length === 0
              ? "Add Shopify's cart and session cookies"
              : `Add missing Shopify cookies (${missingStandard.length})`}
          </Button>
        ) : null}
      </InlineStack>

      <Modal
        open={editing !== null}
        onClose={close}
        title={editing === -1 ? "Add cookie" : "Edit cookie"}
        primaryAction={{
          content: editing === -1 ? "Add" : "Done",
          onAction: save,
          disabled: !draft.cookie.trim(),
        }}
        secondaryActions={[{ content: "Cancel", onAction: close }]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Cookie name"
              placeholder="e.g. cart"
              {...field("cookie")}
            />
            <FormLayout.Group>
              <TextField
                label="Domain"
                placeholder="e.g. .example.com"
                {...field("domain")}
              />
              <TextField
                label="Provider"
                placeholder="e.g. Shopify"
                {...field("provider")}
              />
            </FormLayout.Group>
            <TextField
              label="Type"
              placeholder="e.g. functional"
              {...field("type")}
            />
            <TextField
              label="Purpose"
              multiline={3}
              placeholder="What the cookie is used for"
              {...field("purpose")}
            />
          </FormLayout>
        </Modal.Section>
      </Modal>
    </BlockStack>
  );
}
