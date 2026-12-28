import E from "../../../tools/Endpoints";
import {useState} from "react";
import http from "../../../api/axios";
import useRequest from "../hooks/useRequest";
import {PageHeading,Panel,Field,ErrorNotice,SuccessNotice,Loading} from "../components/AdminUI";
import {inputStyle,primaryButton} from "../styles";
import {errorMessage} from "../utils";
const load=signal=>http.get(E.RESTAURANT.PUBLIC,{signal}).then(r=>r.data);
export default function RestaurantSettings(){
  const req=useRequest(load);
  return <div className="space-y-5">
    <PageHeading title="Paramètres du restaurant" />
    <ErrorNotice message={req.error} />
    {req.loading?<Loading/>:req.data&&<SettingsForm key={JSON.stringify(req.data)} data={req.data} />}
  </div>;
}
function SettingsForm({data}){
  const [fee,setFee]=useState(data.fraisLivraison),[tel,setTel]=useState(data.telephone||""),[password,setPassword]=useState(""),[code,setCode]=useState(""),[error,setError]=useState(""),[success,setSuccess]=useState(""),[busy,setBusy]=useState(false);
  async function save(e,secret){e.preventDefault();setBusy(true);setError("");setSuccess("");try{
    if(secret){
      await http.put(E.RESTAURANT.CODE_REMBOURSEMENT,{motDePasse:password,code});
      setSuccess("Code de remboursement mis à jour.");
    }
    else{
      await http.put(E.RESTAURANT.UPDATE,{fraisLivraison:fee,telephone:tel});
      setSuccess("Paramètres enregistrés.");
    }
  }catch(err){setError(errorMessage(err));}finally{
    setBusy(false);
    if(secret){
    setPassword("");
    setCode("");
  }
  }}
  return <div className="grid gap-5">
    <ErrorNotice message={error} />
    <SuccessNotice message={success} onDismiss={()=>setSuccess("")} />
    <Panel title="Horaires et livraison">
      <form className="grid gap-4 p-5" onSubmit={e=>save(e,false)}>
        <p>Ouverture quotidienne : 08:00 – 00:00</p>
        <Field label="Frais de livraison (MAD)">
          <input
            className={inputStyle}
            required
            type="number"
            min="0"
            max="9999.99"
            step=".01"
            value={fee}
            onChange={e=>setFee(e.target.value)}
          />
        </Field>
        <Field label="Téléphone des réservations">
          <input
            className={inputStyle}
            type="tel"
            maxLength={30}
            value={tel}
            onChange={e=>setTel(e.target.value)}
          />
        </Field>
        <button className={primaryButton} disabled={busy}>Enregistrer</button>
      </form>
    </Panel>
    <Panel title="Autorisation des remboursements">
      <form className="grid gap-4 p-5" onSubmit={e=>save(e,true)}>
        <Field label="Votre mot de passe">
          <input
            className={inputStyle}
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={e=>setPassword(e.target.value)}
          />
        </Field>
        <Field label="Nouveau code commun (8 caractères minimum)">
          <input
            className={inputStyle}
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={code}
            onChange={e=>setCode(e.target.value)}
          />
        </Field>
        <button className={primaryButton} disabled={busy}>Définir le code</button>
      </form>
    </Panel>
  </div>;
}
