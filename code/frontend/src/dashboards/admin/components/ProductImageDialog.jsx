import { useEffect, useRef, useState } from "react";
import { ImagePlus, Loader2, Trash2, Upload } from "lucide-react";
import {
  deleteProductImage,
  uploadProductImage,
} from "../../../api/productImages";
import { imageError } from "../catalogueUtils";
import { errorMessage } from "../utils";
import { ErrorNotice, Modal, SuccessNotice } from "./AdminUI";
import ProductPhoto from "./ProductPhoto";
import { primaryButton, secondaryButton } from "../styles";

export default function ProductImageDialog({
  initialProduct,
  onClose,
  onChanged,
}) {
  const [product, setProduct] = useState(initialProduct);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const input = useRef(null);
  const objectUrl = useRef(null);
  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    },
    [],
  );

  function resetFile() {
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = null;
    setPreview("");
    setFile(null);
    if (input.current) input.current.value = "";
  }

  function choose(event) {
    const selected = event.target.files?.[0];
    if (!selected) return;
    resetFile();
    setSuccess("");
    setConfirmDelete(false);
    const invalid = imageError(selected);
    setError(invalid);
    if (invalid) return;
    objectUrl.current = URL.createObjectURL(selected);
    setFile(selected);
    setPreview(objectUrl.current);
  }

  async function upload() {
    if (busy || !file) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      const updated = await uploadProductImage(product.id, file);
      setProduct(updated);
      resetFile();
      setSuccess("La photo a été enregistrée.");
      onChanged(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (busy || !product.imageUrl) return;
    setError("");
    setSuccess("");
    setBusy(true);
    try {
      await deleteProductImage(product.id);
      const updated = { ...product, imageUrl: null };
      setProduct(updated);
      resetFile();
      setConfirmDelete(false);
      setSuccess("La photo a été supprimée.");
      onChanged(updated);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Photo — ${product.nom}`} onClose={onClose} busy={busy}>
      <div className="space-y-4 p-6">
        <ErrorNotice message={error} />
        <SuccessNotice message={success} onDismiss={() => setSuccess("")} />
        {preview ? (
          <img
            src={preview}
            alt="Aperçu de la nouvelle photo"
            className="h-52 w-full rounded-xl bg-platelio-cream/30 object-contain"
          />
        ) : (
          <ProductPhoto
            key={product.imageUrl ?? "empty"}
            path={product.imageUrl}
            name={product.nom}
            className="h-52 w-full rounded-xl"
          />
        )}
        {preview && (
          <p className="truncate text-xs text-platelio-muted">
            {file?.name} — Aperçu non enregistré
          </p>
        )}
        <div
          className="rounded-xl border border-dashed border-platelio-input bg-platelio-background/60 p-4"
        >
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,.jpg,.jpeg,.png"
            className="hidden"
            onChange={choose}
            disabled={busy}
          />
          <button
            type="button"
            disabled={busy}
            onClick={() => input.current?.click()}
            className="flex w-full items-center gap-3 rounded-xl text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-platelio-primary disabled:opacity-50"
          >
            <span className="rounded-xl bg-platelio-cream p-3 text-platelio-primary">
              <ImagePlus size={22} />
            </span>
            <span>
              <span className="block text-sm font-semibold">
                Choisir une image
              </span>
              <span className="block text-xs text-platelio-muted">
                JPEG ou PNG · 5 Mio maximum
              </span>
            </span>
          </button>
        </div>
        {confirmDelete && (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
            <p className="text-sm text-amber-900">
              Supprimer la photo de ce produit ? Le produit et ses informations
              seront conservés.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={secondaryButton}
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Annuler
              </button>
              <button
                type="button"
                className={primaryButton}
                disabled={busy}
                onClick={remove}
              >
                {busy && <Loader2 size={16} className="animate-spin" />}
                Confirmer
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-wrap justify-between gap-2 border-t border-platelio-border pt-4">
          {product.imageUrl && !confirmDelete && (
            <button
              type="button"
              className={`${secondaryButton} text-platelio-primary`}
              disabled={busy}
              onClick={() => {
                setError("");
                setSuccess("");
                setConfirmDelete(true);
              }}
            >
              <Trash2 size={16} /> Supprimer
            </button>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              type="button"
              className={secondaryButton}
              disabled={busy}
              onClick={onClose}
            >
              Fermer
            </button>
            <button
              type="button"
              className={primaryButton}
              disabled={!file || busy || confirmDelete}
              onClick={upload}
            >
              {busy && !confirmDelete ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Upload size={17} />
              )}{" "}
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
