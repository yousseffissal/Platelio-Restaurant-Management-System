import E from "../../tools/Endpoints";
import {useEffect,useState} from "react";
import {clientHttp} from "../api/clientApi";
export default function useRestaurantSettings(){
 const [data,setData]=useState(null);
 useEffect(()=>{
   const controller=new AbortController();
   const load=()=>clientHttp.get(E.RESTAURANT.PUBLIC,{signal:controller.signal}).then(r=>setData(r.data)).catch(()=>{});
   load();
   const timer=setInterval(()=>{
   if(!document.hidden)load();
 },30000);
   return()=>{
   controller.abort();
   clearInterval(timer);
 };
 },[]);
 return data;
}
