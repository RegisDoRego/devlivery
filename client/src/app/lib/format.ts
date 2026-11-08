// "45.00" (Prisma Decimal sent as JSON) or 45 → "45"; 45.5 → "45,5"
export function formatPrice(price: string | number) {
  return Number(price).toLocaleString("fr-FR");
}
