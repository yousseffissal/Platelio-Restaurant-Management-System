import api from "./client";

const data = (request) => request.then((response) => response.data);
const toList = (res) => {
  if (Array.isArray(res)) return res;
  if (res && Array.isArray(res.data)) return res.data;
  if (res && Array.isArray(res.items)) return res.items;
  if (res && Array.isArray(res.content)) return res.content;
  return [];
};
/* ---------- Adaptateurs ----------
   Seul endroit à modifier si le backend renvoie d'autres noms de champs :
   le reste de l'interface ne lit que la forme normalisée ci-dessous. */
export function normalizeLigne(raw) {
  return {
    id: raw.id,
    commandeId: raw.commandeId,
    commandeNumero: raw.commandeNumero ?? raw.numeroCommande ?? `#${raw.commandeId}`,
    produitId: raw.produitId ?? null,
    produit: raw.produitNom ?? raw.produit ?? raw.nomProduit ?? "Plat",
    quantite: raw.quantite ?? 1,
    instructions: raw.instructions ?? raw.instructionsParticulieres ?? "",
    options: (raw.options ?? []).map((o) => (typeof o === "string" ? o : o.libelle ?? o.nom)),
    poste: raw.posteNom ?? raw.poste ?? "Sans poste",
    categorie: raw.categorie ?? "Autre",
    statut: raw.statut ?? raw.statutPreparation ?? "EN_ATTENTE", // EN_ATTENTE | EN_PREPARATION | PRETE
    debutPreparation: raw.debutPreparation ?? null,
    finPreparation: raw.finPreparation ?? null,
    commandeAt: raw.dateCommande ?? raw.commandeAt ?? null,
    tempsEstimeMin: raw.tempsPreparationMin ?? raw.tempsEstime ?? 15,
    mode: raw.modeConsommation ?? raw.mode ?? null, // SUR_PLACE | A_EMPORTER | LIVRAISON
    table: raw.tableNumero ?? null,
  };
}

export function normalizeIncident(raw) {
  return {
    id: raw.id,
    type: raw.type,
    description: raw.description ?? "",
    resolu: Boolean(raw.resolu),
    date: raw.dateIncident ?? raw.date ?? null,
    commandeId: raw.commandeId ?? null,
    ligneId: raw.ligneId ?? null,
  };
}

/* ---------- Postes de cuisine (CuisineHandler) ---------- */
export const getPostes = () =>
  data(api.get("/api/cuisine/postes")).then((res) =>
    toList(res).map((p) => p.nom ?? p.name ?? p)
  );

export const createPoste = (body) => data(api.post("/api/cuisine/postes", body));
export const updatePoste = (id, body) => data(api.put(`/api/cuisine/postes/${id}`, body));
export const deletePoste = (id) => data(api.delete(`/api/cuisine/postes/${id}`));

/* ---------- Incidents cuisine (CuisineHandler) ---------- */
export const getIncidents = ({ resolu, page = 1, taille = 20 } = {}) => {
  const params = { page, taille };
  if (resolu !== undefined && resolu !== null) {
    params.resolu = resolu;
  }
  return data(api.get("/api/cuisine/incidents", { params })).then((res) =>
    toList(res).map(normalizeIncident)
  );
};

/** type : INGREDIENT_MANQUANT | ERREUR_PREPARATION | PANNE_MATERIEL | RETARD | AUTRE */
export const createIncident = (body) => data(api.post("/api/cuisine/incidents", body));

export const resolveIncident = (id, resolu = true) =>
  data(api.patch(`/api/cuisine/incidents/${id}/resolution`, { resolu }));

/* ---------- File de préparation (PreparationHandler) ---------- */
export const getFile = (poste) => {
  const params = poste ? { poste } : undefined;
  return data(api.get("/api/cuisine/file", { params })).then((res) =>
    toList(res).map(normalizeLigne)
  );
};

export const startLigne = (id) =>
  data(api.patch(`/api/cuisine/lignes/${id}/demarrer`)).then(normalizeLigne);

export const finishLigne = (id) =>
  data(api.patch(`/api/cuisine/lignes/${id}/terminer`)).then(normalizeLigne);

/* ---------- Produits (à vérifier dans votre Catalogue/ProduitHandler) ---------- */
export const setProductAvailability = (produitId, disponible) =>
  data(api.patch(`/api/produits/${produitId}/disponibilite`, { disponible }));