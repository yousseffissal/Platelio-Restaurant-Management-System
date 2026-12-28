import { useCallback, useEffect, useState } from "react";
import { errorMessage } from "../utils";

// Un changement de filtre charge une nouvelle liste. Une actualisation de la
// même liste conserve le contenu, même si le serveur répond lentement.
export default function useRequest(load, interval = 0) {
  const [version, setVersion] = useState(0);
  const [result, setResult] = useState(null);
  const refresh = useCallback(() => setVersion(v => v + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let timer;
    async function run() {
      try {
        const data = await load(controller.signal);
        if (!controller.signal.aborted) {
          setResult(prev => prev?.load === load && prev.version === version &&
            !prev.error && JSON.stringify(prev.data) === JSON.stringify(data)
            ? prev : { load, version, data, error: "" });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setResult(prev => ({
            load, version,
            data: prev?.load === load ? prev.data : null,
            error: errorMessage(error),
          }));
        }
      } finally {
        if (interval > 0 && !controller.signal.aborted) timer = setTimeout(tick, interval);
      }
    }
    function tick() {
      if (controller.signal.aborted) return;
      if (document.hidden) timer = setTimeout(tick, interval);
      else run();
    }
    run();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [load, version, interval]);

  const current = result?.load === load ? result : null;
  return {
    data: current?.data ?? null,
    loading: !current || (current.data == null && current.version !== version),
    refreshing: Boolean(current && current.version !== version),
    error: current?.error ?? "",
    refresh,
  };
}
