import { useState } from "react";
import { Field } from "../admin/components/AdminUI";
import { inputStyle, secondaryButton } from "../admin/styles";
import { localDate } from "../admin/utils";
export default function PeriodFilter({ value, onChange }) {
  const [draft,setDraft]=useState(value);
  function selectMonth(month){
    if(!month) return;
    const [y,m]=month.split("-").map(Number);
    const last=localDate(new Date(y,m,0));
    const next={debut:month+"-01",fin:last};
    setDraft(next);onChange(next);
  }
  return <form
    className="flex flex-wrap items-end gap-3"
    onSubmit={e=>{
    e.preventDefault();
    onChange({...draft});
  }}
  >
    <Field label="Mois">
      <input
        type="month"
        className={inputStyle}
        value={draft.debut?.slice(0,7)??""}
        onChange={e=>selectMonth(e.target.value)}
      />
    </Field>
    <Field label="Du">
      <input
        type="date"
        required
        max={draft.fin}
        className={inputStyle}
        value={draft.debut}
        onChange={e=>setDraft({...draft,debut:e.target.value})}
      />
    </Field>
    <Field label="Au">
      <input
        type="date"
        required
        min={draft.debut}
        className={inputStyle}
        value={draft.fin}
        onChange={e=>setDraft({...draft,fin:e.target.value})}
      />
    </Field>
    <button className={secondaryButton} type="submit">Appliquer</button>
  </form>;
}
