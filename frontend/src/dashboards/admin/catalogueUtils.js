const TYPE_LABELS = {
  ENTREE: "Entrée",
  PLAT: "Plat",
  DESSERT: "Dessert",
  BOISSON: "Boisson",
  ACCOMPAGNEMENT: "Accompagnement",
  AUTRE: "Autre",
};

export const typeLabel = (type) => TYPE_LABELS[type] || type || "—";

const currencyFormat = new Intl.NumberFormat("fr-MA", {
  style: "currency",
  currency: "MAD",
});

export const formatPrice = (price) => currencyFormat.format(Number(price));

export function productAvailability(product) {
  if (product.disponible)
    return { label: "Disponible", style: "bg-emerald-50 text-emerald-700" };
  if (product.categorieActive === false)
    return { label: "Catégorie inactive", style: "bg-amber-50 text-amber-800" };
  return { label: "Indisponible", style: "bg-stone-100 text-stone-600" };
}

export function imageError(file) {
  if (!file) return "Sélectionnez une image.";
  if (
    !["image/jpeg", "image/png"].includes(file.type) &&
    !(file.type === "" && /\.(jpe?g|png)$/i.test(file.name))
  ) {
    return "Choisissez une image JPEG ou PNG.";
  }
  if (file.size === 0 || file.size > 5 * 1024 * 1024) {
    return "L’image doit être non vide et ne pas dépasser 5 Mio.";
  }
  return "";
}
