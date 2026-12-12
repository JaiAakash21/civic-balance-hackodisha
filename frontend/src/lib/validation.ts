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
  const trimmed = rawValue.trim();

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

  if (!/^\d+$/.test(trimmed)) {
    return {
      valid: false,
      error: "Budget must contain only digits representing whole rupees.",
    };
  }

  const parsed = Number(trimmed);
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
