import api from "../../api/axios";
import E from "../../tools/Endpoints";

const get = (url, signal, params) => api.get(url, { signal, params }).then(r => r.data);
export const getStockLots = signal => get(E.STOCK.SUIVI_LOTS, signal);
export const getControle = signal => get(E.STOCK.CONTROLE, signal);
export const getControles = (params, signal) => get(E.STOCK.CONTROLES, signal, params);
export const confirmerControle = body => api.post(E.STOCK.CONTROLE, body).then(r=>r.data);
export const retirerLot = (id, quantiteAttendue) => api.post(E.STOCK.RETRAIT(id), { quantiteAttendue });
export const declarerPerte = body => api.post(E.STOCK.PERTES, body).then(r=>r.data);
export const getPertes = (params, signal) => get(E.STOCK.PERTES, signal, params);
export const getPrelevements = (id, signal) => get(E.CUISINE.PRELEVEMENTS(id), signal);
export const getCharges = (params, signal) => get(E.FINANCE.CHARGES, signal, params);
export const creerCharge = body => api.post(E.FINANCE.CHARGES,body).then(r=>r.data);
export const annulerCharge = (id,motif) => api.patch(E.FINANCE.ANNULER(id),{motif}).then(r=>r.data);
export const getBilan = (params,signal) => get(E.FINANCE.BILAN,signal,params);

export const valoriserLot = (id,body) => api.patch(E.STOCK.VALORISATION(id),body);
