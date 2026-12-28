import api from "../../../api/axios";
import ENDPOINTS from "../../../tools/Endpoints";

function pageResult(data) {
  if (
    !data ||
    !Array.isArray(data.elements) ||
    !Number.isInteger(data.page) ||
    data.page < 1 ||
    !Number.isInteger(data.taille) ||
    data.taille < 1 ||
    !Number.isInteger(data.total) ||
    data.total < 0
  ) {
    throw new Error(
      "Format de pagination inattendu. Vérifiez le contrat de l’API.",
    );
  }
  return data;
}

export async function getEmployees(params = {}, signal) {
  const { data } = await api.get(ENDPOINTS.EMPLOYES.GET_ALL, {
    params,
    signal,
  });
  return pageResult(data);
}

export async function getAllEmployees(signal) {
  const taille = 100;
  const first = await getEmployees({ page: 1, taille }, signal);
  const employees = [...first.elements];
  const pages = Math.ceil(first.total / first.taille);
  for (let page = 2; page <= pages; page++) {
    const result = await getEmployees({ page, taille: first.taille }, signal);
    employees.push(...result.elements);
  }
  return employees;
}

export const updateEmployee=(id,payload)=>api.put(ENDPOINTS.EMPLOYES.UPDATE(id),payload).then(r=>r.data);
export async function createEmployee(payload) {
  const { data } = await api.post(ENDPOINTS.EMPLOYES.CREATE, payload);
  return data;
}

export async function setEmployeeActive(id, actif) {
  const { data } = await api.patch(ENDPOINTS.EMPLOYES.ACTIVATION(id), {
    actif,
  });
  return data;
}

export async function getPlanning(params, signal) {
  const { data } = await api.get(ENDPOINTS.PLANNING.GET_ALL, {
    params,
    signal,
  });
  if (!Array.isArray(data)) throw new Error("Format du planning inattendu.");
  return data;
}

export async function createPlanning(payload) {
  const { data } = await api.post(ENDPOINTS.PLANNING.CREATE, payload);
  return data;
}

export async function updatePlanning(id, payload) {
  const { data } = await api.put(ENDPOINTS.PLANNING.UPDATE(id), payload);
  return data;
}

export async function deletePlanning(id) {
  await api.delete(ENDPOINTS.PLANNING.DELETE(id));
}

export async function getJournal(params, signal) {
  const { data } = await api.get(ENDPOINTS.JOURNAL.GET_ALL, { params, signal });
  return pageResult(data);
}

export async function getMyPlanning(params, signal) {
  const { data } = await api.get(ENDPOINTS.PLANNING.MY_PLANNING, { params: { debut: params.debut, fin: params.fin }, signal });
  if (!Array.isArray(data)) throw new Error("Planning indisponible.");
  return data;
}
