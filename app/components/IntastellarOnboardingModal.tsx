import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useFetcher, useRevalidator } from "@remix-run/react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  InlineStack,
  Link,
  Modal,
  ProgressBar,
  Text,
} from "@shopify/polaris";

const ONBOARDING_SKIP_SESSION_KEY = "inta_onboarding_skip_session";

type OnboardingActionResponse =
  | { ok: true; intent: "completeOnboarding" }
  | { ok: false; message: string };

type Props = {
  themeEditorEmbedUrl: string;
  docsUrl: string;
  storefrontUrl: string;
  onboardingCompleted: boolean;
  /** Banner settings have been saved to the shop at least once. */
  settingsSaved: boolean;
  embedStatus: "active" | "inactive" | "unknown";
  checkingEmbed: boolean;
  onRecheckEmbed: () => void;
};

export function IntastellarOnboardingModal({
  themeEditorEmbedUrl,
  docsUrl,
  storefrontUrl,
  onboardingCompleted,
  settingsSaved,
  embedStatus,
  checkingEmbed,
  onRecheckEmbed,
}: Props) {
  const fetcher = useFetcher<OnboardingActionResponse>();
  const revalidator = useRevalidator();

  const [skippedThisSession, setSkippedThisSession] = useState(false);
  const [storageReady, setStorageReady] = useState(false);
  const [reopen, setReopen] = useState(false);
  // Can't be detected, so it's ticked once the merchant opens their store.
  const [storeViewed, setStoreViewed] = useState(false);
  /** True while this fetcher is mid-request; used so stale success data doesn’t close “Show setup guide”. */
  const onboardingFetchActiveRef = useRef(false);

  const completing =
    fetcher.state === "submitting" || fetcher.state === "loading";

  useEffect(() => {
    if (typeof sessionStorage !== "undefined") {
      setSkippedThisSession(
        sessionStorage.getItem(ONBOARDING_SKIP_SESSION_KEY) === "1",
      );
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (fetcher.state === "submitting" || fetcher.state === "loading") {
      onboardingFetchActiveRef.current = true;
      return;
    }
    if (
      fetcher.state === "idle" &&
      onboardingFetchActiveRef.current
    ) {
      onboardingFetchActiveRef.current = false;
      const d = fetcher.data;
      if (
        d &&
        "ok" in d &&
        d.ok === true &&
        "intent" in d &&
        d.intent === "completeOnboarding"
      ) {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.removeItem(ONBOARDING_SKIP_SESSION_KEY);
        }
        setReopen(false);
        revalidator.revalidate();
      }
    }
  }, [fetcher.state, fetcher.data, revalidator]);

  const showModal =
    storageReady &&
    ((!onboardingCompleted && !skippedThisSession) || reopen);

  const closeModal = useCallback(() => setReopen(false), []);

  const skipForNow = useCallback(() => {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem(ONBOARDING_SKIP_SESSION_KEY, "1");
    }
    setSkippedThisSession(true);
    if (reopen) setReopen(false);
  }, [reopen]);

  const openGuideAgain = useCallback(() => setReopen(true), []);

  const completeOnboarding = useCallback(() => {
    const fd = new FormData();
    fd.set("intent", "completeOnboarding");
    fetcher.submit(fd, { method: "post" });
  }, [fetcher]);

  const handleModalClose = reopen ? closeModal : skipForNow;

  const onboardingError =
    fetcher.data &&
    "ok" in fetcher.data &&
    fetcher.data.ok === false &&
    "message" in fetcher.data
      ? fetcher.data.message
      : null;

  const embedActive = embedStatus === "active";
  const steps: ChecklistStep[] = [
    {
      title: "Customize and save your banner",
      done: settingsSaved,
      body: "Set your privacy policy link, colors and logo on this page, then click Save in the bar at the top. The defaults work for many stores.",
      action: settingsSaved ? null : (
        <Button onClick={handleModalClose}>Customize banner</Button>
      ),
    },
    {
      title: "Activate the app embed",
      done: embedActive,
      body:
        embedStatus === "unknown"
          ? "We couldn't check your theme. Turn on Intastellar Consents under App embeds in the theme editor, then save the theme."
          : "Turn on Intastellar Consents under App embeds in the theme editor, then save the theme. The banner won't show until you do.",
      action: embedActive ? null : (
        <InlineStack gap="200">
          <Button variant="primary" url={themeEditorEmbedUrl} target="_blank">
            Activate
          </Button>
          <Button loading={checkingEmbed} onClick={onRecheckEmbed}>
            Check again
          </Button>
        </InlineStack>
      ),
    },
    {
      title: "Check the banner on your store",
      done: storeViewed,
      body: "Open your store in a private window to see the banner the way a new visitor does.",
      action: storeViewed ? null : (
        <Button
          url={storefrontUrl}
          target="_blank"
          onClick={() => setStoreViewed(true)}
        >
          View store
        </Button>
      ),
    },
  ];
  const doneCount = steps.filter((s) => s.done).length;
  // If the theme couldn't be read, don't trap the merchant in the guide.
  const required = settingsSaved && embedStatus !== "inactive";
  // Only the first unfinished step is expanded, so the next action is obvious.
  const nextIndex = steps.findIndex((s) => !s.done);

  return (
    <>
      {onboardingCompleted ? (
        <Box paddingInlineStart="0" paddingBlockEnd="100">
          <Button variant="plain" onClick={openGuideAgain}>
            Show setup guide
          </Button>
        </Box>
      ) : null}

      <Modal
        open={showModal}
        onClose={handleModalClose}
        title="Set up Intastellar Consents"
        primaryAction={{
          content: completing ? "Saving…" : "Finish setup",
          onAction: completeOnboarding,
          loading: completing,
          disabled: !required,
        }}
        secondaryActions={[
          {
            content: reopen ? "Close" : "Skip for now",
            onAction: handleModalClose,
            disabled: completing,
          },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="400">
            <BlockStack gap="200">
              <Text as="p" variant="bodySm" tone="subdued">
                {doneCount} of {steps.length} done
              </Text>
              <ProgressBar
                progress={(doneCount / steps.length) * 100}
                size="small"
                tone={doneCount === steps.length ? "success" : "highlight"}
              />
            </BlockStack>

            {onboardingError ? (
              <Banner tone="critical">{onboardingError}</Banner>
            ) : null}

            <BlockStack gap="300">
              {steps.map((step, i) => (
                <InlineStack key={step.title} gap="300" blockAlign="start" wrap={false}>
                  <StepMarker done={step.done} />
                  <BlockStack gap="200">
                    <Text
                      as="h3"
                      variant="headingSm"
                      tone={step.done ? "subdued" : undefined}
                    >
                      {step.title}
                    </Text>
                    {i === nextIndex ? (
                      <>
                        <Text as="p" variant="bodyMd">
                          {step.body}
                        </Text>
                        {step.action}
                      </>
                    ) : null}
                  </BlockStack>
                </InlineStack>
              ))}
            </BlockStack>

            <Text as="p" variant="bodySm" tone="subdued">
              Need more detail? Read the{" "}
              <Link url={docsUrl} target="_blank">
                documentation
              </Link>
              .
            </Text>
          </BlockStack>
        </Modal.Section>
      </Modal>
    </>
  );
}

type ChecklistStep = {
  title: string;
  done: boolean;
  body: string;
  action: ReactNode;
};

function StepMarker({ done }: { done: boolean }) {
  return (
    <span
      aria-label={done ? "Done" : "Not done"}
      role="img"
      style={{
        flexShrink: 0,
        width: 20,
        height: 20,
        borderRadius: "50%",
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        fontSize: 12,
        lineHeight: 1,
        color: "var(--p-color-text-inverse)",
        background: done ? "var(--p-color-bg-fill-success)" : "transparent",
        border: done
          ? "none"
          : "1.5px dashed var(--p-color-border-secondary)",
      }}
    >
      {done ? "✓" : null}
    </span>
  );
}
