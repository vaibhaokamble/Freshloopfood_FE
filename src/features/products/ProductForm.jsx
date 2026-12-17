import { useEffect, useRef, useState } from "react";
import { LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import FormField from "../../shared/components/FormField.jsx";
import ImageUploader from "../../shared/components/images/ImageUploader.jsx";
import { createProduct, updateProduct, saveProductImage, deleteProductImage } from "./productApi.js";
import { loadCatalogOptions } from "../inventory/inventoryApi.js";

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
    reorderPoint: product?.reorderPoint ?? 0,
    preferredSupplierId: product?.preferredSupplierId || "",
    defaultOrderQuantity: product?.defaultOrderQuantity ?? 1,
    active: product?.active ?? true,
  });
  const [suppliers, setSuppliers] = useState([]);
  const [supplierError, setSupplierError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [image, setImage] = useState(undefined);
  const [savedForRetry, setSavedForRetry] = useState(null);
  const requestInProgress = useRef(false);
  useEffect(() => {
    const controller = new AbortController();
    loadCatalogOptions("suppliers", controller.signal)
      .then(setSuppliers)
      .catch((failure) => {
        if (failure.name !== "AbortError") setSupplierError(failure);
      });
    return () => controller.abort();
  }, []);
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
    let savedProduct;
    try {
      const productDetails = {
        name: values.name.trim(),
        ...(!(editing && product.observationStartDate) ? { unit: values.unit.trim() } : {}),
        sellingPrice: values.sellingPrice.trim(),
        reorderPoint: Number(values.reorderPoint),
        preferredSupplierId: values.preferredSupplierId || null,
        defaultOrderQuantity: Number(values.defaultOrderQuantity),
      };
      savedProduct = savedForRetry || (editing
        ? await updateProduct(product.id, {
            ...productDetails,
            active: values.active,
            version: product.version,
          })
        : await createProduct({ ...productDetails, sku: values.sku.trim() }));
      if (image !== undefined) {
        setSavedForRetry(savedProduct);
        const withImage = image
          ? await saveProductImage(savedProduct.id, image)
          : await deleteProductImage(savedProduct.id);
        onSuccess(withImage);
      } else {
        onSuccess(savedProduct);
      }
    } catch (failure) {
      setError(savedProduct && image !== undefined
        ? { ...failure, message: `Product details were saved, but the photo was not. ${failure.message} Retry the photo upload.` }
        : failure);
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
          <span className="section-label">Basic details</span>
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
        <div className="form-section fl-product-photo-section">
          <span className="section-label">Product image</span>
          <p className="field-help">Add a photo to help identify this product across your catalogue.</p>
          <ImageUploader name={values.name || "Product"} initialUrl={product?.imageUrl || ''} onChange={setImage} />
        </div>
        <div className="form-section">
          <span className="section-label">Units, pricing & stock preferences</span>
          <FormField
            label="Unit of measure"
            name="unit"
            placeholder="e.g. packet, bottle, loaf"
            required
            maxLength={30}
            pattern=".*[\p{L}].*"
            title="Enter a unit such as packet, bottle or kg, not a stock quantity"
            readOnly={editing && !!product.observationStartDate}
            value={values.unit}
            onChange={change}
            error={fieldErrors.unit}
          />
          <p className="field-help">How you count this product: packet, bottle, piece or kg. Add stock in Receive stock.</p>
          {editing && product.observationStartDate && (
            <p className="field-help">
              Unit is fixed after the first stock receipt so saved quantities
              keep their meaning.
            </p>
          )}
          <FormField
            label="Selling price per unit (INR)"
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
          <FormField
            label={`Reorder point (${values.unit || "units"})`}
            name="reorderPoint"
            type="number"
            min="0"
            max="1000000"
            step="1"
            required
            value={values.reorderPoint}
            onChange={change}
            error={fieldErrors.reorderPoint}
          />
          <p className="field-help">Open a Low stock alert when eligible stock reaches this quantity. Use 0 to disable it.</p>
          <div className="form-field">
            <label htmlFor="preferredSupplierId">Preferred supplier <span className="form-field-optional">Optional</span></label>
            <div className="select-wrap">
              <select id="preferredSupplierId" name="preferredSupplierId" value={values.preferredSupplierId}
                onChange={change}>
                <option value="">Choose later when ordering</option>
                {suppliers.filter((supplier) => supplier.active).map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                ))}
              </select>
            </div>
            {supplierError && <p className="field-help">Suppliers could not be loaded. You can save without a preferred supplier.</p>}
          </div>
          <FormField
            label={`Default order quantity (${values.unit || "units"})`}
            name="defaultOrderQuantity"
            type="number"
            min="1"
            max="1000000"
            step="1"
            required
            value={values.defaultOrderQuantity}
            onChange={change}
            error={fieldErrors.defaultOrderQuantity}
          />
          <p className="field-help">Used to prefill purchase orders opened from Low stock alerts. You can edit it before submitting.</p>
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
              : savedForRetry
                ? "Retry photo upload"
                : editing
                ? "Save changes"
                : "Create product"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
