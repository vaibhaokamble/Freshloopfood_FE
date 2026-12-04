import { useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import FormField from "../../shared/components/FormField.jsx";
import { createProduct, updateProduct } from "./productApi.js";

export default function ProductForm({
  product,
  onClose,
  onSuccess,
  onConflict,
}) {
  const editing = !!product;
  const [values, setValues] = useState({
    sku: product?.sku || "",
    name: product?.name || "",
    unit: product?.unit || "",
    sellingPrice: product?.sellingPrice || "",
    active: product?.active ?? true,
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
      [event.target.name]:
        event.target.type === "checkbox"
          ? event.target.checked
          : event.target.value,
    }));
  }
  async function submit(event) {
    event.preventDefault();
    if (requestInProgress.current || error?.code === "VERSION_CONFLICT") return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const productDetails = {
        name: values.name.trim(),
        unit: values.unit.trim(),
        sellingPrice: values.sellingPrice.trim(),
      };
      const savedProduct = editing
        ? await updateProduct(product.id, {
            ...productDetails,
            active: values.active,
            version: product.version,
          })
        : await createProduct({ ...productDetails, sku: values.sku.trim() });
      onSuccess(savedProduct);
    } catch (failure) {
      setError(failure);
      setSubmitting(false);
      if (failure.code === "VERSION_CONFLICT") onConflict?.();
    } finally {
      requestInProgress.current = false;
    }
  }
  return (
    <Modal
      title={editing ? "Edit product" : "Add a product"}
      description={
        editing
          ? "Update catalog details while preserving existing stock history."
          : "Give your product a clear name, a unique SKU and a selling price."
      }
      onClose={onClose}
      busy={submitting}
    >
      <form onSubmit={submit}>
        {error && (
          <div className="error-notice" role="alert">
            {error.message}
            {error.code === "VERSION_CONFLICT" && (
              <p>
                The catalog has been refreshed. Close this form and reopen the
                product to review its latest details.
              </p>
            )}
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
            readOnly={editing}
            value={values.sku}
            onChange={change}
            error={fieldErrors.sku}
          />
          <p className="field-help">
            {editing
              ? "SKU is fixed after creation."
              : "A unique reference for this product. Saved in uppercase."}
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
            readOnly={editing && !!product.observationStartDate}
            value={values.unit}
            onChange={change}
            error={fieldErrors.unit}
          />
          {editing && product.observationStartDate && (
            <p className="field-help">
              Unit is fixed after the first stock receipt so saved quantities
              keep their meaning.
            </p>
          )}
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
        {editing && (
          <div className="status-setting">
            <label className="checkbox-label">
              <input
                name="active"
                type="checkbox"
                checked={values.active}
                onChange={change}
              />
              Active product
            </label>
            <p>
              {values.active
                ? "Available for receiving and future sales."
                : "Existing stock history stays visible. New receipts and future sales are stopped until reactivated."}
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
                : "Create product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
