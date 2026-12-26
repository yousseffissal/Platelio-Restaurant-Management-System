import { Plus, Trash2, CookingPot } from "lucide-react";
import { inputStyle, secondaryButton } from "../styles";

const units = [["G", "g"], ["KG", "kg"], ["ML", "ml"], ["L", "l"], ["UNITE", "unité"], ["PORTION", "portion"]];

export default function RecipeEditor({ rows, onChange, disabled }) {
  function update(key, field, value) {
    onChange(rows.map(row => row.key !== key ? row : {
      ...row, [field]: value, ...(field === "designation" ? { ingredientId: null } : {}),
    }));
  }
  function add() {
    onChange([...rows, { key: crypto.randomUUID(), ingredientId: null, designation: "", quantite: "1", unite: "G" }]);
  }
  return (
    <section className="grid gap-3 rounded-2xl border border-platelio-panel p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-platelio-cream text-platelio-primary"><CookingPot size={20}/></span>
          <div><h3 className="font-bold">Recette</h3><p className="text-xs text-platelio-muted">Ingrédients pour une portion. Seuls les noms sont affichés aux clients.</p></div>
        </div>
        <button type="button" className={secondaryButton} disabled={disabled || rows.length >= 50} onClick={add}><Plus size={17}/> Ajouter</button>
      </div>
      {!rows.length && <p className="rounded-xl bg-platelio-subtle p-3 text-sm text-platelio-muted">Aucun ingrédient renseigné.</p>}
      {rows.map((row, index) => (
        <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)_auto] items-end gap-2 rounded-xl border border-platelio-border p-2 sm:grid-cols-[minmax(0,1fr)_110px_105px_auto]">
          <label className="col-span-full grid gap-1 text-xs font-semibold sm:col-span-1">
            Ingrédient {index + 1}
            <input className={inputStyle} required maxLength={120} value={row.designation} onChange={e => update(row.key, "designation", e.target.value)} placeholder="Ex. Tomates fraîches" disabled={disabled}/>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">Quantité
            <input className={inputStyle} type="number" min="0.001" max="1000000" step="0.001" inputMode="decimal" required value={row.quantite} onChange={e => update(row.key, "quantite", e.target.value)} disabled={disabled}/>
          </label>
          <label className="grid min-w-0 gap-1 text-xs font-semibold">Unité
            <select className={inputStyle} value={row.unite} onChange={e => update(row.key, "unite", e.target.value)} disabled={disabled}>
              {units.map(([value, label]) => <option value={value} key={value}>{label}</option>)}
            </select>
          </label>
          <button type="button" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-platelio-input text-platelio-primary hover:bg-platelio-cream" aria-label={`Retirer l’ingrédient ${index + 1}`} onClick={() => onChange(rows.filter(r => r.key !== row.key))} disabled={disabled}><Trash2 size={18}/></button>
        </div>
      ))}
    </section>
  );
}
