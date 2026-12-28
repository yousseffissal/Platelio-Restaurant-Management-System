import { CheckCircle2, Clock3, CircleAlert, Truck, ChefHat } from "lucide-react";
import { labels } from "./orderStatusUtils.js";

export default function OrderStatus({ status, appearance = "client" }) {
  const bad = ["ANNULEE", "ECHOUEE"].includes(status);
  const done = ["PRETE", "LIVREE", "TERMINEE"].includes(status);
  const Icon = bad ? CircleAlert : done ? CheckCircle2 : status === "EN_PREPARATION" ? ChefHat : [
    "EN_LIVRAISON",
    "EN_ROUTE",
    "RECUPEREE"
  ].includes(status) ? Truck : Clock3;
  const colors = status==="SERVIE" ? "bg-amber-50 text-amber-800" : bad ? "bg-red-50 text-red-700" : done ? "bg-emerald-50 text-emerald-700" : appearance === "staff" ? "bg-platelio-accent-soft text-platelio-primary" : "bg-client-soft text-client-primary";
  return <span
    className={`inline-flex w-fit max-w-full items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${colors}`}
  >
    <Icon size={15} className="shrink-0" /> {status==="SERVIE" && appearance==="staff" ? "Remise · à encaisser" : labels[status] || status}
  </span>;
}
