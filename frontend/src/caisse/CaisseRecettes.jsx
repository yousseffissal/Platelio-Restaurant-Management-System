
import { useCallback, useState } from "react";

import {
  Wallet,
  CalendarDays,
  Truck,
  ShoppingBag,
  UtensilsCrossed,
  ChevronRight,
  RefreshCw,
} from "lucide-react";

import { caisseApi } from "./caisseApi";

import {
  RevenueHistoryCharts,
  RevenueDayCharts,
} from "./RevenueCharts";

import useOrderPoll from "../orders/useOrderPoll";
import NumberedPagination from "../orders/NumberedPagination";
import { staffOrders } from "../orders/orderApi";
import OrderDetail from "../orders/OrderDetail";

import {
  dateOrder,
  modes,
} from "../orders/orderStatusUtils";

import { formatPrice } from "../client/cart";

import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
} from "../dashboards/admin/components/AdminUI";

import {
  panelStyle,
  inputStyle,
  secondaryButton,
} from "../dashboards/admin/styles";

import Modal from "../components/Modal";

function dateLabel(value) {
  if (!value) return "—";

  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(value + "T00:00:00Z"));
}

function Summary({ jour, title }) {
  const entries = [
    {
      label: "Sur place",
      value: jour.surPlace,
      icon: UtensilsCrossed,
    },
    {
      label: "À emporter",
      value: jour.aEmporter,
      icon: ShoppingBag,
    },
    {
      label: "Livraison",
      value: jour.livraison,
      icon: Truck,
    },
  ];

  return (
    <div className="space-y-3">
      <div
        className={`${panelStyle} flex flex-wrap items-center justify-between gap-4 bg-platelio-accent-soft/50 p-5 sm:p-6`}
      >
        <div>
          <p className="text-sm font-semibold text-platelio-muted">
            {title} · {dateLabel(jour.date)}
          </p>

          <p className="mt-2 text-3xl font-extrabold text-platelio-primary sm:text-4xl">
            {formatPrice(jour.total)}
          </p>

          <p className="mt-1 text-sm text-platelio-muted">
            {jour.nombre} commande(s) encaissée(s)
          </p>
        </div>

        <Wallet
          size={36}
          className="text-platelio-primary"
        />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        {entries.map(
          ({ label, value, icon: Icon }) => (
            <div
              key={label}
              className={`${panelStyle} flex items-center gap-3 p-4`}
            >
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-platelio-accent-soft text-platelio-primary">
                <Icon size={20} />
              </span>

              <div className="min-w-0">
                <p className="text-sm text-platelio-muted">
                  {label}
                </p>

                <strong className="break-words text-lg">
                  {formatPrice(value)}
                </strong>
              </div>
            </div>
          ),
        )}
      </div>
    </div>
  );
}

