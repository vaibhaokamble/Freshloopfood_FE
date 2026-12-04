import { useRef, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import Modal from "./Modal.jsx";
import { apiRequest } from "../api/httpClient.js";

export default function CatalogDeleteConfirmation({
  resource,
  record,
  onClose,
  onSuccess,
  onEdit,
  onConflict,
}) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const requestInProgress = useRef(false);
  const entityName = resource === "products" ? "product" : "supplier";
  const referenced =
    error?.code === "PRODUCT_IN_USE" || error?.code === "SUPPLIER_IN_USE";
  const versionConflict = error?.code === "VERSION_CONFLICT";
  async function confirmDeletion() {
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      await apiRequest(
        "/" + resource + "/" + record.id + "?version=" + record.version,
        { method: "DELETE" },
      );
      onSuccess(record);
    } catch (failure) {
      setError(failure);
      if (failure.code === "VERSION_CONFLICT") onConflict();
    } finally {
      setSubmitting(false);
      requestInProgress.current = false;
    }
  }
  return (
    <Modal
      title={"Delete " + entityName + "?"}
      description="Only catalog records without saved stock history can be deleted."
      busy={submitting}
      onClose={onClose}
    >
      <div className="delete-summary">
        <Trash2 size={24} />
        <div>
          <strong>{record.name}</strong>
          <p>
            This removes the {entityName} permanently and cannot be undone.
            Deactivate it instead if you may need it again.
          </p>
        </div>
      </div>
      {error && (
        <div className="error-notice" role="alert">
          {error.message}
          {versionConflict && (
            <p>
              Close this confirmation and reopen the latest record before trying
              again.
            </p>
          )}
        </div>
      )}
      <div className="form-actions">
        <button
          className="button secondary"
          disabled={submitting}
          onClick={onClose}
        >
          Cancel
        </button>
        {referenced ? (
          <button className="button primary" onClick={() => onEdit(record)}>
            Edit & deactivate
          </button>
        ) : (
          <button
            className="button danger"
            disabled={submitting || versionConflict}
            onClick={confirmDeletion}
          >
            {submitting && <LoaderCircle size={16} className="spin" />}
            {submitting ? "Deleting…" : "Delete " + entityName}
          </button>
        )}
      </div>
    </Modal>
  );
}
