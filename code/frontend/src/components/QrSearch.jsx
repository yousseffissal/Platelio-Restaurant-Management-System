import { useEffect, useRef, useState } from "react";
import { ScanLine, Search, X } from "lucide-react";
import { inputStyle, secondaryButton } from "../dashboards/admin/styles";

export default function QrSearch({ onScan, placeholder = "Référence ou QR code" }) {
  const [value, setValue] = useState("");
  const [camera, setCamera] = useState(false);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const video = useRef(null);
  const handler=useRef(onScan);
  handler.current=onScan;
  async function lookup(code) {
    setBusy(true);setError("");
    try {
      await handler.current(code.trim());
      setValue("");
    }
    catch(e) { setError(e?.response?.data?.message || e.message || "Référence introuvable"); }
    finally {setBusy(false);}
  }
  useEffect(()=>{
    if(!camera)return;
    let stream, timer, closed=false;
    async function start(){
      try {
        const detector=new window.BarcodeDetector({formats:["qr_code"]});
        stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
        if(closed){
          stream.getTracks().forEach(t=>t.stop());
          return;
        }
        video.current.srcObject=stream;await video.current.play();
        async function tick(){
          if(closed)return;
          try {
            const res=await detector.detect(video.current);
            if(closed)return;
            if(res.length){
              setCamera(false);
              await lookup(res[0].rawValue);
              return;
            }
          } catch { /* image suivante */ }
          if(!closed)timer=setTimeout(tick,250);
        }
        tick();
      } catch {
        if(!closed){
        setError("Caméra indisponible. Utilisez un lecteur USB ou saisissez la référence.");
        setCamera(false);
      }
      }
    }
    start();return ()=>{
      closed=true;
      clearTimeout(timer);
      stream?.getTracks().forEach(t=>t.stop());
    };
  },[camera]);
  return <div className="space-y-2 rounded-xl border border-platelio-border bg-white p-3">
    <form
      className="flex flex-wrap gap-2"
      onSubmit={e=>{
      e.preventDefault();
      if(value.trim()&&!busy)lookup(value);
    }}
    >
      <input
        aria-label={placeholder}
        className={inputStyle+" min-w-40 flex-1"}
        value={value}
        onChange={e=>setValue(e.target.value)}
        placeholder={placeholder}
      />
      <button className={secondaryButton} disabled={busy||!value.trim()}><Search size={16} /> Rechercher</button>
      {"BarcodeDetector" in window && navigator.mediaDevices && <button type="button" className={secondaryButton} onClick={()=>setCamera(v=>!v)}>{camera?<X size={16} />:<ScanLine size={16} />} {camera?"Fermer":"Scanner"}</button>}
    </form>
    {camera&&<video className="max-h-64 w-full rounded-lg bg-black" ref={video} muted playsInline />}
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
  </div>;
}
