/**
 * Ketentuan Diskon Durasi Sewa RentGo:
 * - 1–3 hari: 0% (Tanpa diskon)
 * - 4–7 hari: 5%
 * - 8–10 hari: 10%
 * - 11–14 hari: 15%
 * - > 14 hari: 20%
 */
export function calculateDiscountPct(days: number): number {
  if (days > 14) return 20;
  if (days >= 11) return 15;
  if (days >= 8) return 10;
  if (days >= 4) return 5;
  return 0;
}
