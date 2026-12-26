import {useEffect,useState} from "react";
import api from "../../../api/axios";
import E from "../../../tools/Endpoints";
import {PageHeading,Panel,Loading,ErrorNotice} from "../components/AdminUI";
export default function Stock(){
 const [data,setData]=useState(null),[error,setError]=useState("");
 async function load(){try{setError("");setData(await Promise.all([E.STOCK.INGREDIENTS,E.STOCK.LOTS,E.STOCK.MOUVEMENTS].map(async url=>(await api.get(url)).data)));}catch(e){setError(e.response?.data?.message??e.message);}}
 useEffect(()=>{load();},[]);
 const [ingredients=[],lots=[],mouvements=[]]=data??[];
 return <div className="grid gap-5"><PageHeading title="Gestion du stock" description="Inventaire et mouvements des 30 derniers jours"><button onClick={load}>Actualiser</button></PageHeading><ErrorNotice message={error}/>{!data&&!error?<Loading/>:<><div className="grid gap-3 sm:grid-cols-4">{[["Ingrédients",ingredients.length],["Sous seuil",ingredients.filter(i=>i.sousSeuil).length],["Ruptures",ingredients.filter(i=>Number(i.quantiteDisponible)<=0).length],["Mouvements",mouvements.length]].map(([n,v])=><Panel key={n} title={n}><p className="p-5 text-3xl font-bold">{v}</p></Panel>)}</div><Panel title="Inventaire"><div className="divide-y">{ingredients.map(i=><div key={i.id} className="flex justify-between p-4"><span>{i.designation}</span><strong className={i.sousSeuil?"text-red-600":""}>{i.quantiteDisponible} {i.unite}</strong></div>)}</div></Panel><Panel title="Lots"><div className="divide-y">{lots.map(l=><div key={l.id} className="p-4">{l.numeroLot} · {l.quantiteRestante} · {l.datePeremption??"Sans date"}</div>)}</div></Panel><Panel title="Mouvements"><div className="divide-y">{mouvements.map(m=><div key={m.id} className="p-4">{m.dateMouvement} · {ingredients.find(i=>i.id===m.ingredientId)?.designation??m.ingredientId} · {m.type} · {m.quantite} · {m.motif}</div>)}</div></Panel></>}</div>;
}
