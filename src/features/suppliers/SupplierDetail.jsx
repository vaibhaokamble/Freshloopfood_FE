import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { apiRequest } from "../../shared/api/httpClient.js";

export default function SupplierDetail({
  supplierId,
  onClose,
  onEdit,
  onDelete,
}) {
  const [supplier, setSupplier] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/suppliers/" + supplierId, { signal: controller.signal })
      .then(setSupplier)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [supplierId]);
  return (
    <Modal
      parentLabel="Suppliers"
      title={supplier?.name || "Supplier details"}
      description="Saved delivery partner information from your directory."
      onClose={onClose}
    >
      {error ? (
        <div className="error-notice" role="alert">
          {error.message}
        </div>
      ) : !supplier ? (
        <p role="status">Loading supplier…</p>
      ) : (
        <>
          <dl className="detail-list">
            <div>
              <dt>Contact name</dt>
              <dd>{supplier.contactName || "Not provided"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{supplier.email || "Not provided"}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{supplier.phone || "Not provided"}</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd>{supplier.active ? "Active" : "Inactive"}</dd>
            </div>
          </dl>
          {onEdit && <div className="form-actions">
            <button
              className="button secondary danger-text"
              onClick={() => onDelete(supplier)}
            >
              Delete supplier
            </button>
            <button className="button primary" onClick={() => onEdit(supplier)}>
              Edit supplier
            </button>
          </div>}
        </>
      )}
    </Modal>
  );
}
