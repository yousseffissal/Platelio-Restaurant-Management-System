import DataExplorer from "../../shared/DataExplorer";
import { matchesSearch } from "../../shared/dataTools";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  CheckCircle2,
  CircleOff,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Tags,
  UtensilsCrossed,
} from "lucide-react";
import {
  getCategories,
  getProductTypes,
  setCategoryActive,
} from "../api/catalogueApi";
import useRequest from "../hooks/useRequest";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
  StatusBadge,
  SuccessNotice,
} from "../components/AdminUI";
import { CountCard } from "../components/SalleUI";
import CategoryForm from "../components/CategoryForm";
import ConfirmDialog from "../components/ConfirmDialog";
import { typeLabel } from "../catalogueUtils";
import { errorMessage } from "../utils";
import {
  inputStyle,
  primaryButton,
  secondaryButton,
  tableCell,
  tableHead,
} from "../styles";

export default function Categories() {
  const { data, error, loading, refresh } = useRequest(getCategories);
  const typesRequest = useRequest(getProductTypes);
  const types = typesRequest.data ?? [];
  const [search, setSearch] = useState("");
  const [type, setType] = useState("");
  const [active, setActive] = useState("");
  const [form, setForm] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [success, setSuccess] = useState("");
  const rows = useMemo(
    () =>
      (data ?? []).filter(
        (category) =>
          matchesSearch([category.nom,typeLabel(category.type),category.actif?"Active":"Inactive"],search) &&
          (!type || category.type === type) &&
          (active === "" || category.actif === (active === "true")),
      ),
    [data, search, type, active],
  );
  const activeCount = data?.filter((category) => category.actif).length ?? 0;

  function saved(_category, created) {
    setForm(null);
    setSuccess(
      created ? "La catégorie a été créée." : "La catégorie a été modifiée.",
    );
    setSearch("");
    setType("");
    setActive("");
    refresh();
  }

  async function confirmActivation() {
    if (busy || !selected) return;
    setBusy(true);
    setMutationError("");
    try {
      await setCategoryActive(selected.id, !selected.actif);
      setSuccess(
        selected.actif
          ? "La catégorie a été désactivée. Ses produits sont masqués du catalogue public."
          : "La catégorie a été réactivée.",
      );
      setSelected(null);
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
        title="Catégories"
        description="Organisez le menu et contrôlez la visibilité des familles de produits."
      >
        <div className="flex flex-wrap gap-2">
          <Link to="../produits" className={secondaryButton}>
            <UtensilsCrossed size={18} /> Produits
          </Link>
          <button
            type="button"
            className={primaryButton}
            disabled={typesRequest.loading || !types.length}
            onClick={() => setForm({ category: null })}
          >
            <Plus size={19} /> Nouvelle catégorie
          </button>
        </div>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={typesRequest.error} retry={typesRequest.refresh} />
      {data && (
        <div className="grid gap-3 sm:grid-cols-3">
          <CountCard
            label="Catégories"
            value={data.length}
            icon={Tags}
            tone="bg-platelio-cream text-platelio-primary"
          />
          <CountCard
            label="Actives"
            value={activeCount}
            icon={CheckCircle2}
            tone="bg-emerald-50 text-emerald-700"
          />
          <CountCard
            label="Inactives"
            value={data.length - activeCount}
            icon={CircleOff}
            tone="bg-stone-100 text-stone-600"
          />
        </div>
      )}
      <Panel>
        <div
          className="grid items-end gap-3 border-b border-platelio-border p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-[minmax(210px,1.5fr)_1fr_1fr_auto]"
        >
          <Field label="Recherche">
            <div className="relative">
              <Search
                size={17}
                className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
              />
              <input
                className={`${inputStyle} pl-9`}
                placeholder="Nom de la catégorie…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                maxLength={80}
              />
            </div>
          </Field>
          <Field label="Type">
            <select
              className={inputStyle}
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">Tous les types</option>
              {[
                ...new Set([
                  ...types,
                  ...(data ?? []).map((category) => category.type),
                ]),
              ].map((value) => (
                <option key={value} value={value}>
                  {typeLabel(value)}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Statut">
            <select
              className={inputStyle}
              value={active}
              onChange={(e) => setActive(e.target.value)}
            >
              <option value="">Tous les statuts</option>
              <option value="true">Actives</option>
              <option value="false">Inactives</option>
            </select>
          </Field>
          <button
            type="button"
            className={secondaryButton}
            onClick={() => {
              refresh();
              typesRequest.refresh();
            }}
          >
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} />{" "}
            Actualiser
          </button>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <div className="p-5">
            <ErrorNotice message={error} retry={refresh} />
          </div>
        ) : (
          data && (
            <>
              {!rows.length ? (
                <Empty
                  icon={Tags}
                  title="Aucune catégorie trouvée"
                  description="Modifiez vos filtres ou créez une catégorie."
                />
              ) : (
                <DataExplorer
                  rows={rows}
                  key={search+type+active}
                  hideSearch
                  columns={[
                  {label:"Catégorie",key:"nom"},
                  {label:"Type de produit",value:c=>typeLabel(c.type)},
                  {label:"État",value:c=>c.actif?"Active":"Inactive"}
                ]}
                  exportName="categories"
                >
                  {visible => <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left">
                    <thead className="bg-platelio-subtle">
                      <tr>
                        <th scope="col" className={tableHead}>
                          Catégorie
                        </th>
                        <th scope="col" className={tableHead}>
                          Type métier
                        </th>
                        <th scope="col" className={tableHead}>
                          Statut
                        </th>
                        <th scope="col" className={`${tableHead} text-right`}>
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-platelio-border">
                      {visible.map((category) => (
                        <tr
                          key={category.id}
                          className="hover:bg-platelio-background/70"
                        >
                          <td className={tableCell}>
                            <div className="flex items-center gap-3">
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-platelio-cream/70 text-platelio-primary"
                              >
                                <Tags size={19} />
                              </span>
                              <div>
                                <p className="font-semibold">{category.nom}</p>
                                {category.parDefaut && (
                                  <p className="mt-0.5 text-xs text-platelio-muted">
                                    Catégorie de base
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className={tableCell}>
                            {typeLabel(category.type)}
                          </td>
                          <td className={tableCell}>
                            <StatusBadge active={category.actif} />
                          </td>
                          <td className={tableCell}>
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                className={`${secondaryButton} px-3 text-xs`}
                                aria-label={`Modifier ${category.nom}`}
                                onClick={() => setForm({ category })}
                              >
                                <Pencil size={15} /> Modifier
                              </button>
                              <button
                                type="button"
                                className={`${secondaryButton} px-3 text-xs ${category.actif ? "text-platelio-primary" : "text-emerald-700"}`}
                                aria-label={`${category.actif ? "Désactiver" : "Activer"} ${category.nom}`}
                                onClick={() => {
                                  setMutationError("");
                                  setSelected(category);
                                }}
                              >
                                <Power size={15} />
                                {" "}
                                {category.actif ? "Désactiver" : "Activer"}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>}
                </DataExplorer>
              )}
              <div className="border-t border-platelio-border px-5 py-4 text-sm text-platelio-muted">
                {rows.length} sur {data.length} catégorie(s)
              </div>
            </>
          )
        )}
      </Panel>
      {form && (
        <CategoryForm
          category={form.category}
          types={types}
          onClose={() => setForm(null)}
          onSaved={saved}
        />
      )}
      {selected && (
        <ConfirmDialog
          title={
            selected.actif ? "Désactiver la catégorie" : "Activer la catégorie"
          }
          description={
            selected.actif
              ? `La catégorie « ${selected.nom} » et tous ses produits seront masqués du catalogue public. Les réglages individuels de disponibilité seront conservés.`
              : `La catégorie « ${selected.nom} » sera réactivée. Seuls ses produits dont la vente est autorisée redeviendront disponibles.`
          }
          label={selected.actif ? "Désactiver" : "Activer"}
          busy={busy}
          error={mutationError}
          onClose={() => setSelected(null)}
          onConfirm={confirmActivation}
        />
      )}
    </div>
  );
}
