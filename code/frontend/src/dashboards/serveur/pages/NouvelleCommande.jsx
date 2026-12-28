import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  CalendarCheck,
  CheckCircle2,
  LayoutGrid,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
  UserRound,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { staffOrders } from "../../../orders/orderApi";
import {
  getClient,
  getReservations,
  getTables,
  searchClients,
} from "../../admin/api/salleApi";
import { formatPrice } from "../../../client/cart";
import { STAFF_ROUTES } from "../../../routers/routePaths";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
  SuccessNotice,
} from "../../admin/components/AdminUI";
import { StatusPill } from "../../admin/components/SalleUI";
import { TABLE_STATUS, TABLE_TYPE, isReservable, canTakeOrder, formatTime } from "../../admin/salleUtils";
import { errorMessage } from "../../admin/utils";
import { inputStyle, panelStyle, primaryButton, secondaryButton } from "../../admin/styles";
import PersonnaliserPlatModal from "../components/PersonnaliserPlatModal";
import {
  extractCategoryKey,
  extractCategoryLabel,
  extractOriginalPrice,
  extractProductPrice,
  getPublicCategories,
  getPublicProducts,
  resolveProductImage,
} from "../api/serveurCatalogueApi";

function buildLineKey(produitId, ingredientsExclus, instructions) {
  const ids = [...(ingredientsExclus ?? [])].sort((a, b) => a - b).join(",");
  return `${produitId}|${ids}|${(instructions ?? "").trim()}`;
}

