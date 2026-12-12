import { describe, expect, it } from "vitest";
import { validateBudgetInput } from "@/lib/validation";

describe("validateBudgetInput", () => {
  it("accepts zero and positive whole integers", () => {
    expect(validateBudgetInput("0")).toEqual({ valid: true, budgetRupees: 0 });
    expect(validateBudgetInput("700000")).toEqual({
      valid: true,
      budgetRupees: 700_000,
    });
    expect(validateBudgetInput(" 1000000 ")).toEqual({
      valid: true,
      budgetRupees: 1_000_000,
    });
  });

  it("rejects negative budgets", () => {
    const result = validateBudgetInput("-500");
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.error).toMatch(/negative/i);
    }
  });

  it("rejects non-integer budgets", () => {
    for (const bad of ["1000.5", "10.0", "1e6", "abc", "", "   "]) {
      const result = validateBudgetInput(bad);
      expect(result.valid).toBe(false);
    }
  });
});
