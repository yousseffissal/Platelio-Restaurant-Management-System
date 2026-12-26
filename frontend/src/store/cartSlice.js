import { createSlice, createSelector } from "@reduxjs/toolkit";
import {
  MAX_LINES,
  MAX_QUANTITY,
  subtotalCents,
  toCartItem,
} from "../client/cart.js";

export const initialCartState = {
  items: [],
  notification: { text: "", version: 0 },
};

function notify(state, text) {
  state.notification.text = text;
  state.notification.version += 1;
}

const cartSlice = createSlice({
  name: "cart",
  initialState: initialCartState,
  reducers: {
    addToCart(state, { payload }) {
      const { product, quantity = 1 } = payload ?? {};
      if (product?.disponible !== true) return;

      const item = toCartItem(product, quantity);
      if (!item) return;
      const index = state.items.findIndex((value) => value.cartKey === item.cartKey);
      const existing = index === -1 ? null : state.items[index];

      if (
        (!existing && state.items.length >= MAX_LINES) ||
        (existing?.quantity ?? 0) + quantity > MAX_QUANTITY
      ) {
        notify(state, "Limite du panier atteinte.");
        return;
      }

      if (existing) {
        state.items[index] = {
          ...item,
          quantity: existing.quantity + quantity,
        };
      } else {
        state.items.push(item);
      }
      notify(
        state,
        `${item.nom} ajouté au panier. Le panier sera vidé si vous actualisez la page.`,
      );
    },

    setCartQuantity(state, { payload }) {
      const { id, quantity } = payload ?? {};
      if (!Number.isInteger(quantity)) return;
      const item = state.items.find((value) => value.cartKey === id);
      if (item) item.quantity = Math.min(MAX_QUANTITY, Math.max(1, quantity));
    },

    removeFromCart(state, { payload: id }) {
      const index = state.items.findIndex((item) => item.cartKey === id);
      if (index !== -1) state.items.splice(index, 1);
    },

    refreshCartItem(state, { payload: product }) {
      if (product?.disponible !== true) return;
      const index = state.items.findIndex((item) => item.id === product.id);
      if (index === -1) return;
      const existing = state.items[index];
      const updated = toCartItem({...product, ingredientsExclus: existing.ingredientsExclus}, existing.quantity);
      if (!updated) return;

      // Aucun changement si le produit est identique : conserve la référence.
      if (Object.keys(updated).some((key) =>
        ["promotions", "ingredientsExclus", "sans"].includes(key)
          ? JSON.stringify(updated.promotions) !== JSON.stringify(existing.promotions)
          : updated[key] !== existing[key])) {
        state.items[index] = updated;
      }
    },

    // Ne retire que les quantités confirmées par le serveur (même si le panier a changé entre-temps).
    removePurchasedItems(state, { payload }) {
      for (const article of payload) {
        const index = state.items.findIndex((item) => item.cartKey === `${article.produitId}:${[...(article.ingredientsExclus ?? [])].sort((a,b)=>a-b).join(",")}`);
        if (index < 0) continue;
        const remaining = state.items[index].quantity - article.quantite;
        if (remaining <= 0) state.items.splice(index, 1);
        else state.items[index].quantity = remaining;
      }
      notify(state, "");
    },
    clearCart(state) {
      state.items = [];
      notify(state, "");
    },

    dismissCartNotification(state, { payload: version }) {
      // Un ancien timer ne peut pas fermer une notification plus récente.
      if (state.notification.version === version) state.notification.text = "";
    },
  },
});

export const {
  addToCart,
  setCartQuantity,
  removeFromCart,
  refreshCartItem,
  clearCart,
  removePurchasedItems,
  dismissCartNotification,
} = cartSlice.actions;

export const selectCartItems = (state) => state.cart.items;
export const selectCartNotification = (state) => state.cart.notification;
export const selectCartCount = createSelector([selectCartItems], (items) =>
  items.reduce((count, item) => count + item.quantity, 0),
);
export const selectCartSubtotal = createSelector(
  [selectCartItems],
  (items) => subtotalCents(items) / 100,
);

export default cartSlice.reducer;

