/**
 * Plan comparison shown on Plans & billing. Features are copied from
 * https://intastellar.eu/pricing (read December 28, 2026). Prices are in USD
 * because that's what Shopify's plan page charges (managed pricing in the
 * Partner Dashboard), not the website's EUR prices: keep them in step with
 * the Partner Dashboard, not the website.
 * Names must match the plan names in the Partner Dashboard (compared
 * case-insensitively) so the merchant's current plan can be marked.
 */
export type PlanTier = {
  name: string;
  monthlyUsd: number;
  tagline: string;
  /** Heading for `adds`, e.g. "Everything in Starter, plus". */
  basedOn: string | null;
  adds: string[];
  highlight?: boolean;
};

export const PLAN_TIERS: PlanTier[] = [
  {
    name: "Free",
    monthlyUsd: 0,
    tagline: "The full consent banner, forever free.",
    basedOn: null,
    adds: [
      "On-brand consent banner in 30+ languages",
      "GDPR, CCPA, LGPD, POPIA, PDPA",
      "Google Consent Mode v2 Advanced",
      "Microsoft Clarity & UET consent mode",
      "EU data hosting",
    ],
  },
  {
    name: "Personal",
    monthlyUsd: 5,
    tagline: "Prove consent compliance with a tamper-proof audit trail.",
    basedOn: "Everything in Free, plus",
    adds: ["Consent audit log", "Proof of consent, CSV export"],
  },
  {
    name: "Starter",
    monthlyUsd: 15,
    tagline: "Consent analytics and Intastellar Analytics for your websites.",
    basedOn: "Everything in Free, plus",
    adds: [
      "Consent analytics dashboard",
      "Reporting & CSV export",
      "Automatic cookie scanner",
      "Intastellar Analytics",
      "Revenue & funnel tracking",
      "Heatmaps & session recordings",
    ],
  },
  {
    name: "Growth",
    monthlyUsd: 30,
    tagline: "Advanced reporting, ad reconciliation and blind-spot detection.",
    basedOn: "Everything in Starter, plus",
    adds: [
      "Ad platform reconciliation",
      "Analytics blind spot detection",
      "Cost per visible consent, by channel",
      "Advanced reporting",
      "Team insights",
    ],
    highlight: true,
  },
  {
    name: "Agency Pro",
    monthlyUsd: 79,
    tagline: "Manage consent and reporting for all your clients.",
    basedOn: "Everything in Growth, plus",
    adds: [
      "Multi-client management",
      "Client-level reporting",
      "Priority support",
    ],
  },
];

export function isCurrentTier(tier: PlanTier, activePlan: string | null): boolean {
  const current = (activePlan ?? "free").trim().toLowerCase();
  return current === tier.name.toLowerCase();
}
