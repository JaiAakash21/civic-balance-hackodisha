export type BudgetValidationResult =
  | {
      valid: true;
      budgetRupees: number;
    }
  | {
      valid: false;
      error: string;
    };

/**
 * Validates that a budget input is a non-negative whole integer in rupees.
 * Rejects empty values, negative numbers, decimals/floats, and non-numeric strings.
 */
export function validateBudgetInput(rawValue: string): BudgetValidationResult {
  const trimmed = rawValue.trim().replace(/^\u20b9\s*/, "");

  if (!trimmed) {
    return {
      valid: false,
      error: "Enter a budget in whole rupees (for example, 1000000).",
    };
  }

  if (trimmed.startsWith("-")) {
    return {
      valid: false,
      error: "Budget cannot be negative. Enter 0 or a positive whole-rupee amount.",
    };
  }

  if (trimmed.includes(".")) {
    return {
      valid: false,
      error: "Budget must be a whole integer in rupees (decimals are not allowed).",
    };
  }

  const wholeRupees = /^\d+$|^[1-9]\d?(?:,\d{2})*,\d{3}$|^[1-9]\d{0,2}(?:,\d{3})+$/;
  if (!wholeRupees.test(trimmed)) {
    return {
      valid: false,
      error: "Enter whole rupees such as 1000000 or 10,00,000.",
    };
  }

  const parsed = Number(trimmed.replaceAll(",", ""));
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    return {
      valid: false,
      error: "Budget must be a valid non-negative integer within safe range.",
    };
  }

  return {
    valid: true,
    budgetRupees: parsed,
  };
}
