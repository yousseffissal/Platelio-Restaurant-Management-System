import { useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { ROLES, ROLE_LABELS } from "../../../tools/roles";
import { createEmployee,updateEmployee } from "../api/adminApi";
import { errorMessage } from "../utils";
import { inputStyle, primaryButton, secondaryButton } from "../styles";
import { ErrorNotice, Field, Modal } from "./AdminUI";

const INITIAL = {
  matricule: "",
  prenom: "",
  nom: "",
  email: "",
  telephone: "",
  role: ROLES.SERVEUR,
  motDePasse: "",
  disponibleLivraison: false,
};

export default function EmployeeForm({ onClose, onSaved,employee }) {
  const [form, setForm] = useState(()=>employee?{
    ...INITIAL,
    ...employee,
    telephone:employee.telephone||"",
    motDePasse:""
  }:INITIAL);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (key, value) =>
    setForm((old) => ({
      ...old,
      [key]: value,
      ...(key === "role" && value !== ROLES.LIVREUR
        ? { disponibleLivraison: false }
        : {}),
    }));

  async function submit(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (new TextEncoder().encode(form.motDePasse).length > 72) {
      setError("Le mot de passe ne doit pas dépasser 72 octets.");
      return;
    }
    setBusy(true);
    try {
      const payload={
        ...form,
        matricule: form.matricule.trim(),
        prenom: form.prenom.trim(),
        nom: form.nom.trim(),
        email: form.email.trim(),
        telephone: form.telephone.trim(),
      };
      if(employee)await updateEmployee(employee.id,{...payload,motDePasse:payload.motDePasse||null});else await createEmployee(payload);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      title={employee?"Compte de "+employee.prenom+" "+employee.nom:"Nouvel employé"}
      onClose={onClose}
      busy={busy}
      wide
    >
      <form onSubmit={submit} className="space-y-4 p-4 sm:space-y-5 sm:p-6">
        <ErrorNotice message={error} />
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          <Field label="Matricule">
            <input
              className={inputStyle}
              required
              maxLength={30}
              autoFocus
              value={form.matricule}
              onChange={(e) => change("matricule", e.target.value)}
              placeholder="EMP001"
            />
          </Field>
          <Field label="Rôle">
            <select
              className={inputStyle}
              value={form.role}
              onChange={(e) => change("role", e.target.value)}
            >
              {Object.values(ROLES).map((role) => (
                <option key={role} value={role}>
                  {ROLE_LABELS[role] || role}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Prénom">
            <input
              className={inputStyle}
              required
              maxLength={80}
              value={form.prenom}
              onChange={(e) => change("prenom", e.target.value)}
              autoComplete="given-name"
            />
          </Field>
          <Field label="Nom">
            <input
              className={inputStyle}
              required
              maxLength={80}
              value={form.nom}
              onChange={(e) => change("nom", e.target.value)}
              autoComplete="family-name"
            />
          </Field>
          <Field label="Adresse e-mail">
            <input
              type="email"
              className={inputStyle}
              required
              maxLength={120}
              value={form.email}
              onChange={(e) => change("email", e.target.value)}
              autoComplete="email"
            />
          </Field>
          <Field label="Téléphone">
            <input
              type="tel"
              className={inputStyle}
              required
              maxLength={20}
              value={form.telephone}
              onChange={(e) => change("telephone", e.target.value)}
              autoComplete="tel"
            />
          </Field>
        </div>
        <Field label={employee?"Nouveau mot de passe (facultatif)":"Mot de passe initial"}>
          <div className="relative">
            <input
              className={`${inputStyle} pr-12`}
              type={showPassword ? "text" : "password"}
              required={!employee}
              minLength={8}
              value={form.motDePasse}
              onChange={(e) => change("motDePasse", e.target.value)}
              autoComplete="new-password"
              placeholder="8 caractères minimum"
            />
            <button
              type="button"
              aria-label={
                showPassword
                  ? "Masquer le mot de passe"
                  : "Afficher le mot de passe"
              }
              onClick={() => setShowPassword((v) => !v)}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-platelio-muted"
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </Field>
        {form.role === ROLES.LIVREUR && (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-platelio-primary"
              checked={form.disponibleLivraison}
              onChange={(e) => change("disponibleLivraison", e.target.checked)}
            />{" "}
            Disponible pour les livraisons
          </label>
        )}
        <div className="flex justify-end gap-3 border-t border-platelio-border pt-5">
          <button
            type="button"
            className={secondaryButton}
            disabled={busy}
            onClick={onClose}
          >
            Annuler
          </button>
          <button type="submit" className={primaryButton} disabled={busy}>
            {busy && <Loader2 size={17} className="animate-spin" />} {employee?"Enregistrer":"Créer l’employé"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
