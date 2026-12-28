// Gère les états de chargement, d’erreur et de renouvellement des ressources.
import { useCallback, useEffect, useState } from "react";
import { clientError } from "../api/clientApi";

export default function useClientResource(load) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    Promise.resolve()
      .then(() => load(signal))
      .then((data) => {
        if (!signal.aborted)
          setResult({ load, revision, data, error: "", status: null });
      })
      .catch((error) => {
        if (!signal.aborted)
          setResult({
            load,
            revision,
            data: null,
            error: clientError(error),
            status: error.response?.status ?? null,
          });
      });
    return () => controller.abort();
  }, [load, revision]);
  const retry = useCallback(() => setRevision((value) => value + 1), []);
  const current =
    result?.load === load && result.revision === revision ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? "",
    status: current?.status ?? null,
    loading: !current,
    retry,
  };
}