export default function CaisseRecettes() {
  const [date, setDate] = useState("");
  const [page, setPage] = useState(1);

  const [historyPage, setHistoryPage] =
    useState(1);

  const [selected, setSelected] =
    useState(null);

  const todayLoad = useCallback(
    (signal) => caisseApi.jour("", 1, signal),
    [],
  );

  const today = useOrderPoll(todayLoad);

  const daysLoad = useCallback(
    (signal) =>
      caisseApi.jours(historyPage, signal),
    [historyPage],
  );

  const days = useOrderPoll(daysLoad);

  const dayLoad = useCallback(
    (signal) =>
      caisseApi.jour(date, page, signal),
    [date, page],
  );

  const day = useOrderPoll(
    dayLoad,
    Boolean(date) || page !== 1,
  );

  const data =
    !date && page === 1
      ? today
      : day;

  const loadDetail = useCallback(
    (signal) =>
      staffOrders.detail(selected, signal),
    [selected],
  );

  const detail = useOrderPoll(
    loadDetail,
    selected !== null,
  );

  function selectDate(value) {
    setDate(value);
    setPage(1);
  }

  function refresh() {
    today.refresh();
    days.refresh();

    if (date || page !== 1) {
      day.refresh();
    }
  }

  const history = days.data?.elements || [];

  return (
    <section className="min-w-0 space-y-6">
      <PageHeading
        title="Caisse et recettes"
        description="Analyse des recettes brutes réellement reçues, regroupées par date d’encaissement."
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={refresh}
        >
          <RefreshCw size={18} />
          Actualiser
        </button>
      </PageHeading>

      <ErrorNotice
        message={today.error}
        retry={today.refresh}
      />

      {today.loading ? (
        <Loading />
      ) : (
        today.data && (
          <>
            <Summary
              jour={today.data.jour}
              title="Recettes du jour"
            />

            <RevenueDayCharts
              jour={today.data.jour}
            />
          </>
        )
      )}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold">
            Analyse historique
          </h2>

          <p className="mt-1 text-sm text-platelio-muted">
            Les graphiques correspondent aux journées
            affichées dans la page d’historique actuelle.
          </p>
        </div>

        {!days.loading && days.data && (
          <RevenueHistoryCharts days={history} />
        )}

        <Panel title="Historique journalier">
          <ErrorNotice
            message={days.error}
            retry={days.refresh}
          />

          {days.loading ? (
            <Loading />
          ) : !history.length ? (
            <Empty
              icon={CalendarDays}
              title="Aucun encaissement enregistré"
            />
          ) : (
            <>
              <div className="divide-y divide-platelio-border">
                {history.map((j) => (
                  <button
                    key={j.date}
                    type="button"
                    onClick={() =>
                      selectDate(j.date)
                    }
                    className={`flex w-full flex-wrap items-center gap-3 px-4 py-4 text-left hover:bg-platelio-subtle sm:px-5 ${
                      data.data?.jour.date === j.date
                        ? "bg-platelio-accent-soft/40"
                        : ""
                    }`}
                  >
                    <CalendarDays
                      size={20}
                      className="shrink-0 text-platelio-primary"
                    />

                    <span className="min-w-0 flex-1">
                      <strong className="block">
                        {dateLabel(j.date)}
                      </strong>

                      <span className="text-xs text-platelio-muted">
                        {j.nombre} commande(s)
                      </span>
                    </span>

                    <strong className="text-platelio-primary">
                      {formatPrice(j.total)}
                    </strong>

                    <ChevronRight size={18} />
                  </button>
                ))}
              </div>

              <div className="border-t border-platelio-border px-4">
                <NumberedPagination
                  data={days.data}
                  onPage={setHistoryPage}
                />
              </div>
            </>
          )}
        </Panel>
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-bold">
          Détail d’une journée
        </h2>

        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[180px] flex-1">
            <Field label="Consulter une date">
              <input
                type="date"
                className={inputStyle}
                value={
                  date ||
                  today.data?.jour.date ||
                  ""
                }
                max={today.data?.jour.date}
                onChange={(e) =>
                  selectDate(e.target.value)
                }
              />
            </Field>
          </div>

          <button
            type="button"
            className={secondaryButton}
            onClick={() => selectDate("")}
          >
            Aujourd’hui
          </button>
        </div>

        <ErrorNotice
          message={data.error}
          retry={data.refresh}
        />

        {data.loading ? (
          <Loading />
        ) : (
          data.data && (
            <>
              {data.data.jour.date !==
                today.data?.jour.date && (
                <>
                  <Summary
                    jour={data.data.jour}
                    title="Recettes de la journée"
                  />

                  <RevenueDayCharts
                    jour={data.data.jour}
                  />
                </>
              )}

              <Panel
                title={`Commandes encaissées · ${dateLabel(
                  data.data.jour.date,
                )}`}
              >
                {!data.data.commandes.elements
                  .length ? (
                  <Empty
                    icon={Wallet}
                    title="Aucune recette pour cette date"
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[730px] text-left text-sm">
                      <thead className="bg-platelio-subtle text-xs font-bold uppercase text-platelio-muted">
                        <tr>
                          {[
                            "Commande",
                            "Mode",
                            "Livreur",
                            "Caissier",
                            "Encaissement",
                            "Montant",
                            "",
                          ].map((value, index) => (
                            <th
                              key={index}
                              className="px-4 py-3"
                            >
                              {value}
                            </th>
                          ))}
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-platelio-border">
                        {data.data.commandes.elements.map(
                          (c) => (
                            <tr key={c.id}>
                              <td className="px-4 py-4 font-semibold">
                                {c.numero}
                              </td>

                              <td className="px-4 py-4">
                                {modes[c.mode]}
                              </td>

                              <td className="px-4 py-4">
                                {c.livreur || "—"}
                              </td>

                              <td className="px-4 py-4">
                                {c.caissier}
                              </td>

                              <td className="px-4 py-4">
                                <span className="block">
                                  {dateOrder(
                                    c.dateEncaissement,
                                  )}
                                </span>

                                <span className="text-xs text-platelio-muted">
                                  Reçu #
                                  {c.encaissementId}
                                </span>
                              </td>

                              <td className="whitespace-nowrap px-4 py-4 font-bold text-platelio-primary">
                                {formatPrice(
                                  c.montant,
                                )}
                              </td>

                              <td className="px-4 py-4">
                                <button
                                  className={
                                    secondaryButton
                                  }
                                  type="button"
                                  onClick={() =>
                                    setSelected(c.id)
                                  }
                                >
                                  Détails
                                </button>
                              </td>
                            </tr>
                          ),
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="border-t border-platelio-border px-4">
                  <NumberedPagination
                    data={data.data.commandes}
                    onPage={setPage}
                  />
                </div>
              </Panel>
            </>
          )
        )}
      </section>

      {selected !== null && (
        <Modal
          title="Commande encaissée"
          appearance="admin"
          wide
          onClose={() => setSelected(null)}
        >
          {detail.loading ? (
            <Loading />
          ) : (
            <div className="space-y-4 p-4 sm:p-6">
              <ErrorNotice
                message={detail.error}
                retry={detail.refresh}
              />

              {detail.data && (
                <OrderDetail
                  order={detail.data}
                  appearance="staff"
                />
              )}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}
