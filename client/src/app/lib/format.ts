import type { OrderStatus } from "@/types/types";

// "45.00" (Prisma Decimal sent as JSON) or 45 → "45"; 45.5 → "45,5"
export function formatPrice(price: string | number) {
  return Number(price).toLocaleString("fr-FR");
}

// Libellé d'un statut de commande, avec les mêmes mots que l'accueil
export function formatStatus(status: OrderStatus) {
  switch (status) {
    case "searching":
      return "À la recherche d'un développeur";
    case "in_progress":
      return "En cours";
    case "awaiting_validation":
      return "Terminée, à valider";
    case "closed":
      return "Clôturée";
    case "cancelled":
      return "Annulée";
  }
}
// Changement du format de date "2026-12-28T19:51:50.000Z" → "28/12/2026 20:51"
export function formatDateTime(date: string) {
  return new Date(date).toLocaleString("fr-FR", {
    dateStyle: "short",
    timeStyle: "short",
  });
}
