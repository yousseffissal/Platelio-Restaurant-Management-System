import useRestaurantSettings from "./useRestaurantSettings";
import { useRef, useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Truck, ShoppingBag, ArrowRight, LoaderCircle } from "lucide-react";
import { useClientAuth } from "../context/ClientAuthContext";
import { CLIENT_TOKEN_KEY, clientError } from "../api/clientApi";
import { clientOrders } from "../../orders/orderApi";
import { removePurchasedItems } from "../../store/cartSlice";
import { CLIENT_ROUTES as R } from "../../routers/router";
import { field, label, primary } from "../clientStyles";
import { effectivePrice, formatPrice } from "../cart";

export default function ClientCheckout({ items, productFor, disabled, total }) {
  const { profile, notify } = useClientAuth();
  const [mode, setMode] = useState("LIVRAISON");
  const settings=useRestaurantSettings();
  const frais=mode==="LIVRAISON"?Number(settings?.fraisLivraison||0):0;
  const [address, setAddress] = useState(profile?.adresse || "");
  const [phone, setPhone] = useState(profile?.telephone || "");
  const [instructions, setInstructions] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [uncertain, setUncertain] = useState(false);
  const attempt = useRef(null);
  const sending = useRef(false);
  const mounted = useRef(true);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  async function submit(event) {
    event.preventDefault();
    if (sending.current || disabled || !items.length || (!uncertain&&(!settings||!settings.ouvert))) return;
    const articles = items.map((item) => ({
      produitId: item.id, quantite: item.quantity, ingredientsExclus: item.ingredientsExclus ?? [],
      prixAttendu: effectivePrice(productFor(item.id) ?? item, item.quantity),
    }));
    const body = { modeConsommation: mode, adresseLivraison: mode === "LIVRAISON" ? address.trim() : null,
      telephoneContact: mode === "LIVRAISON" ? phone.trim() : null,
      instructionsClient: mode === "LIVRAISON" ? instructions.trim() : null, fraisLivraisonAttendus:frais, articles };
    const signature = JSON.stringify(body);
    if (uncertain && attempt.current?.signature !== signature) {
      setError("La demande précédente a peut-être été enregistrée. Vérifiez vos commandes avant un nouvel envoi.");
      return;
    }
    if (attempt.current?.signature !== signature)
      attempt.current = { signature, reference: crypto.randomUUID() };
    sending.current = true;
    setBusy(true); setError("");
    const token = sessionStorage.getItem(CLIENT_TOKEN_KEY);
    try {
      const order = await clientOrders.create({ ...body, reference: attempt.current.reference });
      if (!order?.id) throw new Error("Réponse de commande invalide");
      if (sessionStorage.getItem(CLIENT_TOKEN_KEY) !== token) return;
      dispatch(removePurchasedItems(articles));
      notify({
        kind: "success",
        title: "Commande envoyée",
        message: "Suivez sa préparation dans Mes commandes."
      });
      if (mounted.current) navigate(`${R.ORDERS}?id=${order.id}`);
    } catch (err) {
      if (!mounted.current) return;
      const ambiguous = !err.response || err.response.status >= 500;
      setUncertain(ambiguous);
      setError(ambiguous ? "Impossible de confirmer la réception. Réessayez sans modifier votre sélection, ou vérifiez Mes commandes." : clientError(err));
    } finally {
      sending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return <form className="grid gap-3 border-t border-client-line pt-4" onSubmit={submit}>
    <h3 className="font-extrabold">Mode de réception</h3>
    <fieldset disabled={busy || uncertain} className="grid grid-cols-2 gap-2">
      {[["LIVRAISON", "Livraison", Truck], ["A_EMPORTER", "À emporter", ShoppingBag]].map(([value, title, Icon]) =>
        <label
          key={value}
          className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs font-bold ${mode === value ? "border-client-primary bg-client-soft text-client-primary" : "border-client-line"}`}
        >
          <input
            type="radio"
            name="mode"
            value={value}
            checked={mode === value}
            onChange={() => setMode(value)}
            className="sr-only"
          />
          <Icon size={22} />
          {title}
        </label>)}
    </fieldset>
    {mode === "LIVRAISON" && <fieldset disabled={busy || uncertain} className="grid gap-3">
      <label className={label}>Adresse de livraison<input
        className={field}
        required
        maxLength={255}
        value={address}
        onChange={(e) => setAddress(e.target.value)}
        placeholder="Rue, quartier, ville"
      /></label>
      <label className={label}>Téléphone de contact<input
        className={field}
        type="tel"
        required
        maxLength={20}
        value={phone}
        onChange={(e) => setPhone(e.target.value)}
        placeholder="06…"
      /></label>
      <label className={label}>Précisions (facultatif)<textarea
        className={field}
        rows={2}
        maxLength={255}
        value={instructions}
        onChange={(e) => setInstructions(e.target.value)}
        placeholder="Étage, indications…"
      /></label>
    </fieldset>}
    <div className="flex justify-between text-sm text-client-muted">
      <span>Frais de livraison</span>
      <span>
        {settings?formatPrice(frais):"—"}
      </span>
    </div>
    <div className="flex justify-between font-extrabold">
      <span>Total</span>
      <span className="text-client-primary">
        {formatPrice(Number(total)+frais)}
      </span>
    </div>
    <p className="text-xs text-client-muted">Règlement à la réception ou au retrait. La commande reste en attente de confirmation.</p>
    {error && <div
      role="alert"
      className="grid gap-2 rounded-xl bg-client-error-soft p-3 text-xs text-client-error"
    >
      <p>
        {error}
      </p>
      <Link className="font-bold underline" to={R.ORDERS}>Consulter mes commandes</Link>
    </div>}
    {settings&&!settings.ouvert&&!uncertain&&<p className="text-sm text-red-700">Restaurant fermé · 08:00 – 00:00</p>}
    <button
      disabled={disabled || busy || (!uncertain&&(!settings||!settings.ouvert))}
      className={primary}
      type="submit"
    >{busy ? <LoaderCircle size={18} className="animate-spin" /> : <ArrowRight size={18} />} {busy ? "Envoi…" : uncertain ? "Réessayer l’envoi" : "Envoyer ma commande"}</button>
  </form>;
}
