export function recipeRows(recette = []) {
  return recette.map((line) => ({
    key: crypto.randomUUID(),
    ingredientId: line.ingredientId ?? null,
    designation: line.designation || "",
    quantite: String(line.quantite ?? ""),
    unite: line.unite || "G",
    retirable: line.retirable === true,
  }));
}
