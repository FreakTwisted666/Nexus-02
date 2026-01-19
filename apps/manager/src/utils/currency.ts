/**
 * Format a number as Philippine Peso (₱) currency string
 * @param amount - The amount to format
 * @param options - Intl.NumberFormat options for customization
 * @returns Formatted currency string (e.g., "₱1,234.56")
 */
export function formatCurrency(
  amount: number,
  options?: Intl.NumberFormatOptions
): string {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
    ...options,
  }).format(amount);
}
