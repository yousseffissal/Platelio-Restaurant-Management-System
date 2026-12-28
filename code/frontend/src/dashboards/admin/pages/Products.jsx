import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { Plus, RefreshCw, Search, Tags, UtensilsCrossed, Sparkles } from "lucide-react";
import {
  getCategories,
  getProducts,
  setProductAvailability,
} from "../api/catalogueApi";
import useRequest from "../hooks/useRequest";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Pagination,
  Panel,
  SuccessNotice,
} from "../components/AdminUI";
import ConfirmDialog from "../components/ConfirmDialog";
import ProductCard from "../components/ProductCard";
import ProductForm from "../components/ProductForm";
import ProductImageDialog from "../components/ProductImageDialog";
import { errorMessage } from "../utils";
import { typeLabel } from "../catalogueUtils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";

const EMPTY_FILTERS = { q: "", categorieId: "", disponible: "", special: "", promotion: "" };

export default function Products() {
  const [draft, setDraft] = useState(EMPTY_FILTERS);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [taille, setTaille] = useState(12);
  const [form, setForm] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");
  const categoryRequest = useRequest(getCategories);
  const categories = categoryRequest.data ?? [];

  const load = useCallback(
    (signal) =>
      getProducts(
        {
          page,
          taille,
          ...(filters.q ? { q: filters.q } : {}),
          ...(filters.categorieId ? { categorieId: filters.categorieId } : {}),
          ...(filters.special !== "" ? { special: filters.special === "true" } : {}),
          ...(filters.promotion !== "" ? { promotion: filters.promotion === "true" } : {}),
          ...(filters.disponible !== ""
            ? { disponible: filters.disponible === "true" }
            : {}),
        },
        signal,
      ),
    [page, taille, filters],
  );
  const { data, loading, error, refresh } = useRequest(load);

  function apply(event) {
    event.preventDefault();
    setFilters({ ...draft, q: draft.q.trim() });
    setPage(1);
  }

  function reset() {
    setDraft(EMPTY_FILTERS);
    setFilters(EMPTY_FILTERS);
    setPage(1);
  }

  function saved(product, created) {
    setForm(null);
    if (created) {
      reset();
      setSuccess(
        "Le produit a été créé. Vous pouvez maintenant ajouter une photo.",
      );
      setPhoto(product);
    } else {
      setSuccess("Le produit a été modifié.");
      setPage(1);
    }
    refresh();
  }

  async function confirmAvailability() {
    if (busy || !selected) return;
    setBusy(true);
    setMutationError("");
    try {
      const result = await setProductAvailability(
        selected.id,
        !selected.disponibleManuellement,
      );
      setSuccess(
        result.disponibleManuellement
          ? result.categorieActive
            ? "La vente du produit a été activée."
            : "Vente autorisée. Le produit reste masqué car sa catégorie est inactive."
          : "La vente du produit a été désactivée.",
      );
      setSelected(null);
      setPage(1);
      refresh();
    } catch (err) {
      setMutationError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeading
        title="Produits"
        description="Gérez les produits, recettes, plats spéciaux, remises et disponibilités."
      >
        <div className="flex flex-wrap gap-2">
          <Link to="../categories" className={secondaryButton}>
            <Tags size={18} /> Catégories
          </Link>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => setForm({ product: null, special: true })}
            disabled={categoryRequest.loading || !categories.length}
          >
            <Sparkles size={18} /> Nouveau plat spécial
          </button>
          <button
            type="button"
            className={primaryButton}
            onClick={() => setForm({ product: null })}
            disabled={categoryRequest.loading || !categories.length}
          >
            <Plus size={19} /> Nouveau produit
          </button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice
        message={categoryRequest.error}
        retry={categoryRequest.refresh}
      />
      {!categoryRequest.loading &&
        !categoryRequest.error &&
        !categories.length && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            Créez une catégorie avant d’ajouter des produits.{" "}
            <Link to="../categories" className="font-semibold underline">
              Gérer les catégories
            </Link>
          </div>
        )}
      <Panel>
        <form
          className="grid items-end gap-3 p-4 sm:grid-cols-2 sm:p-5 lg:grid-cols-3"
          onSubmit={apply}
        >
          <Field label="Recherche">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
              />
              <input
                className={`${inputStyle} pl-9`}
                placeholder="Nom, description…"
                maxLength={120}
                value={draft.q}
                onChange={(e) => setDraft({ ...draft, q: e.target.value })}
              />
            </div>
          </Field>
          <Field label="Catégorie">
            <select
              className={inputStyle}
              value={draft.categorieId}
              disabled={categoryRequest.loading || !!categoryRequest.error}
              onChange={(e) =>
                setDraft({ ...draft, categorieId: e.target.value })
              }
            >
              <option value="">Toutes les catégories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.nom} — {typeLabel(category.type)}
                  {category.actif ? "" : " (inactive)"}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Disponibilité">
            <select
              className={inputStyle}
              value={draft.disponible}
              onChange={(e) =>
                setDraft({ ...draft, disponible: e.target.value })
              }
            >
              <option value="">Tous les produits</option>
              <option value="true">Disponibles</option>
              <option value="false">Indisponibles</option>
            </select>
          </Field>
          <Field label="Carte">
            <select
              className={inputStyle}
              value={draft.special}
              onChange={e => setDraft({...draft, special: e.target.value})}
            >
              <option value="">Tous les plats</option>
              <option value="true">Menu spécial</option>
              <option value="false">Plats classiques</option>
            </select>
          </Field>
          <Field label="Remises">
            <select
              className={inputStyle}
              value={draft.promotion}
              onChange={e => setDraft({...draft, promotion: e.target.value})}
            >
              <option value="">Toutes</option>
              <option value="true">Avec remise active</option>
              <option value="false">Sans remise</option>
            </select>
          </Field>
          <div className="flex flex-wrap gap-2">
            <button type="submit" className={primaryButton}>
              Filtrer
            </button>
            <button type="button" className={secondaryButton} onClick={reset}>
              Réinitialiser
            </button>
          </div>
        </form>
      </Panel>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold">
          {data ? `${data.total} produit(s)` : "Produits du catalogue"}
        </p>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-platelio-muted">
            Par page
            <select
              className="rounded-lg border border-platelio-input bg-white px-2 py-2 text-sm text-platelio-dark"
              value={taille}
              onChange={(e) => {
                setTaille(Number(e.target.value));
                setPage(1);
              }}
            >
              {[12, 24, 48].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className={`${secondaryButton} px-3`}
            title="Actualiser"
            aria-label="Actualiser les produits et catégories"
            onClick={() => {
              refresh();
              categoryRequest.refresh();
            }}
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          </button>
        </div>
      </div>
      {loading ? (
        <Panel>
          <Loading />
        </Panel>
      ) : error ? (
        <ErrorNotice message={error} retry={refresh} />
      ) : (
        data && (
          <>
            {!data.elements.length ? (
              <Panel>
                <Empty
                  icon={UtensilsCrossed}
                  title="Aucun produit trouvé"
                  description="Modifiez vos filtres ou ajoutez un nouvel article."
                />
              </Panel>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {data.elements.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onEdit={(value) => setForm({ product: value })}
                    onVariant={(value) => setForm({ product: null, template: value, special: true })}
                    onPhoto={setPhoto}
                    onToggle={(value) => {
                      setMutationError("");
                      setSelected(value);
                    }}
                  />
                ))}
              </div>
            )}
            <Panel>
              <Pagination data={data} onPage={setPage} />
            </Panel>
          </>
        )
      )}
      {form && (
        <ProductForm
          product={form.product}
          template={form.template}
          special={form.special}
          categories={categories}
          onSaved={saved}
          onClose={() => setForm(null)}
        />
      )}
      {photo && (
        <ProductImageDialog
          initialProduct={photo}
          onChanged={() => refresh()}
          onClose={() => setPhoto(null)}
        />
      )}
      {selected && (
        <ConfirmDialog
          title={
            selected.disponibleManuellement
              ? "Désactiver la vente"
              : "Activer la vente"
          }
          description={
            selected.disponibleManuellement
              ? `${selected.nom} sera retiré du catalogue public. Les informations et les commandes existantes seront conservées.`
              : selected.categorieActive
                ? `${selected.nom} sera de nouveau proposé à la vente.`
                : `La vente de ${selected.nom} sera autorisée, mais le produit restera masqué tant que sa catégorie est inactive.`
          }
          label={selected.disponibleManuellement ? "Désactiver" : "Activer"}
          error={mutationError}
          busy={busy}
          onClose={() => setSelected(null)}
          onConfirm={confirmAvailability}
        />
      )}
    </div>
  );
}
