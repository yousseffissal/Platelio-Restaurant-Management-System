import { useLocation } from "react-router-dom";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { AlertCircle } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { useClientAuth } from "../context/ClientAuthContext";
import {
  selectPreferencesError,
  selectPreferencesStatus,
  loadClientPreferences,
} from "../../store/clientPreferencesSlice";
import { container, secondary } from "../clientStyles";

// Une panne réseau n'est pas présentée comme une liste de favoris vide.
export default function ClientPreferencesNotice() {
  const { profile } = useClientAuth();
  const status = useSelector(selectPreferencesStatus);
  const error = useSelector(selectPreferencesError);
  const dispatch = useDispatch();
  const location = useLocation();
  if (!profile || status !== "error" || location.pathname === R.FAVORITES) return null;
  return (
    <div
      role="alert"
      className={`${container} mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-client-line bg-white p-3 text-sm text-client-error`}
    >
      <AlertCircle size={20} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">Vos favoris et notes n’ont pas pu être chargés.</p>
        <p>{error}</p>
      </div>
      <button
        type="button"
        className={secondary}
        onClick={() => dispatch(loadClientPreferences({ force: true }))}
      >Réessayer</button>
    </div>
  );
}