export default function NouvelleCommande() {
  const [searchParams] = useSearchParams();
  const initialTableId = searchParams.get("tableId") || "";
  const initialReservationId = searchParams.get("reservationId") || "";
  const initialClientId = searchParams.get("clientId") || "";

  const [tables, setTables] = useState([]);
  const [reservations, setReservations] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [clientsMap, setClientsMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [tableId, setTableId] = useState(initialTableId);
  const [reservationId, setReservationId] = useState(initialReservationId);
  const [client, setClient] = useState(null);
  const [clientQuery, setClientQuery] = useState("");
  const [clientResults, setClientResults] = useState({ query: "", items: [] });

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [failedImages, setFailedImages] = useState(() => new Set());

  const [cart, setCart] = useState([]);
  const [modalState, setModalState] = useState(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [createdOrder, setCreatedOrder] = useState(null);
  const [syncWarnings, setSyncWarnings] = useState([]);

  const fetchData = useCallback(
    async (signal, includeInitialClient = false) => {
      const [tablesList, todayRes, menuProducts, menuCategories, initialClient] =
        await Promise.all([
          getTables(),
          getReservations({ statut: "HONOREE" }),
          getPublicProducts(signal),
          getPublicCategories(signal),
          includeInitialClient && initialClientId
            ? getClient(Number(initialClientId)).catch(() => null)
            : Promise.resolve(null),
        ]);

      let resList = Array.isArray(todayRes) ? todayRes : [];
      if (
        initialReservationId &&
        !resList.some((r) => String(r.id) === initialReservationId)
      ) {
        const allRes = await getReservations({}).catch(() => []);
        const found = Array.isArray(allRes)
          ? allRes.find((r) => String(r.id) === initialReservationId)
          : null;
        if (found) resList = [found, ...resList];
      }

      const clientIdsToFetch = [
        ...new Set(
          resList
            .filter(
              (r) =>
                r.statut === "CONFIRMEE" ||
                r.statut === "HONOREE" ||
                String(r.id) === initialReservationId,
            )
            .map((r) => r.clientId)
            .filter(Boolean),
        ),
      ];

      const clientsMapResult = {};
      if (clientIdsToFetch.length) {
        const settled = await Promise.allSettled(
          clientIdsToFetch.map((id) => getClient(id)),
        );
        settled.forEach((entry, idx) => {
          if (entry.status === "fulfilled") {
            clientsMapResult[clientIdsToFetch[idx]] = entry.value;
          }
        });
      }

      return {
        tables: Array.isArray(tablesList) ? tablesList : [],
        reservations: resList,
        products: Array.isArray(menuProducts) ? menuProducts : [],
        categories: Array.isArray(menuCategories) ? menuCategories : [],
        clientsMap: clientsMapResult,
        initialClient,
      };
    },
    [initialReservationId, initialClientId],
  );

  const applyData = useCallback((data) => {
    setTables(data.tables);
    setReservations(data.reservations);
    setProducts(data.products);
    setCategories(data.categories);
    setClientsMap(data.clientsMap);
    setLoadError("");
  }, []);

  const loadData = useCallback(() => {
    setLoading(true);
    setLoadError("");
    fetchData(undefined, false)
      .then(applyData)
      .catch((err) => setLoadError(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [fetchData, applyData]);

  useEffect(() => {
    const controller = new AbortController();
    fetchData(controller.signal, true)
      .then((data) => {
        if (controller.signal.aborted) return;
        applyData(data);
        if (data.initialClient) setClient(data.initialClient);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [fetchData, applyData]);

  useEffect(() => {
    const trimmed = clientQuery.trim();
    if (trimmed.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      searchClients(trimmed)
        .then((items) => !cancelled && setClientResults({ query: trimmed, items: items ?? [] }))
        .catch(() => !cancelled && setClientResults({ query: trimmed, items: [] }));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [clientQuery]);

  // Actualise uniquement les disponibilités, sans réinitialiser le panier ni les champs.
  useEffect(() => {
    let cancelled = false, timer;
    async function tick() {
      try {
        if (!document.hidden) {
          const [nextTables,nextReservations] = await Promise.all([getTables(),getReservations({statut:"HONOREE"})]);
          if (!cancelled) {
            setTables(nextTables);
            setReservations(nextReservations);
          }
        }
      } catch (_) { /* Le serveur revérifie la disponibilité au moment de créer. */ }
      finally {if (!cancelled) timer=setTimeout(tick,5000);}
    }
    timer=setTimeout(tick,5000);
    return ()=>{
      cancelled=true;
      clearTimeout(timer);
    };
  }, []);
  const selectableReservations = useMemo(
    () =>
      reservations.filter(
        (r) =>
          r.statut === "HONOREE" && canTakeOrder(tables.find(t=>String(t.id)===String(r.tableId)),r),
      ),
    [reservations, tables],
  );

  const categoryOptions = useMemo(() => {
    const map = new Map();
    for (const c of categories) {
      if (c?.id != null) map.set(`id:${c.id}`, c.nom || c.libelle || `Catégorie #${c.id}`);
    }
    for (const p of products) {
      const key = extractCategoryKey(p);
      if (key && !map.has(key)) map.set(key, extractCategoryLabel(p));
    }
    return [...map.entries()].map(([key, label]) => ({ key, label }));
  }, [categories, products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLocaleLowerCase("fr");
    return products.filter((p) => {
      if (categoryFilter && extractCategoryKey(p) !== categoryFilter) return false;
      if (!q) return true;
      const haystack = `${p.nom ?? ""} ${p.description ?? ""} ${extractCategoryLabel(p)}`.toLocaleLowerCase("fr");
      return haystack.includes(q);
    });
  }, [products, search, categoryFilter]);

  const selectedTable = tables.find((t) => String(t.id) === String(tableId)) ?? null;
  const selectedReservation =
    reservations.find((r) => String(r.id) === String(reservationId)) ?? reservations.find(r=>r.statut==="HONOREE"&&String(r.tableId)===String(tableId)) ?? null;
  const tableAllowed = canTakeOrder(selectedTable, selectedReservation);
  const total = cart.reduce((sum, item) => sum + item.prixUnitaire * item.quantite, 0);
  const itemCount = cart.reduce((sum, item) => sum + item.quantite, 0);
  const visibleClientResults =
    clientQuery.trim().length >= 2 && clientResults.query === clientQuery.trim()
      ? clientResults.items
      : [];

  function handleSelectReservation(value) {
    setReservationId(value);
    if (!value) return;
    const found = reservations.find((r) => String(r.id) === value);
    if (!found) return;
    if (found.tableId) setTableId(String(found.tableId));
    if (found.clientId) {
      if (clientsMap[found.clientId]) {
        setClient(clientsMap[found.clientId]);
      } else {
        getClient(found.clientId)
          .then((c) => c && setClient(c))
          .catch(() => {});
      }
    }
  }

  function addQuick(product) {
    const price = extractProductPrice(product);
    const key = buildLineKey(product.id, [], "");
    setSubmitError("");
    setCart((prev) => {
      const existing = prev.find((l) => l.key === key);
      if (existing) {
        return prev.map((l) =>
          l.key === key ? {
            ...l,
            quantite: Math.min(99, l.quantite + 1),
            prixUnitaire: extractProductPrice(product, Math.min(99, l.quantite + 1))
          } : l,
        );
      }
      return [
        ...prev,
        {
          key,
          produitId: product.id,
          nom: product.nom,
          prixUnitaire: price,
          quantite: 1,
          ingredientsExclus: [],
          ingredientsExclusNoms: [],
          instructionsParticulieres: "",
        },
      ];
    });
  }

  function handleModalConfirm(line) {
    const newKey = buildLineKey(
      line.produitId,
      line.ingredientsExclus,
      line.instructionsParticulieres,
    );
    setSubmitError("");
    setCart((prev) => {
      const editingKey = modalState?.editKey;
      const base = editingKey ? prev.filter((item) => item.key !== editingKey) : prev;
      const existing = base.find((item) => item.key === newKey);
      if (existing) {
        const mergedQty = Math.min(99, existing.quantite + line.quantite);
        return base.map((item) =>
          item.key === newKey ? {
            ...line,
            key: newKey,
            quantite: mergedQty,
            prixUnitaire: extractProductPrice(products.find((p) => p.id === line.produitId) ?? modalState.product, mergedQty)
          } : item,
        );
      }
      return [...base, { ...line, key: newKey }];
    });
    setModalState(null);
  }

  function updateQuantity(key, delta) {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key
            ? {
              ...item,
              quantite: Math.min(99, item.quantite + delta),
              prixUnitaire: extractProductPrice(products.find((p) => p.id === item.produitId) ?? { prixUnitaire: item.prixUnitaire }, Math.min(99, item.quantite + delta))
            }
            : item,
        )
        .filter((item) => item.quantite > 0),
    );
  }

  function removeLine(key) {
    setCart((prev) => prev.filter((item) => item.key !== key));
  }

  function openEditLine(line) {
    const product = products.find((p) => p.id === line.produitId) ?? {
      id: line.produitId,
      nom: line.nom,
      prix: line.prixUnitaire,
    };
    setModalState({ product, line, editKey: line.key });
  }

  async function submitOrder(e) {
    e.preventDefault();
    if (submitting) return;
    if (!tableId) {
      setSubmitError("Sélectionnez une table avant d'envoyer la commande.");
      return;
    }
    if (!tableAllowed || (selectedReservation && (!isReservable(selectedTable) || selectedReservation.statut!=="HONOREE" || String(selectedReservation.tableId)!==String(tableId)))) {
      setSubmitError("Table indisponible. Pour une table avec réservation, validez d’abord l’arrivée.");
      return;
    }
    if (!cart.length) {
      setSubmitError("Ajoutez au moins un plat à la commande.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");
    setSyncWarnings([]);

    const payload = {
      modeConsommation: "SUR_PLACE",
      fraisLivraison: 0,
      estimationPreparationMin: 0,
      clientId: selectedReservation?.clientId ?? client?.id ?? null,
      tableId: Number(tableId),
      reservationId: selectedReservation?.id ?? null,
      lignes: cart.map((line) => ({
        produitId: line.produitId,
        posteCuisineId: null,
        quantite: line.quantite,
        prixUnitaireApplique: Number(line.prixUnitaire.toFixed(2)),
        instructionsParticulieres: line.instructionsParticulieres.trim() || null,
        ingredientsExclus: line.ingredientsExclus,
      })),
    };

    try {
      const order = await staffOrders.create(payload);
      const warnings = [];

      setCreatedOrder(order);
      setSyncWarnings(warnings);
      setCart([]);
      setReservationId("");
      setClient(null);
      setClientQuery("");
      loadData();
    } catch (err) {
      setSubmitError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeading
        title="Nouvelle commande sur place"
        description="Choisissez la table, composez le ticket et envoyez la commande vers la salle et la cuisine."
      >
        <div className="flex flex-wrap gap-2">
          <Link to={STAFF_ROUTES.SERVEUR.HOME} className={secondaryButton}>
            <ArrowLeft size={17} /> Commandes en salle
          </Link>
          <button type="button" className={secondaryButton} onClick={loadData}>
            <RefreshCw size={17} className={loading ? "animate-spin" : ""} /> Actualiser
          </button>
        </div>
      </PageHeading>
      {createdOrder && (
        <div className="space-y-3">
          <SuccessNotice
            message={`Commande ${createdOrder.numeroUnique ?? `#${createdOrder.id}`} créée (${formatPrice(createdOrder.montantTotal ?? total)}).`}
            onDismiss={() => setCreatedOrder(null)}
          />
          {syncWarnings.length > 0 && (
            <ErrorNotice message={syncWarnings.join(" ")} />
          )}
          <div className="flex flex-wrap gap-2">
            <Link to={STAFF_ROUTES.SERVEUR.HOME} className={primaryButton}>
              <CheckCircle2 size={17} /> Voir les commandes en salle
            </Link>
            <button
              type="button"
              className={secondaryButton}
              onClick={() => {
                setCreatedOrder(null);
                setSyncWarnings([]);
                setTableId("");
                setReservationId("");
                setClient(null);
              }}
            >
              Prendre une autre commande
            </button>
          </div>
        </div>
      )}
      <ErrorNotice message={loadError} retry={loadData} />
      {loading && !products.length ? (
        <Loading />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_390px]">
          {/* Colonne gauche : catalogue */}
          <div className="min-w-0 space-y-4">
            <Panel>
              <div className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative min-w-[220px] flex-1">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-3 top-3.5 text-platelio-muted-light"
                    />
                    <input
                      className={`${inputStyle} pl-9`}
                      type="search"
                      placeholder="Rechercher un plat, une boisson…"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      maxLength={80}
                    />
                  </div>
                  <span
                    className="rounded-xl bg-platelio-accent-soft px-3.5 py-2.5 text-xs font-bold text-platelio-primary"
                  >
                    {filteredProducts.length} article(s)
                  </span>
                </div>
                {categoryOptions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setCategoryFilter("")}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                        !categoryFilter
                          ? "bg-platelio-primary text-white"
                          : "bg-platelio-subtle text-platelio-muted hover:text-platelio-primary"
                      }`}
                    >
                      Tout
                    </button>
                    {categoryOptions.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setCategoryFilter(cat.key)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                          categoryFilter === cat.key
                            ? "bg-platelio-primary text-white"
                            : "bg-platelio-subtle text-platelio-muted hover:text-platelio-primary"
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </Panel>
            {!filteredProducts.length ? (
              <Panel>
                <Empty
                  icon={UtensilsCrossed}
                  title="Aucun produit disponible"
                  description="Modifiez vos filtres ou actualisez le catalogue."
                />
              </Panel>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
                {filteredProducts.map((product) => {
                  const price = extractProductPrice(product);
                  const original = extractOriginalPrice(product);
                  const imageUrl = resolveProductImage(product);
                  const showImage = imageUrl && !failedImages.has(product.id);
                  return (
                    <article
                      key={product.id}
                      className={`${panelStyle} flex flex-col overflow-hidden`}
                    >
                      <div className="relative h-36 bg-platelio-subtle">
                        {showImage ? (
                          <img
                            src={imageUrl}
                            alt={product.nom}
                            loading="lazy"
                            onError={() =>
                              setFailedImages((prev) => new Set(prev).add(product.id))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div
                            className="grid h-full w-full place-items-center text-platelio-muted-light"
                          >
                            <UtensilsCrossed size={28} />
                          </div>
                        )}
                        {original && (
                          <span
                            className="absolute left-3 top-3 rounded-full bg-platelio-primary px-2.5 py-1 text-[11px] font-bold text-white shadow-sm"
                          >
                            Promo
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col gap-2 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-bold leading-snug text-platelio-dark">
                            {product.nom}
                          </h3>
                          <span className="shrink-0 text-right">
                            <strong className="block text-sm font-extrabold text-platelio-primary">
                              {formatPrice(price)}
                            </strong>
                            {original && (
                              <span className="text-xs text-platelio-muted line-through">
                                {formatPrice(original)}
                              </span>
                            )}
                          </span>
                        </div>
                        {product.description && (
                          <p className="line-clamp-2 text-xs text-platelio-muted">
                            {product.description}
                          </p>
                        )}
                        <div className="mt-auto flex gap-2 pt-2">
                          <button
                            type="button"
                            className={`${primaryButton} flex-1 justify-center`}
                            onClick={() => addQuick(product)}
                          >
                            <Plus size={16} /> Ajouter
                          </button>
                          <button
                            type="button"
                            title="Personnaliser le plat"
                            aria-label={`Personnaliser ${product.nom}`}
                            className={secondaryButton}
                            onClick={() =>
                              setModalState({ product, line: null, editKey: null })
                            }
                          >
                            <SlidersHorizontal size={16} />
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          {/* Colonne droite : table, réservation, client et panier */}
          <form
            onSubmit={submitOrder}
            className={`${panelStyle} space-y-4 p-4 sm:p-5 xl:sticky xl:top-5`}
          >
            <div
              className="flex items-center justify-between gap-2 border-b border-platelio-border pb-3"
            >
              <h2 className="flex items-center gap-2 text-base font-extrabold text-platelio-dark">
                <ShoppingBag size={18} className="text-platelio-primary" /> Ticket sur place
              </h2>
              <span
                className="rounded-full bg-platelio-accent-soft px-2.5 py-1 text-xs font-bold text-platelio-primary"
              >
                {itemCount} article(s)
              </span>
            </div>
            <ErrorNotice message={submitError} />
            <Field label="Table *">
              <select
                className={inputStyle}
                required
                value={tableId}
                onChange={(e) => {
                  const id=e.target.value;
                  setTableId(id);
                  setClient(null);
                  setClientQuery("");
                  const visite=reservations.find(r=>r.statut==="HONOREE"&&String(r.tableId)===id);
                  handleSelectReservation(visite?String(visite.id):"");
                }}
              >
                <option value="">Sélectionnez une table…</option>
                {tables.map((t) => (
                  <option
                    key={t.id}
                    value={t.id}
                    disabled={!canTakeOrder(t,reservations.find(r=>r.statut==="HONOREE"&&String(r.tableId)===String(t.id)))}
                  >
                    Table {t.numero} · {t.capacite} places · {TABLE_TYPE[t.typeUtilisation]?.label} · {TABLE_STATUS[t.statut]?.label ?? t.statut}
                  </option>
                ))}
              </select>
            </Field>
            {selectedTable && (
              <div
                className="flex items-center justify-between rounded-xl bg-platelio-subtle px-3 py-2 text-xs"
              >
                <span className="flex items-center gap-1.5 font-semibold text-platelio-dark">
                  <LayoutGrid size={14} className="text-platelio-primary" />
                  Table {selectedTable.numero}
                  {selectedTable.localisation ? ` · ${selectedTable.localisation}` : ""}
                </span>
                <StatusPill status={selectedTable.statut} map={TABLE_STATUS} />
              </div>
            )}
            {selectedTable && !tableAllowed && <ErrorNotice
              message="Table indisponible : choisissez une table libre ou une réservation installée sans commande."
            />}
            <Field label="Réservation liée">
              <select
                className={inputStyle}
                value={selectedReservation?.id ?? ""}
                onChange={(e) => handleSelectReservation(e.target.value)}
              >
                <option value="">Aucune réservation (sur place)</option>
                {selectableReservations.map((r) => {
                  const resClient = clientsMap[r.clientId];
                  const labelClient = resClient
                    ? `${resClient.prenom ?? ""} ${resClient.nom}`.trim()
                    : `Client #${r.clientId}`;
                  return (
                    <option key={r.id} value={r.id}>
                      {formatTime(r.dateHeure)} · {labelClient} · {r.nombrePersonnes} pers.
                    </option>
                  );
                })}
              </select>
            </Field>
            {selectedReservation?.statut === "CONFIRMEE" && (
              <p className="flex items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs text-sky-800">
                <CalendarCheck size={15} className="shrink-0" />
                Enregistrez d’abord l’arrivée depuis la page Réservations.
              </p>
            )}
            <Field label="Client (optionnel)">
              {client ? (
                <div
                  className="flex items-center justify-between rounded-xl border border-platelio-panel bg-platelio-background/60 px-3 py-2 text-sm"
                >
                  <span className="flex min-w-0 items-center gap-2 font-semibold">
                    <UserRound size={15} className="shrink-0 text-platelio-primary" />
                    <span className="truncate">
                      {`${client.prenom ?? ""} ${client.nom}`.trim()}
                    </span>
                  </span>
                  <button
                    type="button"
                    aria-label="Retirer le client"
                    onClick={() => setClient(null)}
                    className="rounded-md p-1 text-platelio-muted hover:bg-white"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-3 text-platelio-muted-light"
                  />
                  <input
                    className={`${inputStyle} pl-9`}
                    placeholder="Rechercher par nom ou téléphone…"
                    value={clientQuery}
                    onChange={(e) => setClientQuery(e.target.value)}
                    maxLength={80}
                  />
                  {visibleClientResults.length > 0 && (
                    <ul
                      className="absolute z-10 mt-1 max-h-44 w-full overflow-y-auto rounded-xl border border-platelio-panel bg-white shadow-lg"
                    >
                      {visibleClientResults.map((c) => (
                        <li key={c.id}>
                          <button
                            type="button"
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-platelio-background"
                            onClick={() => {
                              setClient(c);
                              setClientQuery("");
                              setClientResults({ query: "", items: [] });
                            }}
                          >
                            <span className="font-semibold">
                              {`${c.prenom ?? ""} ${c.nom}`.trim()}
                            </span>
                            <span className="text-platelio-muted">{c.telephone}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </Field>
            <div className="space-y-2 border-t border-platelio-border pt-3">
              {!cart.length ? (
                <p className="px-3 py-6 text-center text-xs text-platelio-muted">
                  Aucun article sélectionné. Cliquez sur « Ajouter » sur un plat.
                </p>
              ) : (
                <ul className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
                  {cart.map((line) => (
                    <li
                      key={line.key}
                      className="rounded-xl border border-platelio-border bg-platelio-subtle/50 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="break-words text-sm font-bold text-platelio-dark">
                            {line.nom}
                          </p>
                          {line.ingredientsExclusNoms?.length > 0 && (
                            <p className="text-[11px] text-platelio-primary">
                              Sans : {line.ingredientsExclusNoms.join(", ")}
                            </p>
                          )}
                          {line.instructionsParticulieres && (
                            <p className="break-words text-[11px] text-platelio-muted">
                              {line.instructionsParticulieres}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-sm font-extrabold text-platelio-primary">
                          {formatPrice(line.prixUnitaire * line.quantite)}
                        </span>
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Retirer 1"
                            className="grid h-7 w-7 place-items-center rounded-lg border border-platelio-panel bg-white hover:bg-platelio-subtle"
                            onClick={() => updateQuantity(line.key, -1)}
                          >
                            <Minus size={13} />
                          </button>
                          <span className="w-7 text-center text-xs font-bold">
                            {line.quantite}
                          </span>
                          <button
                            type="button"
                            aria-label="Ajouter 1"
                            className="grid h-7 w-7 place-items-center rounded-lg border border-platelio-panel bg-white hover:bg-platelio-subtle"
                            onClick={() => updateQuantity(line.key, 1)}
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            title="Modifier la personnalisation"
                            aria-label={`Modifier ${line.nom}`}
                            className="rounded-lg p-1.5 text-platelio-muted hover:bg-white hover:text-platelio-primary"
                            onClick={() => openEditLine(line)}
                          >
                            <SlidersHorizontal size={14} />
                          </button>
                          <button
                            type="button"
                            title="Supprimer la ligne"
                            aria-label={`Supprimer ${line.nom}`}
                            className="rounded-lg p-1.5 text-platelio-muted hover:bg-white hover:text-red-600"
                            onClick={() => removeLine(line.key)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="space-y-3 border-t border-platelio-border pt-3">
              {Number(selectedReservation?.fraisReservation)>0&&<div className="flex justify-between text-sm">
                <span>Frais de réservation</span>
                <strong>
                  {formatPrice(selectedReservation.fraisReservation)}
                </strong>
              </div>}
              <div className="flex items-center justify-between text-base font-extrabold">
                <span>Total estimé</span>
                <span className="text-platelio-primary">
                  {formatPrice(total+Number(selectedReservation?.fraisReservation||0))}
                </span>
              </div>
              <button
                type="submit"
                disabled={submitting || !cart.length || !tableAllowed}
                className={`${primaryButton} w-full justify-center`}
              >
                {submitting ? "Envoi en cours…" : "Créer la commande sur place"}
              </button>
            </div>
          </form>
        </div>
      )}
      {modalState && (
        <PersonnaliserPlatModal
          key={modalState.editKey ?? `new-${modalState.product.id}`}
          product={modalState.product}
          initialLine={modalState.line}
          onClose={() => setModalState(null)}
          onConfirm={handleModalConfirm}
        />
      )}
    </div>
  );
}
