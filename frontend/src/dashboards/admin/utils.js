import { ROLE_LABELS } from "../../tools/roles";

export const employeeName = (employee) =>
  [employee?.prenom, employee?.nom].filter(Boolean).join(" ") ||
  employee?.matricule ||
  "Employé";

export const initials = (employee) =>
  [employee?.prenom, employee?.nom]
    .filter(Boolean)
    .map((v) => v[0])
    .join("")
    .toUpperCase() ||
  employee?.matricule?.slice(0, 2).toUpperCase() ||
  "PL";

export const roleLabel = (role) => ROLE_LABELS[role] || role || "—";

export function localDate(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDate(date, days) {
  const copy = new Date(date);
  copy.setDate(copy.getDate() + days);
  return copy;
}

export function currentWeek() {
  const today = new Date();
  const monday = shiftDate(today, -((today.getDay() + 6) % 7));
  return { debut: localDate(monday), fin: localDate(shiftDate(monday, 6)) };
}

export function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(withTime ? value : `${value.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

export const formatTime = (value) => (value ? String(value).slice(0, 5) : "—");

const ACTIONS = {
  EMPLOYE_CREE: "Employé créé",
  EMPLOYE_MODIFIE: "Employé modifié",
  EMPLOYE_ACTIVE: "Compte activé",
  EMPLOYE_DESACTIVE: "Compte désactivé",
  PLANNING_CREE: "Affectation créée",
  PLANNING_MODIFIE: "Affectation modifiée",
  PLANNING_SUPPRIME: "Affectation supprimée",
  PRODUIT_CREE: "Produit créé",
  PRODUIT_IMAGE_AJOUTEE: "Image ajoutée",
  PRODUIT_IMAGE_REMPLACEE: "Image remplacée",
  PRODUIT_IMAGE_SUPPRIMEE: "Image supprimée",
  PRODUIT_CATEGORIE_CREE: "Catégorie créée",
  PRODUIT_CATEGORIE_MODIFIE: "Catégorie modifiée",
  PRODUIT_CATEGORIE_ACTIVE: "Catégorie activée",
  PRODUIT_CATEGORIE_DESACTIVE: "Catégorie désactivée",
  PRODUIT_MODIFIE: "Produit modifié",
  PRODUIT_DISPONIBLE: "Produit disponible",
  PRODUIT_INDISPONIBLE: "Produit indisponible",
  CAISSE_ENCAISSEMENT: "Encaissement de caisse",
  PAIEMENT_ENCAISSE: "Paiement enregistré",
  PAIEMENT_REMBOURSE: "Paiement remboursé",
  STOCK_RETRAIT_PEREMPTION: "Retrait de lot périmé",
  STOCK_PERTE: "Perte déclarée",
  STOCK_CONTROLE_QUOTIDIEN: "Contrôle physique du stock",
  STOCK_AJUSTEMENT: "Ajustement de stock",
  STOCK_CHARGE_ENREGISTREE: "Charge enregistrée",
  STOCK_VALORISATION_LOT: "Valorisation du prix d’achat",
  STOCK_CHARGE_ANNULEE: "Charge annulée",
  SESSION_CREE: "Connexion",
  SESSION_DECONNECTEE: "Déconnexion",
  SESSION_REVOQUEE: "Session révoquée",
};

export function actionLabel(value) {
  return (
    ACTIONS[value] ||
    (value ? value.replaceAll("_", " ").toLowerCase() : "Action")
  );
}

export function errorMessage(error) {
  const status = error?.response?.status;
  if (status === 401)
    return "Session expirée ou invalide. Déconnectez-vous puis reconnectez-vous.";
  if (status === 403)
    return "Vous n’avez pas les droits nécessaires pour cette opération.";
  const data = error?.response?.data;
  if (typeof data?.message === "string") return data.message;
  if (typeof data?.erreur === "string") return data.erreur;
  if (typeof data?.error === "string") return data.error;
  if (status === 409) return "Conflit avec les données existantes.";
  if (status === 400) return "Vérifiez les informations saisies.";
  if (status === 404) return "La ressource demandée est introuvable.";
  if (status) return `Erreur du serveur (${status}). Réessayez.`;
  return error?.message === "Network Error"
    ? "Impossible de joindre le serveur. Vérifiez que le backend est démarré."
    : error?.message || "Une erreur est survenue.";
}
