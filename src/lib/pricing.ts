// Pricing information for model comparison
// Prices are per million tokens

export const MODEL_PRICING = {
  'schematron-3b': {
    // Schematron-3B pricing
    input: 0.02,  // $0.02 per million input tokens (estimated, adjust as needed)
    output: 0.06, // $0.06 per million output tokens (estimated, adjust as needed)
  },
  'schematron-8b': {
    // Schematron-8B pricing
    input: 0.04,  // $0.04 per million input tokens
    output: 0.10, // $0.10 per million output tokens
  },
  schematron: {
    // Default Schematron pricing (fallback to 8B)
    input: 0.04,
    output: 0.10,
  },
  gemini: {
    // Gemini 2.5 Flash pricing (includes prompt in cost)
    input: 0.30,  // $0.30 per million input tokens
    output: 2.50, // $2.50 per million output tokens
  },
} as const;

export type ModelPricingKey = keyof typeof MODEL_PRICING;

export function calculateCost(
  model: ModelPricingKey,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[model];
  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  return inputCost + outputCost;
}

export function formatCost(cost: number): string {
  // Always show as dollars with appropriate precision
  if (cost < 0.0001) {
    return `$${(cost * 1000).toFixed(6)}/1000`; // Show as fraction if tiny
  } else if (cost < 0.01) {
    return `$${cost.toFixed(5)}`; // 5 decimal places for small amounts
  }
  return `$${cost.toFixed(4)}`; // 4 decimal places for normal amounts
}
