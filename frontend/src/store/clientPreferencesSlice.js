import { createSlice } from "@reduxjs/toolkit";
import {
  clientPreferencesApi,
  clientError,
  CLIENT_TOKEN_KEY,
} from "../client/api/clientApi";

// Redux ne contient qu'une copie de travail. La source de vérité est la base de données.
const initialState = {
  favorites: [],
  ratings: {},
  summaries: {},
  pendingFavorites: {},
  pendingRatings: {},
  status: "idle",
  error: "",
  generation: 0,
};

const clientPreferences = createSlice({
  name: "clientPreferences",
  initialState,
  reducers: {
    clearClientPreferences(state) {
      // Invalide aussi les réponses HTTP arrivant après un changement de compte.
      return { ...initialState, generation: state.generation + 1 };
    },
    loadingPreferences(state) {
      state.status = "loading";
      state.error = "";
    },
    preferencesLoaded(state, { payload: { favorites, ratings } }) {
      state.favorites = favorites;
      state.ratings = ratings;
      state.status = "ready";
      state.error = "";
    },
    preferencesFailed(state, { payload }) {
      state.status = "error";
      state.error = payload;
    },
    favoritePending(state, { payload: id }) {
      state.pendingFavorites[id] = true;
    },
    favoriteSaved(state, { payload: { id, product } }) {
      state.favorites = state.favorites.filter((item) => item.id !== id);
      if (product) state.favorites.unshift(product);
    },
    favoriteSettled(state, { payload: id }) {
      delete state.pendingFavorites[id];
    },
    ratingPending(state, { payload: id }) {
      state.pendingRatings[id] = true;
    },
    ratingSaved(state, { payload: result }) {
      const { produitId: id, note, noteMoyenne, nombreEvaluations, ratingsReadAt } = result;
      if (note) state.ratings[id] = note;
      else delete state.ratings[id];
      state.summaries[id] = { noteMoyenne, nombreEvaluations, ratingsReadAt };
    },
    ratingSettled(state, { payload: id }) {
      delete state.pendingRatings[id];
    },
  },
});

const actions = clientPreferences.actions;
export const { clearClientPreferences } = actions;
const preferences = (state) => state.clientPreferences;
export const selectFavorites = (state) => preferences(state).favorites;
export const selectFavoriteCount = (state) => selectFavorites(state).length;
export const selectIsFavorite = (state, id) =>
  selectFavorites(state).some((item) => item.id === id);
export const selectRating = (state, id) => preferences(state).ratings[id] || 0;
export const selectPreferencesStatus = (state) => preferences(state).status;
export const selectPreferencesError = (state) => preferences(state).error;
export const selectFavoritePending = (state, id) => Boolean(preferences(state).pendingFavorites[id]);
export const selectRatingPending = (state, id) => Boolean(preferences(state).pendingRatings[id]);
export const selectPreferencesBusy = (state) =>
  preferences(state).status === "loading" ||
  Object.keys(preferences(state).pendingFavorites).length > 0 ||
  Object.keys(preferences(state).pendingRatings).length > 0;
export const selectRatingSummary = (state, id) => preferences(state).summaries[id];

const token = () => sessionStorage.getItem(CLIENT_TOKEN_KEY);

// Le jeton reste dans son stockage d'authentification, jamais dans une action Redux.
function currentSession(getState, capturedToken, generation) {
  return Boolean(capturedToken) &&
    token() === capturedToken && preferences(getState()).generation === generation;
}
function failure(error) {
  return { ok: false, message: clientError(error), status: error?.response?.status };
}

export const loadClientPreferences = ({ force = false } = {}) =>
  async (dispatch, getState) => {
    const capturedToken = token();
    const state = preferences(getState());
    const { generation } = state;
    if (!capturedToken || selectPreferencesBusy(getState()) ||
        (!force && state.status === "ready")) return;
    dispatch(actions.loadingPreferences());
    try {
      const [favorites, ratings] = await Promise.all([
        clientPreferencesApi.favorites(capturedToken),
        clientPreferencesApi.ratings(capturedToken),
      ]);
      if (currentSession(getState, capturedToken, generation))
        dispatch(actions.preferencesLoaded({ favorites, ratings }));
    } catch (error) {
      if (currentSession(getState, capturedToken, generation))
        dispatch(actions.preferencesFailed(clientError(error)));
    }
  };

export const toggleFavoriteOnServer = (id) =>
  async (dispatch, getState) => {
    if (!Number.isSafeInteger(id) || id <= 0) return;
    const capturedToken = token();
    const state = preferences(getState());
    const { generation } = state;
    if (!capturedToken || state.status !== "ready" || state.pendingFavorites[id]) return;
    const remove = selectIsFavorite(getState(), id);
    dispatch(actions.favoritePending(id));
    try {
      const product = remove
        ? (await clientPreferencesApi.removeFavorite(capturedToken, id), null)
        : await clientPreferencesApi.addFavorite(capturedToken, id);
      if (!currentSession(getState, capturedToken, generation)) return;
      dispatch(actions.favoriteSaved({ id, product }));
      return { ok: true, removed: remove };
    } catch (error) {
      if (currentSession(getState, capturedToken, generation)) return failure(error);
    } finally {
      if (currentSession(getState, capturedToken, generation))
        dispatch(actions.favoriteSettled(id));
    }
  };

export const saveRatingOnServer = (id, note) =>
  async (dispatch, getState) => {
    if (!Number.isSafeInteger(id) || id <= 0 ||
        !Number.isInteger(note) || note < 0 || note > 5) return;
    const capturedToken = token();
    const state = preferences(getState());
    const { generation } = state;
    if (!capturedToken || state.status !== "ready" || state.pendingRatings[id]) return;
    dispatch(actions.ratingPending(id));
    try {
      const result = await clientPreferencesApi.rate(capturedToken, id, note);
      if (!currentSession(getState, capturedToken, generation)) return;
      dispatch(actions.ratingSaved(result));
      return { ok: true, removed: note === 0 };
    } catch (error) {
      if (currentSession(getState, capturedToken, generation)) return failure(error);
    } finally {
      if (currentSession(getState, capturedToken, generation))
        dispatch(actions.ratingSettled(id));
    }
  };

export default clientPreferences.reducer;
