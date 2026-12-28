import { useState } from "react";
import { BlockStack, Button, InlineStack, Tag, TextField } from "@shopify/polaris";

type Props = {
  label: string;
  helpText?: string;
  placeholder?: string;
  values: string[];
  onChange: (values: string[]) => void;
};

/** Type a value and press Enter (or comma) to add it as a tag. */
export function TagInput({
  label,
  helpText,
  placeholder,
  values,
  onChange,
}: Props) {
  const [draft, setDraft] = useState("");

  const commit = (raw: string) => {
    const incoming = raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (incoming.length === 0) return;
    const next = [...values];
    for (const v of incoming) if (!next.includes(v)) next.push(v);
    onChange(next);
    setDraft("");
  };

  return (
    <BlockStack gap="200">
      <div
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit(draft);
          } else if (e.key === "Backspace" && draft === "" && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
      >
        <TextField
          label={label}
          value={draft}
          onChange={(v) => {
            // Typing or pasting a comma turns everything before it into tags.
            if (v.includes(",")) {
              const lastComma = v.lastIndexOf(",");
              commit(v.slice(0, lastComma));
              setDraft(v.slice(lastComma + 1).trimStart());
            } else {
              setDraft(v);
            }
          }}
          onBlur={() => commit(draft)}
          autoComplete="off"
          placeholder={placeholder}
          helpText={helpText}
          connectedRight={
            <Button onClick={() => commit(draft)} disabled={!draft.trim()}>
              Add
            </Button>
          }
        />
      </div>
      {values.length > 0 ? (
        <InlineStack gap="200" wrap>
          {values.map((v) => (
            <Tag
              key={v}
              onRemove={() => onChange(values.filter((x) => x !== v))}
            >
              {v}
            </Tag>
          ))}
        </InlineStack>
      ) : null}
    </BlockStack>
  );
}
