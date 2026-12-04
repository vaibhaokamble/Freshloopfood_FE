import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import FormField from "../../shared/components/FormField.jsx";
import { createSupplier, updateSupplier } from "./supplierApi.js";

export default function SupplierForm({
  supplier,
  onClose,
  onSuccess,
  onConflict,
}) {
  const editing = !!supplier;
  const [values, setValues] = useState({
    name: supplier?.name || "",
    contactName: supplier?.contactName || "",
    email: supplier?.email || "",
    phone: supplier?.phone || "",
    active: supplier?.active ?? true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const requestInProgress = useRef(false);
  const fieldErrors = Object.fromEntries(
    (error?.fieldErrors || []).map((field) => [field.field, field.message]),
  );
  function change(event) {
    const { name, value, type, checked } = event.target;
    setValues((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (requestInProgress.current || error?.code === "VERSION_CONFLICT") return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    const body = {
      name: values.name.trim(),
      contactName: values.contactName.trim() || null,
      email: values.email.trim() || null,
      phone: values.phone.trim() || null,
    };
    try {
      const savedSupplier = editing
        ? await updateSupplier(supplier.id, {
            ...body,
            active: values.active,
            version: supplier.version,
          })
        : await createSupplier(body);
      onSuccess(savedSupplier);
    } catch (failure) {
      setError(failure);
      setSubmitting(false);
      if (failure.code === "VERSION_CONFLICT") onConflict();
    } finally {
      requestInProgress.current = false;
    }
  }
  return (
    <Modal
      title={editing ? "Edit supplier" : "Add a supplier"}
      description="Keep delivery partners and their contact details in one place."
      busy={submitting}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        {error && (
          <div className="error-notice" role="alert">
            {error.message}
            {error.code === "VERSION_CONFLICT" && (
              <p>
                The list has been refreshed. Close this form and reopen the
                supplier to review its latest details.
              </p>
            )}
          </div>
        )}
        <div className="form-section">
          <span className="section-label">Supplier information</span>
          <FormField
            label="Supplier name"
            name="name"
            placeholder="e.g. Sunrise Dairy"
            autoFocus
            required
            maxLength={120}
            value={values.name}
            onChange={change}
            error={fieldErrors.name}
          />
          <FormField
            label="Contact name"
            name="contactName"
            optional
            placeholder="e.g. Anita Sharma"
            maxLength={120}
            value={values.contactName}
            onChange={change}
            error={fieldErrors.contactName}
          />
        </div>
        <div className="form-section">
          <span className="section-label">Contact details</span>
          <FormField
            label="Email address"
            name="email"
            type="email"
            optional
            placeholder="name@example.com"
            maxLength={254}
            value={values.email}
            onChange={change}
            error={fieldErrors.email}
          />
          <FormField
            label="Phone number"
            name="phone"
            type="tel"
            optional
            placeholder="+91"
            maxLength={30}
            value={values.phone}
            onChange={change}
            error={fieldErrors.phone}
          />
        </div>
        {editing && (
          <div className="status-setting">
            <label className="checkbox-label">
              <input
                name="active"
                type="checkbox"
                checked={values.active}
                onChange={change}
              />
              Active supplier
            </label>
            <p>
              {values.active
                ? "Available for future stock receipts."
                : "Inactive suppliers remain in your history. Activate again to use for future receipts."}
            </p>
          </div>
        )}
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button
            className="button primary"
            disabled={submitting || error?.code === "VERSION_CONFLICT"}
          >
            {submitting && <LoaderCircle className="spin" size={17} />}
            {submitting
              ? "Saving…"
              : editing
                ? "Save changes"
                : "Create supplier"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
