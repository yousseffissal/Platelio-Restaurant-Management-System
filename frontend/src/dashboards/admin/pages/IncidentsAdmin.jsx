import {useEffect,useState} from "react";
import {getIncidents,resolveIncident} from "../../cuisinier/api/cuisineApi";
import {PageHeading,Panel,ErrorNotice,Loading} from "../components/AdminUI";
import {primaryButton} from "../styles";
export default function IncidentsAdmin(){const [rows,setRows]=useState(null),[error,setError]=useState(""),[busy,setBusy]=useState(false);
 async function load(){try{setRows(await getIncidents());setError("");}catch(e){setError(e.response?.data?.message??e.message);}}
 useEffect(()=>{load();},[]);
 async function resolve(i){setBusy(true);try{await resolveIncident(i.id,!i.resolu);await load();}catch(e){setError(e.response?.data?.message??e.message);}finally{setBusy(false);}}
 return <div className="grid gap-5"><PageHeading title="Incidents cuisine" description="Suivi et résolution"><button onClick={load}>Actualiser</button></PageHeading><ErrorNotice message={error}/>{!rows&&!error?<Loading/>:<Panel title={`${rows?.filter(i=>!i.resolu).length??0} incidents ouverts`}><div className="divide-y">{rows?.map(i=><div key={i.id} className="flex flex-wrap items-center justify-between gap-4 p-5"><div><strong>{i.type}</strong><p>{i.description}</p><small>Commande #{i.commandeId} · {i.date} · {i.resolu?"Résolu":"Ouvert"}</small></div><button className={primaryButton} disabled={busy} onClick={()=>resolve(i)}>{i.resolu?"Rouvrir":"Résoudre"}</button></div>)}</div></Panel>}</div>;
}
