import http from "../api/axios";
import E from "../tools/Endpoints";

export const STATUT_FACTURES = [
  "EMISE",
  "PARTIELLEMENT_PAYEE",
  "PAYEE",
  "ANNULEE",
  "REMBOURSEE",
];

export const STATUT_FACTURE_LABELS = {
  EMISE: "Émise · à payer",
  PARTIELLEMENT_PAYEE: "Partiellement payée",
  PAYEE: "Payée",
  ANNULEE: "Annulée",
  REMBOURSEE: "Remboursée",
};

export const STATUT_FACTURE_BADGES = {
  EMISE: "bg-amber-50 text-amber-800 border-amber-200",
  PARTIELLEMENT_PAYEE: "bg-sky-50 text-sky-800 border-sky-200",
  PAYEE: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ANNULEE: "bg-stone-100 text-stone-600 border-stone-200",
  REMBOURSEE: "bg-red-50 text-red-700 border-red-200",
};

export const MODE_PAIEMENTS = [
  "ESPECES",
  "CARTE_BANCAIRE",
  "MOBILE",
  "VIREMENT",
  "TICKET_RESTAURANT",
];

export const MODE_PAIEMENT_LABELS = {
  ESPECES: "Espèces",
  CARTE_BANCAIRE: "Carte bancaire",
  MOBILE: "Paiement mobile",
  VIREMENT: "Virement",
  TICKET_RESTAURANT: "Ticket restaurant",
};

export const STATUT_PAIEMENT_LABELS = {
  EN_ATTENTE: "En attente",
  VALIDE: "Validé",
  ECHOUE: "Échoué",
  REMBOURSE: "Remboursé",
  PARTIELLEMENT_REMBOURSE: "Partiellement remboursé",
};

export const STATUT_PAIEMENT_BADGES = {
  EN_ATTENTE: "bg-amber-50 text-amber-800",
  VALIDE: "bg-emerald-50 text-emerald-700",
  ECHOUE: "bg-red-50 text-red-700",
  REMBOURSE: "bg-stone-100 text-stone-600",
  PARTIELLEMENT_REMBOURSE: "bg-orange-50 text-orange-800",
};

export const factureApi = {
  byReference: async (ref) => (await http.get("/api/factures/reference",{params:{ref:ref.replace(/^FAC:/,"")}})).data,
  downloadAddition: async (id,numero) => {
    const res=await http.get(`/api/factures/commande/${id}/addition`,{responseType:"blob"});
    const url=URL.createObjectURL(res.data);
    const a=document.createElement("a");
    a.href=url;
    a.download=`addition-${numero}.pdf`;
    a.click();
    setTimeout(()=>URL.revokeObjectURL(url),1000);
  },
  list: async (params, signal) =>
    (await http.get(E.FACTURES.GET_ALL, { params, signal })).data,

  getOne: async (id, signal) =>
    (await http.get(E.FACTURES.GET_ONE(id), { signal })).data,

  byCommande: async (commandeId, signal) =>
    (await http.get(E.FACTURES.BY_COMMANDE(commandeId), { signal })).data,

  remboursements:async (id,signal)=>(await http.get(E.FACTURES.REMBOURSEMENTS(id),{signal})).data,
  retirerPromotion: async id => (await http.delete(E.FACTURES.PROMOTION(id))).data,
  appliquerPromotion: async (id, code) =>
    (await http.post(E.FACTURES.PROMOTION(id), { code })).data,

  encaisser: async (id, payload) =>
    (await http.post(E.FACTURES.PAIEMENTS(id), payload)).data,

  rembourser: async (paiementId, payload) =>
    (await http.post(E.PAIEMENTS.REMBOURSEMENT(paiementId), payload)).data,

  downloadPdf: async (id, numeroFacture) => {
    const res = await http.get(E.FACTURES.PDF(id), {
      responseType: "blob",
      headers: { Accept: "application/pdf" },
    });
    const url = URL.createObjectURL(res.data);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${(numeroFacture || `facture-${id}`).replace(/[^a-zA-Z0-9_-]/g, "_")}.pdf`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
