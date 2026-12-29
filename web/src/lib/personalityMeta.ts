import { START_INR } from "../data/products.ts";
import { titles } from "../helpers/report.ts";

export type PersonalityId =
  | "people"
  | "luxury-addict"
  | "mogul"
  | "tycoon"
  | "builder"
  | "collector"
  | "minimalist"
  | "balanced";

export interface PersonalityMeta {
  id: PersonalityId;
  name: string;
  accent: string;
  wash: string;
  badgeBg: string;
  badgeInk: string;
  superlative: string;
  receiptClosing: string;
}

export const PERSONALITY_META: readonly PersonalityMeta[] = [
  {
    id: "people",
    name: titles[0], // "The People’s Billionaire" (U+2019 curly apostrophe)
    accent: "#56A9E0",
    wash: "#E1F2FC",
    badgeBg: "#13476B",
    badgeInk: "#FFFFFF",
    superlative: "Most likely to shout chai for the entire pin code",
    receiptClosing:
      "Thank you for keeping every tapri, kitchen, and neighbourhood shop smiling.",
  },
  {
    id: "luxury-addict",
    name: titles[1], // "The Luxury Addict"
    accent: "#9966DD",
    wash: "#EEE5FF",
    badgeBg: "#492478",
    badgeInk: "#FFFFFF",
    superlative: "VIP valet at every marina and private hangar",
    receiptClosing:
      "White-glove delivery scheduled. Please reinforce the driveway.",
  },
  {
    id: "mogul",
    name: titles[2], // "The Property Mogul"
    accent: "#ED8065",
    wash: "#FFE5DC",
    badgeBg: "#7D2C19",
    badgeInk: "#FFFFFF",
    superlative: "Has a separate briefcase purely for house keys",
    receiptClosing:
      "All title deeds stamped and ribboned. Mind the HOA meetings.",
  },
  {
    id: "tycoon",
    name: titles[3], // "The Business Tycoon"
    accent: "#E9AE32",
    wash: "#FFF1CB",
    badgeBg: "#6B4905",
    badgeInk: "#FFFFFF",
    superlative: "Vertical integration as a lifestyle choice",
    receiptClosing:
      "Board meeting at 9 AM sharp. Every invoice came back in the black.",
  },
  {
    id: "builder",
    name: titles[4], // "The Nation Builder"
    accent: "#42B883",
    wash: "#DDF5E9",
    badgeBg: "#135438",
    badgeInk: "#FFFFFF",
    superlative: "Turned a shopping cart into a five-year masterplan",
    receiptClosing:
      "Ribbon-cutting scissors complimentary with every public utility.",
  },
  {
    id: "collector",
    name: titles[5], // "The Collector"
    accent: "#56A9E0",
    wash: "#EFE9DC",
    badgeBg: "#1A3A3A",
    badgeInk: "#FFFFFF",
    superlative: "Walked down every aisle and said yes",
    receiptClosing:
      "Curated with zero hesitation. A bigger display cabinet is on backorder.",
  },
  {
    id: "minimalist",
    name: titles[6], // "The Minimalist"
    accent: "#1A3A3A",
    wash: "#EAE6DC",
    badgeBg: "#0A0A0A",
    badgeInk: "#FFFFFF",
    superlative: "Brief shopping list, astronomical wire transfer",
    receiptClosing:
      "Less clutter, more commas. A masterclass in decisive spending.",
  },
  {
    id: "balanced",
    name: titles[7], // "The Balanced Billionaire"
    accent: "#42B883",
    wash: "#F2EFE4",
    badgeBg: "#1A3A3A",
    badgeInk: "#FFFFFF",
    superlative: "Every department signed off in complete harmony",
    receiptClosing:
      "A textbook allocation across life, luxury, land, enterprise, and civic pride.",
  },
] as const;

const META_BY_NAME = new Map<string, PersonalityMeta>(
  PERSONALITY_META.map((m) => [m.name, m]),
);

export function getPersonalityMeta(
  personality: string | null,
): PersonalityMeta | null {
  if (!personality) return null;
  return META_BY_NAME.get(personality) ?? null;
}

export interface RatingMeta {
  label: string;
  bracket: string;
  isExactZero: boolean;
}

export function getRatingMeta(ratingLabel: string, left: number): RatingMeta {
  if (left === 0) {
    return {
      label: ratingLabel,
      bracket: "₹0 remaining — exact-zero finish",
      isExactZero: true,
    };
  }
  switch (ratingLabel) {
    case "Financial Magician":
      return {
        label: ratingLabel,
        bracket: "Under ₹1 lakh remaining",
        isExactZero: false,
      };
    case "Wealth Destroyer":
      return {
        label: ratingLabel,
        bracket: "Under ₹1 crore remaining",
        isExactZero: false,
      };
    case "Professional Spender":
      return {
        label: ratingLabel,
        bracket: "Under ₹10 crore remaining",
        isExactZero: false,
      };
    case "Luxury Expert":
      return {
        label: ratingLabel,
        bracket: "Under ₹100 crore remaining",
        isExactZero: false,
      };
    case "Big Spender":
      return {
        label: ratingLabel,
        bracket: "Under ₹1,000 crore remaining",
        isExactZero: false,
      };
    default:
      return {
        label: ratingLabel,
        bracket: "₹1,000 crore or more remaining",
        isExactZero: false,
      };
  }
}

/**
 * Formats a category's share against the FULL ₹10,000 crore starting budget.
 * Never overstates micro-spends as 0% or rounds sub-100% shares up to 100%.
 */
export function formatBudgetShare(rupees: number): string {
  if (rupees <= 0) return "0%";
  if (rupees >= START_INR) return "100%";
  const pct = (rupees / START_INR) * 100;
  if (pct < 0.01) return "<0.01%";
  if (pct > 99.99) return "99.99%";
  return `${pct.toFixed(pct >= 10 ? 1 : 2)}%`;
}

export function getReceiptClosing(
  personality: string | null,
  left: number,
  spent: number,
): string {
  if (spent === 0) {
    return "Not a single rupee spent. Your vault remains sealed and spotless.";
  }
  if (left === 0) {
    return "Exact zero achieved — every last rupee of ₹10,000 crore accounted for.";
  }
  return (
    getPersonalityMeta(personality)?.receiptClosing ??
    "Thank you for shopping at Spend ₹10,000 Crore."
  );
}
