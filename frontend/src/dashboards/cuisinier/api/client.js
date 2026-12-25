// CLIENT HTTP PAR DÉFAUT (secours). À ADAPTER : remplacez tout ce fichier par
//   export { default } from "<le même client que dans admin/api/catalogueApi.js>";
// afin de réutiliser votre intercepteur JWT existant.
import axios from "axios";

const api = axios.create({ baseURL: import.meta.env.VITE_API_URL });
api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem("jwt") ?? localStorage.getItem("token");
  if (token) cfg.headers.Authorization = `Bearer ${token}`;
  return cfg;
});
export default api;
