import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "../components/shared";

// Actualisation en arrière-plan. Un rafraîchissement demandé après une mutation
// invalide toute réponse plus ancienne, même si le transport ne peut l'annuler.
export default function usePolling(fetcher, interval = 5000) {
  const [state, setState] = useState({ data: null, error: "", loading: true });
  const [updatedAt, setUpdatedAt] = useState(null);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const generation = useRef(0);
  const active = useRef(false);
  const pending = useRef(false);

  const load = useCallback(async () => {
    if (!active.current) return;
    const id = ++generation.current;
    pending.current = true;
    try {
      const data = await fetcherRef.current();
      if (!active.current || id !== generation.current) return;
      setState(prev => !prev.loading && !prev.error && JSON.stringify(prev.data) === JSON.stringify(data)
        ? prev : { data, error: "", loading: false });
      setUpdatedAt(new Date());
    } catch (err) {
      if (active.current && id === generation.current)
        setState(prev => ({ ...prev, error: errorMessage(err), loading: false }));
    } finally {
      if (id === generation.current) pending.current = false;
    }
  }, []);

  useEffect(() => {
    active.current = true;
    load();
    const timer = setInterval(() => {
      if (!document.hidden && !pending.current) load();
    }, interval);
    return () => {
      active.current = false;
      ++generation.current;
      pending.current = false;
      clearInterval(timer);
    };
  }, [load, interval]);

  return { ...state, refresh: load, updatedAt };
}
