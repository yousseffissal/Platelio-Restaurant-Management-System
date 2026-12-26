export const labels = {
  EN_ATTENTE: "En attente", CONFIRMEE: "Confirmée", EN_PREPARATION: "En préparation",
  PRETE: "Prête", SERVIE: "Remise au client", EN_LIVRAISON: "En livraison", LIVREE: "Livrée",
  TERMINEE: "Terminée", ANNULEE: "Annulée", ASSIGNEE: "Assignée", RECUPEREE: "Récupérée",
  EN_ROUTE: "En route", ECHOUEE: "Échec de livraison",
};
export const modes = { SUR_PLACE: "Sur place", A_EMPORTER: "À emporter", LIVRAISON: "Livraison" };
export const orderStatuses = ["EN_ATTENTE", "CONFIRMEE", "EN_PREPARATION", "PRETE", "SERVIE", "EN_LIVRAISON", "LIVREE", "TERMINEE", "ANNULEE"];
export const deliveryStatuses = ["ASSIGNEE", "RECUPEREE", "EN_ROUTE", "LIVREE", "ECHOUEE"];
export function dateOrder(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" }).format(date);
}
export function operations(order, role) {
  if (!order) return [];
  const { statut: s, modeConsommation: mode } = order;
  // Une commande remise ou livrée ne peut être clôturée que par la caisse.
  if (["SERVIE", "LIVREE"].includes(s)) {
    return role === "CAISSIER" ? ["TERMINEE"] : [];
  }
  if (role === "CAISSIER") {
    if (s === "EN_ATTENTE" && mode !== "SUR_PLACE") return ["CONFIRMEE", "ANNULEE"];
    if (["CONFIRMEE", "EN_PREPARATION", "PRETE"].includes(s) && mode !== "SUR_PLACE")
      return [...(s === "PRETE" && mode === "A_EMPORTER" ? ["SERVIE"] : []), "ANNULEE"];
  }
  if (role === "SERVEUR" && mode === "SUR_PLACE") {
    if (s === "EN_ATTENTE") return ["CONFIRMEE", "ANNULEE"];
    if (["CONFIRMEE", "EN_PREPARATION"].includes(s)) return ["ANNULEE"];
    if (s === "PRETE") return ["SERVIE", "ANNULEE"];
  }
  if (role === "CUISINIER") {
    if (s === "CONFIRMEE") return ["EN_PREPARATION"];
    if (s === "EN_PREPARATION") return ["PRETE"];
  }
  return [];
}
export function deliveryOperations(order) {
  const s = order?.livraison?.statut;
  const o = order?.statut;
  if (s === "ASSIGNEE" && o === "PRETE") return ["RECUPEREE", "ECHOUEE"];
  if (s === "RECUPEREE" && o === "EN_LIVRAISON") return ["EN_ROUTE", "ECHOUEE"];
  if (s === "EN_ROUTE" && o === "EN_LIVRAISON") return ["LIVREE", "ECHOUEE"];
  return [];
}
export const actions = {
  CONFIRMEE: "Confirmer", ANNULEE: "Annuler", EN_PREPARATION: "Commencer la préparation",
  PRETE: "Marquer prête", SERVIE: "Remettre au client", TERMINEE: "Clôturer la commande",
  RECUPEREE: "Récupérer la commande", EN_ROUTE: "Partir en livraison", LIVREE: "Confirmer la livraison", ECHOUEE: "Signaler un échec",
};
