export const LINE_STATUS = {
  EN_ATTENTE: { label: "À préparer", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  EN_PREPARATION: { label: "En préparation", tone: "border-sky-200 bg-sky-50 text-sky-700" },
  PRETE: { label: "Prête", tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};
export const INCIDENT_TYPES = {
  INGREDIENT_MANQUANT: { label: "Rupture d'ingrédient", tone: "border-red-200 bg-red-50 text-red-700" },
  RETARD: { label: "Retard", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  ERREUR_PREPARATION: { label: "Erreur de préparation", tone: "border-orange-200 bg-orange-50 text-orange-700" },
  PANNE_MATERIEL: { label: "Panne de matériel", tone: "border-stone-200 bg-stone-100 text-stone-600" },
  AUTRE: { label: "Autre", tone: "border-stone-200 bg-stone-100 text-stone-600" },
};
export const RESOLUTION = {
  OUVERT: { label: "Ouvert", tone: "border-red-200 bg-red-50 text-red-700" },
  RESOLU: { label: "Résolu", tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
};
export const MODE_LABEL = { SUR_PLACE: "Sur place", A_EMPORTER: "À emporter", LIVRAISON: "Livraison" };

const pad = (n) => String(n).padStart(2, "0");
/** 125000 ms -> "02:05" */
export function formatDuration(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}
/** En retard : plat non prêt dont la commande dépasse le temps de préparation estimé. */
export function isLate(ligne, now) {
  if (ligne.statut === "PRETE" || !ligne.commandeAt) return false;
  return now - new Date(ligne.commandeAt).getTime() > ligne.tempsEstimeMin * 60000;
}
export const formatDateTime = (iso) =>
  iso ? new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }) : "—";
