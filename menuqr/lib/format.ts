/** Common currencies for the restaurant settings dropdown. */
export const CURRENCIES = [
  "USD",
  "EUR",
  "GBP",
  "CAD",
  "AUD",
  "KES",
  "NGN",
  "ZAR",
  "INR",
  "AED",
  "JPY",
  "BRL",
] as const;

/**
 * Format a numeric price for display, e.g. 3.5 -> "$3.50" (USD) or "€3,50" (EUR).
 * Falls back to a plain number if the currency code is unknown.
 */
export function formatPrice(
  value: number | string | null | undefined,
  currency = "USD",
): string {
  if (value == null || value === "") return "";
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return "";
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(n);
  } catch {
    return n.toFixed(2);
  }
}
