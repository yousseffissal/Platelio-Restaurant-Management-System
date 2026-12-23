
import api from "../../../api/axios";

const data = (request) => request.then((response) => response.data);

export const getTables = () => data(api.get("/api/tables"));
export const createTable = (body) => data(api.post("/api/tables", body));
export const setTableStatus = (id, statut) =>
  data(api.patch(`/api/tables/${id}/statut`, { statut }));

export const getAvailableTables = (debut, fin, personnes) =>
  data(api.get("/api/tables/disponibles", {
    params: { debut, fin, personnes }
  }));

export const getReservations = (params) =>
  data(api.get("/api/reservations", { params }));

export const createReservation = (body) =>
  data(api.post("/api/reservations", body));

/** action : confirmer | annuler | honorer | non-honoree */
export const reservationAction = (id, action) =>
  data(api.patch(`/api/reservations/${id}/${action}`));

/** tableId null : attribution automatique de la plus petite table adaptée. */
export const assignTable = (id, tableId) =>
  data(api.patch(`/api/reservations/${id}/table`, {
    tableId: tableId ?? null
  }));

export const searchClients = (q) =>
  data(api.get("/api/clients", { params: { q } }));

export const getClient = (id) =>
  data(api.get(`/api/clients/${id}`));
