import type { LoaderFunctionArgs } from "@remix-run/node";
import { useLoaderData } from "@remix-run/react";
import {
  Page,
  Card,
  Text,
  BlockStack,
  InlineStack,
  InlineGrid,
  Badge,
  Button,
  Banner,
  Box,
} from "@shopify/polaris";
import { TitleBar } from "@shopify/app-bridge-react";
import { authenticate } from "../shopify.server";
import { isTestBillingMode } from "../lib/billing-test-mode.server";
import { SHOPIFY_APP_IDENTITY } from "../lib/shopify-app-seo";
import { isPaidPlan } from "../lib/paid-plan";
import { isCurrentTier, PLAN_TIERS, type PlanTier } from "../lib/plans";

/**
 * The app uses Shopify App Pricing (managed pricing): plans are defined in the
 * Partner Dashboard and Shopify hosts the plan selection page, including
 * approval, decline, plan changes, cancellation and re-approval on reinstall.
 * Creating charges ourselves via the Billing API is rejected for managed-
 * pricing apps, so this page only reads the current subscription and links
 * out. Consents Platform access is kept in sync by the
 * app_subscriptions/update webhook.
 */
export async function loader({ request }: LoaderFunctionArgs) {
  const { billing, admin, session } = await authenticate.admin(request);
  const isTest = await isTestBillingMode(admin);
  const { appSubscriptions } = await billing.check({ isTest });
  // The free plan is an ACTIVE subscription too; only paid plans count.
  const active = appSubscriptions.find((s) => isPaidPlan(s.name));

  const response = await admin.graphql(`
    query CurrentAppHandle {
      currentAppInstallation {
        app {
          handle
        }
      }
    }
  `);
  const { data } = (await response.json()) as {
    data?: { currentAppInstallation?: { app?: { handle?: string } } };
  };
  const appHandle = data?.currentAppInstallation?.app?.handle;
  const storeHandle = session.shop.replace(".myshopify.com", "");

  return {
    activePlan: active?.name ?? null,
    isTest,
    platformUrl: SHOPIFY_APP_IDENTITY.platformUrl,
    pricingPlansUrl: appHandle
      ? `https://admin.shopify.com/store/${storeHandle}/charges/${appHandle}/pricing_plans`
      : null,
  };
}

export default function BillingPage() {
  const { activePlan, isTest, platformUrl, pricingPlansUrl } =
    useLoaderData<typeof loader>();

  return (
    <Page fullWidth>
      <TitleBar title="Plans & billing" />
      <BlockStack gap="500">
        {isTest ? (
          <Banner tone="info">
            This is a development store, so any plan you choose is a test
            charge and won't bill a real card.
          </Banner>
        ) : null}
        {pricingPlansUrl ? null : (
          <Banner tone="warning">
            We couldn't load Shopify's plan page right now. Reload this page to
            try again.
          </Banner>
        )}

        <BlockStack gap="100">
          <Text as="h2" variant="headingLg">
            {activePlan ? `You're on ${activePlan}` : "Get more from your banner"}
          </Text>
          <Text as="p" variant="bodyMd" tone="subdued">
            The banner and every integration are free on all plans. Paid plans
            add proof of consent, analytics and ad reconciliation in the
            Intastellar Consents dashboard, billed monthly through Shopify.
          </Text>
        </BlockStack>

        <InlineGrid columns={{ xs: 1, sm: 2, md: 3, lg: 5 }} gap="400">
          {PLAN_TIERS.map((tier) => (
            <PlanCard
              key={tier.name}
              tier={tier}
              current={isCurrentTier(tier, activePlan)}
              pricingPlansUrl={pricingPlansUrl}
            />
          ))}
        </InlineGrid>

        {activePlan ? (
          <Card>
            <InlineStack align="space-between" blockAlign="center" gap="300">
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  Intastellar Consents dashboard
                </Text>
                <Text as="p" variant="bodyMd" tone="subdued">
                  See your consent analytics and reports.
                </Text>
              </BlockStack>
              <Button url={platformUrl} target="_blank" variant="primary">
                Open dashboard
              </Button>
            </InlineStack>
          </Card>
        ) : null}

        <Text as="p" variant="bodySm" tone="subdued">
          You confirm the plan and price on Shopify's plan page. Cancel or
          change plans anytime.
        </Text>
      </BlockStack>
    </Page>
  );
}

function PlanCard({
  tier,
  current,
  pricingPlansUrl,
}: {
  tier: PlanTier;
  current: boolean;
  pricingPlansUrl: string | null;
}) {
  return (
    <Card background={tier.highlight ? "bg-surface-secondary" : undefined}>
      <BlockStack gap="400">
        <BlockStack gap="200">
          <InlineStack gap="200" blockAlign="center">
            <Text as="h3" variant="headingMd">
              {tier.name}
            </Text>
            {current ? (
              <Badge tone="success">Current</Badge>
            ) : tier.highlight ? (
              <Badge tone="info">Most popular</Badge>
            ) : null}
          </InlineStack>
          <InlineStack gap="100" blockAlign="end">
            <Text as="p" variant="heading2xl">
              {`$${tier.monthlyUsd}`}
            </Text>
            <Text as="span" variant="bodySm" tone="subdued">
              /month
            </Text>
          </InlineStack>
          <Text as="p" variant="bodySm" tone="subdued">
            {tier.tagline}
          </Text>
        </BlockStack>

        <BlockStack gap="200">
          {tier.basedOn ? (
            <Text as="p" variant="bodySm" fontWeight="semibold">
              {tier.basedOn}:
            </Text>
          ) : null}
          <ul style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {tier.adds.map((feature) => (
              <li key={feature} style={{ display: "flex", gap: 8, marginBottom: 6 }}>
                <span aria-hidden style={{ color: "var(--p-color-text-success)" }}>
                  ✓
                </span>
                <Text as="span" variant="bodySm">
                  {feature}
                </Text>
              </li>
            ))}
          </ul>
        </BlockStack>

        <Box paddingBlockStart="200">
          {current ? (
            <Button fullWidth disabled>
              Current plan
            </Button>
          ) : pricingPlansUrl ? (
            <Button
              fullWidth
              url={pricingPlansUrl}
              target="_top"
              variant={tier.highlight ? "primary" : undefined}
            >
              {`Choose ${tier.name}`}
            </Button>
          ) : null}
        </Box>
      </BlockStack>
    </Card>
  );
}
