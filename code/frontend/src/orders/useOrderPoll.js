import { useCallback, useEffect, useState } from "react";
import { clientError } from "../client/api/clientApi";

// Actualisation silencieuse, une requête par cycle ; aucun résultat obsolète.
export default function useOrderPoll(load, enabled = true) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setRevision(value => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer;
    async function run() {
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) {
          setResult(prev => prev?.load === load && prev.revision === revision &&
            !prev.error && JSON.stringify(prev.data) === JSON.stringify(data)
            ? prev : { load, data, error: "", revision });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult(prev => ({
            load,
            data: prev?.load === load ? prev.data : null,
            error: clientError(error),
            revision
          }));
        }
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(tick, 8000);
      }
    }
    function tick() {
      if (controller.signal.aborted) return;
      if (document.hidden) timer = setTimeout(tick, 8000);
      else run();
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
