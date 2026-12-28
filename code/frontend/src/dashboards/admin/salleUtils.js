
export const TABLE_STATUS = {
  LIBRE: { label: "Libre", tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  OCCUPEE: { label: "Occupée", tone: "border-red-200 bg-red-50 text-red-700" },
  RESERVEE: { label: "Réservée", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  HORS_SERVICE: { label: "Hors service", tone: "border-stone-200 bg-stone-100 text-stone-600" },
};

export const RESERVATION_STATUS = {
  EN_ATTENTE: { label: "En attente", tone: "border-amber-200 bg-amber-50 text-amber-700" },
  CONFIRMEE: { label: "Confirmée", tone: "border-sky-200 bg-sky-50 text-sky-700" },
  ARRIVEE: { label: "Arrivée validée", tone: "border-indigo-200 bg-indigo-50 text-indigo-700" },
  ANNULEE: { label: "Annulée", tone: "border-stone-200 bg-stone-100 text-stone-600" },
  TERMINEE: { label: "Terminée", tone: "border-stone-200 bg-stone-100 text-stone-600" },
  HONOREE: { label: "Client installé", tone: "border-emerald-200 bg-emerald-50 text-emerald-700" },
  NON_HONOREE: { label: "Non honorée", tone: "border-red-200 bg-red-50 text-red-700" },
};

export const isActive = (status) => ["EN_ATTENTE","CONFIRMEE","ARRIVEE","HONOREE"].includes(status);

const pad = (n) => String(n).padStart(2, "0");
/** Date locale au format attendu par l'API : 2026-12-20T19:00 */
export const toLocalISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
export const todayISO = () => toLocalISO(new Date()).slice(0, 10);
/** Durée d'une réservation côté serveur (Reservation.DUREE). */
export const addTwoHours = (iso) => toLocalISO(new Date(new Date(iso).getTime() + 2 * 3600 * 1000));

export const formatTime = (iso) => new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
export const formatDateTime = (iso) => new Date(iso).toLocaleString("fr-FR", {
  day: "2-digit",
  month: "short",
  hour: "2-digit",
  minute: "2-digit"
});

export const TABLE_TYPE = {
  AVEC_RESERVATION: { label: "Avec réservation", tone: "border-sky-200 bg-sky-50 text-sky-700" },
  SANS_RESERVATION: { label: "Sans réservation", tone: "border-stone-200 bg-stone-50 text-stone-700" },
};
export const isReservable = (table) => table?.typeUtilisation === "AVEC_RESERVATION";
export function canTakeOrder(table, present) {
  if (!table?.commandePossible) return false;
  if (isReservable(table)) return Boolean(present && present.statut === "HONOREE" && String(present.id) === String(table.visite?.reservationId));
  return table.typeUtilisation === "SANS_RESERVATION" && table.statut === "LIBRE";
}
