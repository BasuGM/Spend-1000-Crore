import { describe, expect, it } from "vitest";
import categoriesData from "../src/data/categories.json";
import { BLOCK_INR, START_INR } from "../src/data/products.ts";
import { products } from "../src/helpers/game.ts";

describe("Phase 4 — Homepage Scale Math & Category Integrity", () => {
  it("computes exact integer-rupee comparisons for Currency, Time, Income, and Purchasing Power", () => {
    // Currency: ₹10,000 crore / ₹500 = 20 crore notes (200,000,000)
    expect(START_INR / 500).toBe(200_000_000);
    expect(START_INR % 500).toBe(0);
    expect(START_INR / 200).toBe(500_000_000);
    expect(START_INR / 100).toBe(1_000_000_000);

    // Time: exact division across all 3 daily rates
    expect(START_INR / 100_000).toBe(1_000_000); // ₹1 lakh/day -> 10 lakh days (~2,738 yrs)
    expect(START_INR / 1_000_000).toBe(100_000); // ₹10 lakh/day -> 1 lakh days (~274 yrs)
    expect(Math.round(100_000 / 365.25)).toBe(274);
    expect(START_INR / 10_000_000).toBe(10_000); // ₹1 crore/day -> 10,000 days (~27.4 yrs)

    // Income: ₹10,000 crore / ₹1 crore per year = 10,000 years (250 × 40-year careers)
    expect(START_INR / 10_000_000).toBe(10_000);
    expect(10_000 / 40).toBe(250);

    // Purchasing power: theoretical floor(START_INR / price) & exact remainder
    const chai = products.find((p) => p.id === "cutting-chai")!;
    expect(Math.floor(START_INR / chai.price)).toBe(6_666_666_666);
    expect(START_INR - Math.floor(START_INR / chai.price) * chai.price).toBe(10);

    const airport = products.find((p) => p.id === "regional-airport")!;
    expect(Math.floor(START_INR / airport.price)).toBe(7);
    expect(START_INR - 7 * airport.price).toBe(1_650_000_000);
    expect(airport.price / BLOCK_INR).toBe(140.5);
  });

  it("matches all five category counts and slugs accurately", () => {
    expect(categoriesData.map((c) => c.id)).toEqual([
      "everyday",
      "luxury",
      "real-estate",
      "businesses",
      "infrastructure",
    ]);

    const counts = categoriesData.map(
      (c) => products.filter((p) => p.category === c.id).length,
    );
    expect(counts).toEqual([12, 14, 12, 10, 12]);
  });
});
