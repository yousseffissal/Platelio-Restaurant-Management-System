import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  UtensilsCrossed,
  Coffee,
  CakeSlice,
  Salad,
  Pizza,
  Sandwich,
  Soup,
  Fish,
  CookingPot,
  Drumstick,
} from "lucide-react";
import { CLIENT_ROUTES as R } from "../../routers/router";

// Associe chaque catégorie à une icône et une couleur, sans inventer de produits.
function appearance(category) {
  const name = category.nom.toLowerCase();
  if (/pizza/.test(name)) return [Pizza, "bg-food-main-bg text-food-main"];
  if (/burger|sandwich|tacos/.test(name))
    return [Sandwich, "bg-food-main-bg text-food-main"];
  if (/poisson|fruit de mer/.test(name))
    return [Fish, "bg-food-drink-bg text-food-drink"];
  if (/poulet/.test(name)) return [Drumstick, "bg-food-main-bg text-food-main"];
  if (/soupe|potage/.test(name))
    return [Soup, "bg-food-salad-bg text-food-salad"];
  switch (category.type) {
    case "ENTREE":
      return [Salad, "bg-food-salad-bg text-food-salad"];
    case "PLAT":
      return [CookingPot, "bg-food-main-bg text-food-main"];
    case "DESSERT":
      return [CakeSlice, "bg-food-dessert-bg text-food-dessert"];
    case "BOISSON":
      return [Coffee, "bg-food-drink-bg text-food-drink"];
    case "ACCOMPAGNEMENT":
      return [UtensilsCrossed, "bg-food-side-bg text-food-side"];
    default:
      return [UtensilsCrossed, "bg-food-other-bg text-food-other"];
  }
}
export default function ClientCategoryCard({ category }) {
  const [Icon, tone] = appearance(category);
  return (
    <Link
      to={`${R.MENU}?categorieId=${category.id}`}
      className="group relative flex min-h-[120px] min-w-0 flex-col justify-between gap-3 overflow-hidden rounded-[26px] border border-client-line bg-client-surface p-3 shadow-sm transition hover:-translate-y-1 hover:shadow-client sm:min-h-[145px] sm:p-5"
    >
      <span
        className={`grid h-14 w-14 place-items-center rounded-[22px] sm:h-16 sm:w-16 ${tone}`}
      >
        <Icon size={30} strokeWidth={1.7} />
      </span>
      <span className="break-words text-sm font-extrabold leading-tight 2xl:text-base">
        {category.nom}
      </span>
      <ArrowUpRight
        size={19}
        className="absolute right-4 top-4 text-client-muted transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-client-primary"
      />
    </Link>
  );
}
