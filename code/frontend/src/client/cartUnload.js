import { selectCartCount } from "../store/cartSlice.js";

// Le navigateur affiche sa propre boîte de confirmation avant le déchargement.
// On ne vide jamais Redux ici : annuler le rechargement doit conserver le panier.
export function watchCartUnload(store, target) {
  let watching = false;
  function beforeUnload(event) {
    event.preventDefault();
    event.returnValue = true;
  }

  function sync() {
    const hasItems = selectCartCount(store.getState()) > 0;
    if (hasItems === watching) return;

    if (hasItems) target.addEventListener("beforeunload", beforeUnload);
    else target.removeEventListener("beforeunload", beforeUnload);
    watching = hasItems;
  }

  const unsubscribe = store.subscribe(sync);
  sync();

  return () => {
    unsubscribe();
    if (watching) target.removeEventListener("beforeunload", beforeUnload);
    watching = false;
  };
}
