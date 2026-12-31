export function formatIdr(amount: number): string {
  const rounded = Math.round(amount);
  const formatted = Math.abs(rounded).toLocaleString("id-ID");
  return rounded < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}
