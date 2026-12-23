import { useLocation, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { useClientAuth } from "../context/ClientAuthContext";
import { addToCart } from "../../store/cartSlice";
import {
  toggleFavorite,
  rateProduct,
} from "../../store/clientPreferencesSlice";

// Les visiteurs peuvent consulter la carte, mais toute action personnelle exige un compte.
export default function useClientActions() {
  const { profile, loading } = useClientAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  function requireClient() {
    if (loading) return false;
    if (profile) return true;
    navigate(R.LOGIN, {
      state: { returnTo: location.pathname + location.search },
    });
    return false;
  }
  return {
    loading,
    requireClient,
    addProduct: (product, quantity = 1) => {
      if (requireClient()) dispatch(addToCart({ product, quantity }));
    },
    favoriteProduct: (product) => {
      if (requireClient()) dispatch(toggleFavorite(product));
    },
    rate: (id, rating) => {
      if (requireClient()) dispatch(rateProduct({ id, rating }));
    },
  };
}
