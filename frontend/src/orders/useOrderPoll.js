import { useCallback, useEffect, useState } from "react";
import { clientError } from "../client/api/clientApi";

// Une requête à la fois. Les réponses d'une page quittée ne sont jamais réutilisées.
export default function useOrderPoll(load, enabled = true) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setRevision((value) => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer;
    async function run() {
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) setResult({ load, data, error: "", revision });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult((prev) => ({ load, data: prev?.load === load ? prev.data : null, error: clientError(error), revision }));
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(run, 8000);
      }
    }
    run();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [load, enabled, revision]);
  const current = enabled && result?.load === load ? result : null;
  return {
    data: current?.data ?? null,
    error: current?.error ?? "",
    loading: enabled && !current,
    refreshing: enabled && current?.revision !== revision,
    refresh,
  };
}
