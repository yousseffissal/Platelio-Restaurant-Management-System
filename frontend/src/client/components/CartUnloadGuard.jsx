import { useEffect } from "react";
import { useStore } from "react-redux";
import { watchCartUnload } from "../cartUnload";

export default function CartUnloadGuard() {
  const store = useStore();

  useEffect(() => watchCartUnload(store, window), [store]);

  return null;
}
