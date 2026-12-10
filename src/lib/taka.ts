// Shows a price the same way everywhere: 1250 -> "৳1,250", 12.5 -> "৳12.50"
export function taka(amount: number | string | null | undefined): string {
  const value = Number(amount) || 0;
  const digits = Number.isInteger(value) ? 0 : 2;
  return `৳${value.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits })}`;
}
