import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { useClientAuth } from "../context/ClientAuthContext";
import { addToCart } from "../../store/cartSlice";
import {
  selectPreferencesStatus,
  toggleFavoriteOnServer,
  saveRatingOnServer,
} from "../../store/clientPreferencesSlice";

// Les visiteurs peuvent consulter la carte, mais toute action personnelle exige un compte.
export default function useClientActions() {
  const { profile, loading, notify, retry } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  const status = useSelector(selectPreferencesStatus);
  const preferencesLoading = Boolean(profile) && status !== "ready";

  function requireClient() {
    if (loading) return false;
    if (profile) return true;
    navigate(R.LOGIN, {
      state: { returnTo: location.pathname + location.search },
    });
    return false;
  }

  function feedback(result, successTitle) {
    if (!result) return;
    if (!result.ok) {
      if (result.status === 401 || result.status === 403) retry();
      notify({ kind: "error", title: "Action impossible", message: result.message });
    } else {
      notify({ kind: "success", title: successTitle });
    }
  }

  return {
    loading,
    preferencesLoading,
    requireClient,
    addProduct: (product, quantity = 1) => {
      if (requireClient()) dispatch(addToCart({ product, quantity }));
    },
    favoriteProduct: async (product) => {
      if (!requireClient() || preferencesLoading) return;
      const result = await dispatch(toggleFavoriteOnServer(product.id));
      feedback(result, result?.removed ? "Retiré de vos favoris" : "Ajouté à vos favoris");
    },
    rate: async (id, rating) => {
      if (!requireClient() || preferencesLoading) return;
      const result = await dispatch(saveRatingOnServer(id, rating));
      feedback(result, result?.removed ? "Votre note a été retirée" : "Votre note a été enregistrée");
    },
  };
}
