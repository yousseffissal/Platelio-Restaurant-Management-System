import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../components/shared";

/** Charge des données puis les actualise toutes les `interval` ms (en pause si l'onglet est masqué).
 *  Pas de clignotement : `loading` n'est vrai que lors du premier chargement. */
export default function usePolling(fetcher, interval = 5000) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [updatedAt, setUpdatedAt] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const alive = useRef(true);

  const load = useCallback(async () => {
    try {
      const data = await fetcherRef.current();
      if (!alive.current) return;
      setState({ data, error: "", loading: false });
      setUpdatedAt(new Date());
    } catch (err) {
      if (alive.current) setState((s) => ({ ...s, error: errorMessage(err), loading: false }));
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, interval);
    return () => { alive.current = false; clearInterval(timer); };
  }, [load, interval]);

  return { ...state, refresh: load, updatedAt };
}
