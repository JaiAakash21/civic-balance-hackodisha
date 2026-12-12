import { describe, expect, it } from "vitest";
import { computeNeedScoreBreakdown, formatRupees } from "@/lib/formatting";

describe("formatting helpers", () => {
  it("formats Indian rupee amounts", () => {
    expect(formatRupees(0)).toBe("₹0");
    expect(formatRupees(700_000)).toBe("₹7,00,000");
    expect(formatRupees(1_000_000)).toBe("₹10,00,000");
  });

  it("computes need score breakdown for complete ratings", () => {
    expect(
      computeNeedScoreBreakdown({
        severity: 1,
        households_affected: 4,
        prior_investment_gap: 1,
      })?.total
    ).toBe(38);

    expect(
      computeNeedScoreBreakdown({
        severity: 5,
        households_affected: 4,
        prior_investment_gap: 5,
      })?.total
    ).toBe(94);

    expect(
      computeNeedScoreBreakdown({
        severity: 2,
        households_affected: 3,
        prior_investment_gap: 3,
      })?.total
    ).toBe(50);
  });

  it("returns null when any rating is missing", () => {
    expect(
      computeNeedScoreBreakdown({
        severity: null,
        households_affected: 4,
        prior_investment_gap: 1,
      })
    ).toBeNull();
  });
});
