import { useCallback } from "react";
import { Modal, ErrorNotice, Loading } from "../../admin/components/AdminUI";
import useRequest from "../../admin/hooks/useRequest";
import { secondaryButton } from "../../admin/styles";
import { formatDate } from "../../admin/utils";
import { DataTable } from "../../shared/DataExplorer";
import { getPrelevements } from "../../shared/stockApi";
import { quantity } from "../../shared/stockFormat";

export default function PrelevementsDialog({ligne,onClose}){
  const load=useCallback(signal=>getPrelevements(ligne.id,signal),[ligne.id]);
  const req=useRequest(load);
  return <Modal title={`Lots à prélever · ${ligne.produit}`} wide="xl" onClose={onClose}>
    <div className="space-y-3 p-5">
      {!!req.data?.length && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-900">Prélevez physiquement les quantités dans les lots indiqués. Ces sorties sont déjà enregistrées pour ce plat : aucune nouvelle déduction n’est nécessaire.</p>}
      <ErrorNotice message={req.error} retry={req.refresh} />
      {req.loading?<Loading/>:req.data&&<DataTable
        rows={req.data}
        columns={[
        {label:"Ingrédient",key:"ingredient"},
        {label:"Lot à prélever",key:"numeroLot"},
        {label:"Quantité prélevée",value:r=>quantity(r.quantite,r.unite)},
        {label:"Date de péremption",value:r=>r.datePeremption?formatDate(r.datePeremption):"Sans date"}
      ]}
        empty="Aucun prélèvement enregistré pour ce plat."
      />}
      <div className="flex justify-end">
        <button type="button" className={secondaryButton} onClick={onClose}>Fermer</button>
      </div>
    </div>
  </Modal>;
}
