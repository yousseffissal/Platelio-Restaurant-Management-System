import http from "../api/axios";
import E from "../tools/Endpoints";

export const caisseApi = {
  livreurs: async (signal) => (await http.get(E.CAISSE.LIVREURS, { signal })).data,
  remise: async (id, signal) => (await http.get(E.CAISSE.REMISE(id), { signal })).data,
  encaisserLivreur: async (id, commandeIds, montantRecu, modePaiement = "ESPECES", referenceTransaction = null) =>
    (await http.post(E.CAISSE.ENCAISSER_LIVREUR(id), {
      commandeIds,
      montantRecu,
      modePaiement,
      referenceTransaction: referenceTransaction || null,
    })).data,
  encaisserCommande: async (id, montantRecu, modePaiement = "ESPECES", referenceTransaction = null) =>
    (await http.post(E.CAISSE.ENCAISSER_COMMANDE(id), {
      montantRecu,
      modePaiement,
      referenceTransaction: referenceTransaction || null,
    })).data,
  jours: async (page, signal, taille = 10) => (await http.get(E.CAISSE.JOURS, { params: { page, taille }, signal })).data,
  jour: async (date, page, signal, taille = 12) => (await http.get(E.CAISSE.JOUR, { params: {
    date: date || undefined,
    page,
    taille
  }, signal })).data,
};

// Comparaison en centimes sans soustraction flottante ; le serveur revérifie en BigDecimal.
export function cents(value) {
  const str = String(value ?? "").trim().replace(",", ".");
  if (!/^\d+(?:\.\d{1,2})?$/.test(str)) return null;
  const [units, fraction = ""] = str.split(".");
  return BigInt(units) * 100n + BigInt(fraction.padEnd(2, "0"));
}
export function montantExact(received, total) {
  const n = cents(received);
  return n !== null && n === cents(total);
}
export function montantNormalise(value) {
  return value.trim().replace(",", ".");
}
