import { configureStore, createListenerMiddleware } from "@reduxjs/toolkit";
import cartReducer, {
  dismissCartNotification,
  selectCartNotification,
} from "./cartSlice.js";
import clientPreferencesReducer from "./clientPreferencesSlice.js";
import { removeLegacyCart } from "../client/cart.js";

// Le panier est volontairement volatile : Redux en mémoire uniquement.
export function createAppStore({ notificationDuration = 3000 } = {}) {
  const cartListeners = createListenerMiddleware();
  cartListeners.startListening({
    predicate: (_action, current, previous) =>
      selectCartNotification(current).version !==
      selectCartNotification(previous).version,
    effect: async (_action, api) => {
      api.cancelActiveListeners();
      const notification = selectCartNotification(api.getState());
      if (!notification.text) return;
      await api.delay(notificationDuration);
      api.dispatch(dismissCartNotification(notification.version));
    },
  });
  return configureStore({
    reducer: { cart: cartReducer, clientPreferences: clientPreferencesReducer },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().prepend(cartListeners.middleware),
  });
}

// Efface le panier persistant des anciennes versions, sans toucher aux JWT.
if (typeof window !== "undefined") {
  try {
    removeLegacyCart(window.sessionStorage);
  } catch {
    // L'accès au stockage peut être désactivé dans le navigateur.
  }
}

export const store = createAppStore();
