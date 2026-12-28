import staffHttp from "../api/axios";
import { clientHttp, CLIENT_TOKEN_KEY } from "../client/api/clientApi";
import E from "../tools/Endpoints";

const clientConfig = (signal) => ({
  signal,
  headers: { Authorization: `Bearer ${sessionStorage.getItem(CLIENT_TOKEN_KEY)}` },
});

export const clientOrders = {
  list: async (params, signal) => (await clientHttp.get(E.CLIENT_ORDERS.GET_ALL, { ...clientConfig(signal), params })).data,
  detail: async (id, signal) => (await clientHttp.get(E.CLIENT_ORDERS.GET_ONE(id), clientConfig(signal))).data,
  create: async (body) => (await clientHttp.post(E.CLIENT_ORDERS.CREATE, body, clientConfig())).data,
};

export const staffOrders = {
  list: async (params, signal) => (await staffHttp.get(E.COMMANDES.GET_ALL, { params, signal })).data,
  deliveries: async (params, signal) => (await staffHttp.get(E.LIVRAISONS.MES_LIVRAISONS, { params, signal })).data,
  getOne: async (id, signal) => (await staffHttp.get(E.COMMANDES.GET_ONE(id), { signal })).data,
  detail: async (id, signal) => (await staffHttp.get(E.COMMANDES.SUIVI(id), { signal })).data,
  create: async (body) => (await staffHttp.post(E.COMMANDES.CREATE, body)).data,
  cancel: async (id, motif) => (await staffHttp.post(E.COMMANDES.ANNULER(id), { motif })).data,
  status: async (id, statut, descriptionChangement) => (await staffHttp.patch(E.COMMANDES.STATUT(id), { statut, descriptionChangement })).data,
  deliveryStatus: async (id, statut, motifEchec) => (await staffHttp.patch(E.LIVRAISONS.STATUT(id), { statut, motifEchec })).data,
  assign: async (id, employeId) => (await staffHttp.patch(E.LIVRAISONS.ASSIGNER(id), { employeId })).data,
  drivers: async (signal) => (await staffHttp.get(E.EMPLOYES.GET_ALL, { signal, params: {
    role: "LIVREUR",
    page: 1,
    taille: 100
  } })).data.elements.filter((e) => e.actif),
};
