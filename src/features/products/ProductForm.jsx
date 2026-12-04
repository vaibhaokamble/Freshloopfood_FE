import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import FormField from "../../shared/components/FormField.jsx";
import { createProduct } from "./productApi.js";

export default function ProductForm({ onClose, onSuccess }) {
  const [values, setValues] = useState({
    sku: "",
    name: "",
    unit: "",
    sellingPrice: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const requestInProgress = useRef(false);
  const fieldErrors = Object.fromEntries(
    (error?.fieldErrors || []).map((field) => [field.field, field.message]),
  );
  if (error?.code === "DUPLICATE_SKU")
    fieldErrors.sku = "This SKU already exists. Use a different SKU.";
  function change(event) {
    setValues((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (requestInProgress.current) return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const product = await createProduct({
        ...values,
        sellingPrice: values.sellingPrice.trim(),
      });
      onSuccess(product);
    } catch (failure) {
      setError(failure);
      setSubmitting(false);
    } finally {
      requestInProgress.current = false;
    }
  }
  return (
    <Modal
      title="Add a product"
      description="Give your product a clear name, a unique SKU and a selling price."
      onClose={onClose}
      busy={submitting}
    >
      <form onSubmit={submit}>
        {error && (
          <div className="error-notice" role="alert">
            {error.message}
          </div>
        )}
        <div className="form-section">
          <span className="section-label">Product information</span>
          <FormField
            label="Product name"
            name="name"
            placeholder="e.g. Milk 500 ml"
            autoFocus
            required
            maxLength={120}
            value={values.name}
            onChange={change}
            error={fieldErrors.name}
          />
          <FormField
            label="SKU"
            name="sku"
            placeholder="e.g. MILK-500"
            required
            maxLength={40}
            value={values.sku}
            onChange={change}
            error={fieldErrors.sku}
          />
          <p className="field-help">
            A unique reference for this product. Saved in uppercase.
          </p>
        </div>
        <div className="form-section">
          <span className="section-label">Unit & pricing</span>
          <FormField
            label="Unit"
            name="unit"
            placeholder="e.g. packet, bottle, loaf"
            required
            maxLength={30}
            value={values.unit}
            onChange={change}
            error={fieldErrors.unit}
          />
          <FormField
            label="Selling price (INR)"
            name="sellingPrice"
            placeholder="0.00"
            required
            inputMode="decimal"
            pattern="[0-9]{1,12}(\.[0-9]{1,2})?"
            value={values.sellingPrice}
            onChange={change}
            error={fieldErrors.sellingPrice}
          />
          <p className="field-help">
            Enter a positive price with up to two decimal places.
          </p>
        </div>
        <div className="form-actions">
          <button
            type="button"
            className="button secondary"
            onClick={onClose}
            disabled={submitting}
          >
            Cancel
          </button>
          <button className="button primary" disabled={submitting}>
            {submitting && <LoaderCircle className="spin" size={17} />}
            {submitting ? "Saving…" : "Create product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
