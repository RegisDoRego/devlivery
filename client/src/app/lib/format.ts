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
      return "Clôturée et payée";
    case "cancelled":
      return "Annulée";
  }
}
