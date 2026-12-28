import { useEffect, useState } from "react";

/** Horloge qui se met à jour toutes les `interval` ms (minuteurs, détection des retards). */
export default function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(timer);
  }, [interval]);
  return now;
}
