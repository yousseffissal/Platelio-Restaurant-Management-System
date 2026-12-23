import { createSlice } from "@reduxjs/toolkit";

// Favoris et notes personnelles en mémoire. Aucun appel serveur ni stockage local.
const clientPreferences = createSlice({
  name: "clientPreferences",
  initialState: { favorites: [], ratings: {} },
  reducers: {
    toggleFavorite(state, { payload: product }) {
      if (!Number.isSafeInteger(product?.id) || product.id <= 0) return;
      const index = state.favorites.findIndex((item) => item.id === product.id);
      if (index >= 0) state.favorites.splice(index, 1);
      else state.favorites.push(product);
    },
    rateProduct(state, { payload: { id, rating } }) {
      if (
        Number.isSafeInteger(id) &&
        Number.isInteger(rating) &&
        rating >= 1 &&
        rating <= 5
      ) {
        state.ratings[id] = rating;
      }
    },
    clearClientPreferences(state) {
      state.favorites = [];
      state.ratings = {};
    },
  },
});
export const { toggleFavorite, rateProduct, clearClientPreferences } =
  clientPreferences.actions;
export const selectFavorites = (state) => state.clientPreferences.favorites;
export const selectFavoriteCount = (state) =>
  state.clientPreferences.favorites.length;
export const selectIsFavorite = (state, id) =>
  state.clientPreferences.favorites.some((item) => item.id === id);
export const selectRating = (state, id) =>
  state.clientPreferences.ratings[id] || 0;
export default clientPreferences.reducer;
