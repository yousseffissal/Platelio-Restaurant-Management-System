import { createContext, useContext } from "react";

export const ClientAuthContext = createContext(null);
export function useClientAuth() {
  const context = useContext(ClientAuthContext);
  if (!context) throw new Error("ClientAuthProvider manquant");
  return context;
}
