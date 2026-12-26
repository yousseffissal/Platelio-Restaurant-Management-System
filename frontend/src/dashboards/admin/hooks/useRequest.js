import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../utils";

// Annule les anciennes requêtes et ignore leurs réponses si les filtres changent.
export default function useRequest(load) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(() => load(controller.signal))
      .then((data) => {
        if (!controller.signal.aborted)
          setResult({ load, version, data, error: "" });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setResult({ load, version, data: null, error: errorMessage(error) });
      });
    return () => controller.abort();
  }, [load, version]);

  const current =
    result?.load === load && result.version === version ? result : null;
  return {
    data: current?.data ?? null,
    loading: !current,
    error: current?.error ?? "",
    refresh,
  };
}
