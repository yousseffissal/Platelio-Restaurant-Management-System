import { useCallback, useState } from "react";
import {
  Truck,
  Wallet,
  RefreshCw,
  ArrowLeft,
  ChevronRight,
} from "lucide-react";
import { caisseApi, montantExact, montantNormalise } from "./caisseApi";
import { MODE_PAIEMENTS, MODE_PAIEMENT_LABELS } from "../facturation/factureApi";
import { ROLES } from "../tools/roles";
import useOrderPoll from "../orders/useOrderPoll";
import DataExplorer from "../dashboards/shared/DataExplorer";
import { staffOrders } from "../orders/orderApi";
import OrderDetail from "../orders/OrderDetail";
import { dateOrder } from "../orders/orderStatusUtils";
import { formatPrice } from "../client/cart";
import { errorMessage } from "../dashboards/admin/utils";
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeading,
  Panel,
  SuccessNotice,
} from "../dashboards/admin/components/AdminUI";
import {
  panelStyle,
  inputStyle,
  primaryButton,
  secondaryButton,
} from "../dashboards/admin/styles";
import Modal from "../components/Modal";

function RemiseForm({ remise, disabled, onBusy, onSaved, onRefresh }) {
  const [received, setReceived] = useState("");
  const [modePaiement, setModePaiement] = useState("ESPECES");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const exact = montantExact(received, remise.total);
  async function submit(e) {
    e.preventDefault();
    if (busy || disabled || !exact || !remise.commandes.length) return;
    setBusy(true);
    onBusy(true);
    setError("");
    try {
      const recu = await caisseApi.encaisserLivreur(
        remise.livreurId,
        remise.commandes.map((c) => c.id),
        montantNormalise(received),
        modePaiement,
        reference.trim() || null,
      );
      onSaved(recu);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
      onBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="grid gap-4 rounded-2xl border border-platelio-peach bg-platelio-accent-soft/40 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold">
          Total à remettre · {remise.commandes.length} commande(s)
        </span>
        <strong className="text-2xl font-extrabold text-platelio-primary">
          {formatPrice(remise.total)}
        </strong>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Mode de paiement">
          <select
            className={inputStyle}
            value={modePaiement}
            disabled={busy}
            onChange={(e) => setModePaiement(e.target.value)}
          >
            {MODE_PAIEMENTS.map((m) => (
              <option key={m} value={m}>
                {MODE_PAIEMENT_LABELS[m]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Montant reçu (MAD)">
          <input
            className={inputStyle}
            inputMode="decimal"
            value={received}
            onChange={(e) => setReceived(e.target.value)}
            placeholder="0,00"
            required
            disabled={busy}
          />
        </Field>
        {modePaiement !== "ESPECES" && (
          <div className="sm:col-span-2">
            <Field label="Référence de transaction (optionnelle)">
              <input
                type="text"
                maxLength={80}
                className={inputStyle}
                value={reference}
                disabled={busy}
                onChange={(e) => setReference(e.target.value)}
                placeholder="N° transaction, bordereau…"
              />
            </Field>
          </div>
        )}
      </div>
      {received && !exact && (
        <p className="text-sm text-red-700">
          Le montant reçu doit correspondre exactement au total dû.
        </p>
      )}
      <ErrorNotice message={error} retry={onRefresh} />
      <p className="text-sm text-platelio-muted">
        Confirmez uniquement après avoir reçu et compté la totalité de la
        remise.
      </p>
      <button
        type="submit"
        className={primaryButton}
        disabled={!exact || disabled || busy || !remise.commandes.length}
      >
        <Wallet size={18} />
        {" "}
        {busy
          ? "Encaissement en cours…"
          : "Encaisser et clôturer toutes les commandes"}
      </button>
    </form>
  );
}

export default function RemisesLivreurs() {
  const [driver, setDriver] = useState(null);
  const [selected, setSelected] = useState(null);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState("");
  const list = useOrderPoll(caisseApi.livreurs);
  const load = useCallback(
    (signal) => caisseApi.remise(driver?.livreurId, signal),
    [driver?.livreurId],
  );
  const detail = useOrderPoll(load, driver !== null);
  const loadOrder = useCallback(
    (signal) => staffOrders.detail(selected, signal),
    [selected],
  );
  const order = useOrderPoll(loadOrder, selected !== null);
  const refresh = () => {
    list.refresh();
    detail.refresh();
  };
  const remise = detail.data;
  const commandes = remise?.commandes || [];
  const outstanding = (list.data || []).reduce(
    (n, d) => n + Number(d.total),
    0,
  );
  function saved(recu) {
    setSuccess(
      `Reçu #${recu.id} · ${recu.nombre} commande(s) clôturée(s) · ${formatPrice(recu.montant)} encaissés.`,
    );
    setDriver(null);
    list.refresh();
  }

  return (
    <section className="space-y-5 min-w-0">
      <PageHeading
        title="Remises des livreurs"
        description="Toutes les livraisons non encaissées, y compris celles des jours précédents."
      >
        <button
          type="button"
          className={secondaryButton}
          onClick={refresh}
          disabled={busy}
        >
          <RefreshCw size={17} /> Actualiser
        </button>
      </PageHeading>
      <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
      <ErrorNotice message={list.error} retry={list.refresh} />
      {!driver ? (
        <>
          <div
            className={`${panelStyle} flex flex-wrap items-center justify-between gap-3 p-5`}
          >
            <div>
              <p className="text-sm text-platelio-muted">
                Total des remises en attente
              </p>
              <strong className="text-3xl text-platelio-primary">
                {list.data ? formatPrice(outstanding) : "—"}
              </strong>
            </div>
            <Wallet size={30} className="text-platelio-primary" />
          </div>
          {list.loading ? (
            <Loading />
          ) : !list.data?.length ? (
            <Panel>
              <Empty icon={Truck} title="Aucune remise à encaisser" />
            </Panel>
          ) : (
            <DataExplorer
              rows={list.data}
              defaultSize={9}
              placeholder="Nom du livreur, montant…"
              searchValue={(d) => [d.nom, d.nombre, d.total]}
            >
              {(visible) => (
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {visible.map((d) => (
                    <button
                      key={d.livreurId}
                      type="button"
                      className={`${panelStyle} flex flex-col items-start gap-3 p-5 text-left hover:border-platelio-peach`}
                      onClick={() => {
                        setDriver(d);
                        setSuccess("");
                      }}
                    >
                      <span
                        className="grid h-11 w-11 place-items-center rounded-xl bg-platelio-accent-soft text-platelio-primary"
                      >
                        <Truck size={22} />
                      </span>
                      <strong className="text-lg">{d.nom}</strong>
                      <span className="text-sm text-platelio-muted">
                        {d.nombre} commande(s) livrée(s)
                      </span>
                      <strong className="text-2xl text-platelio-primary">
                        {formatPrice(d.total)}
                      </strong>
                      <span
                        className="flex w-full justify-between border-t border-platelio-border pt-3 text-sm font-bold"
                      >
                        Voir les commandes <ChevronRight size={18} />
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </DataExplorer>
          )}
        </>
      ) : (
        <>
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={() => {
              setDriver(null);
              list.refresh();
            }}
          >
            <ArrowLeft size={18} /> Tous les livreurs
          </button>
          <h2 className="text-xl font-extrabold">{driver.nom}</h2>
          <ErrorNotice message={detail.error} retry={detail.refresh} />
          {detail.loading ? (
            <Loading />
          ) : (
            remise && (
              <>
                {commandes.length ? (
                  <RemiseForm
                    key={`${driver.livreurId}:${remise.total}:${commandes.map((c) => c.id).join(",")}`}
                    remise={remise}
                    disabled={
                      busy || Boolean(detail.error) || detail.refreshing
                    }
                    onBusy={setBusy}
                    onSaved={saved}
                    onRefresh={refresh}
                  />
                ) : (
                  <Panel>
                    <Empty icon={Truck} title="Aucune commande restante" />
                  </Panel>
                )}
                <DataExplorer
                  rows={commandes}
                  defaultSize={9}
                  placeholder="Référence, date, montant…"
                  searchValue={(c) => [
                    c.numero,
                    c.heureRemise,
                    dateOrder(c.heureRemise),
                    c.montant,
                  ]}
                >
                  {(visible) => (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                      {visible.map((c) => (
                        <button
                          type="button"
                          key={c.id}
                          disabled={busy}
                          onClick={() => setSelected(c.id)}
                          className={`${panelStyle} flex flex-col gap-2 p-4 text-left hover:border-platelio-peach`}
                        >
                          <strong className="break-all">{c.numero}</strong>
                          <span className="text-sm text-platelio-muted">
                            Livrée : {dateOrder(c.heureRemise)}
                          </span>
                          <strong className="text-lg text-platelio-primary">
                            {formatPrice(c.montant)}
                          </strong>
                          <span
                            className="mt-auto flex justify-between border-t border-platelio-border pt-3 text-sm font-bold"
                          >
                            Voir la commande <ChevronRight size={17} />
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </DataExplorer>
              </>
            )
          )}
        </>
      )}
      {selected !== null && (
        <Modal
          title="Détail de la commande livrée"
          appearance="admin"
          wide
          onClose={() => setSelected(null)}
        >
          {order.loading ? (
            <Loading />
          ) : (
            <div className="space-y-4 p-4 sm:p-6">
              <ErrorNotice message={order.error} retry={order.refresh} />
              {order.data && (
                <OrderDetail
                  order={order.data}
                  appearance="staff"
                  canViewFacture
                  userRole={ROLES.CAISSIER}
                  onFactureChanged={refresh}
                />
              )}
            </div>
          )}
        </Modal>
      )}
    </section>
  );
}
