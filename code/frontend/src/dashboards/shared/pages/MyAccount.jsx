import { useState } from "react";
import { BadgeCheck, BadgeX, BriefcaseBusiness, ContactRound, Hash, Mail, Pencil, Phone, ShieldCheck, UserRound } from "lucide-react";
import EmployeeForm from "../../admin/components/EmployeeForm";
import { primaryButton } from "../../admin/styles";
import { useAuth } from "../../../context/AuthContext";
import { PageHeading, Panel } from "../../admin/components/AdminUI";
import { employeeName, initials, roleLabel } from "../../admin/utils";

function Info({ icon: Icon, label, value }) {
  return <div className="flex min-w-0 items-start gap-3 border-b border-platelio-border py-4">
    <span
      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-platelio-subtle text-platelio-muted"
    >
      <Icon size={19} />
    </span>
    <div className="min-w-0">
      <dt className="text-xs font-medium text-platelio-muted">{label}</dt>
      <dd className="mt-1 break-words font-semibold text-platelio-dark">{value || "—"}</dd>
    </div>
  </div>;
}

export default function MyAccount() {
  const { user, refreshProfile } = useAuth();
  const [edit, setEdit] = useState(false);
  const admin = user?.role === "RESPONSABLE";
  const active = user?.actif;
  return <div className="space-y-5">
    <PageHeading title="Mon compte" />
    <Panel className="overflow-hidden">
      <div
        className="h-24 border-b border-platelio-border bg-gradient-to-r from-orange-100 via-platelio-cream to-white sm:h-28"
      />
      <div className="relative flex flex-wrap items-end gap-4 px-5 pb-6 sm:px-7">
        <div
          className="-mt-10 grid h-24 w-24 shrink-0 place-items-center rounded-3xl border-4 border-white bg-platelio-primary text-3xl font-extrabold text-white shadow-sm"
        >
          {initials(user)}
        </div>
        <div className="min-w-0 flex-1 pt-4">
          <h2 className="break-words text-2xl font-extrabold text-platelio-dark">
            {employeeName(user)}
          </h2>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className="rounded-full bg-platelio-cream px-3 py-1 text-xs font-semibold text-platelio-primary"
            >
              {roleLabel(user?.role)}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${active ? "bg-emerald-50 text-emerald-700" : "bg-stone-100 text-stone-600"}`}
            >{active ? <BadgeCheck size={15} /> : <BadgeX size={15} />} {active ? "Compte actif" : "Compte inactif"}</span>
          </div>
        </div>
        {admin && <button type="button" className={primaryButton} onClick={()=>setEdit(true)}><Pencil size={17} /> Modifier mon compte</button>}
      </div>
    </Panel>
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Informations personnelles">
        <dl className="px-5 pb-4">
          <Info icon={UserRound} label="Prénom" value={user?.prenom} />
          <Info icon={ContactRound} label="Nom" value={user?.nom} />
          <Info icon={Mail} label="Adresse e-mail" value={user?.email} />
          <Info icon={Phone} label="Téléphone" value={user?.telephone} />
        </dl>
      </Panel>
      <Panel title="Compte professionnel">
        <dl className="px-5 pb-4">
          <Info icon={Hash} label="Matricule" value={user?.matricule} />
          <Info icon={BriefcaseBusiness} label="Rôle" value={roleLabel(user?.role)} />
          <Info icon={ShieldCheck} label="État du compte" value={active ? "Actif" : "Inactif"} />
        </dl>
      </Panel>
    </div>
    {edit && admin && <EmployeeForm
      employee={user}
      onClose={()=>setEdit(false)}
      onSaved={()=>{
      setEdit(false);
      refreshProfile();
    }}
    />}
  </div>;
}
