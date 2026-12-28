
import api from "../../../api/axios";

const data = (request) => request.then((response) => response.data);

export const getTables = () => data(api.get("/api/tables"));
export const createTable = (body) => data(api.post("/api/tables", body));
export const setTableStatus = (id, statut) =>
  data(api.patch(`/api/tables/${id}/statut`, { statut }));

export const getReservableTables = (personnes) => data(api.get("/api/tables/reservables", {params:{personnes}}));
export const getTableSlots = (id,date,personnes) => data(api.get(`/api/tables/${id}/creneaux`, {params:{date,personnes}}));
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
export const getTarif = () => data(api.get("/api/salle/tarif"));
export const setTarif = (prix) => data(api.put("/api/salle/tarif", {prix}));
export const setSupplement = (id,prix) => data(api.patch(`/api/tables/${id}/supplement`,{prix}));
export const getReservationByRef = (ref) => data(api.get("/api/reservations/reference",{params:{ref}}));
export async function reservationPdf(id,ref) {
  const res=await api.get(`/api/reservations/${id}/pdf`,{responseType:"blob"});
  downloadReservation(res.data,ref);
}
export function downloadReservation(blob,ref){
  const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`${ref}.pdf`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export const setTableType = (id, typeUtilisation) => data(api.patch(`/api/tables/${id}/type-utilisation`, { typeUtilisation }));
export const releaseTable = (id, visiteId) => data(api.patch(`/api/tables/${id}/depart`, { visiteId }));
