import { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  CircleCheck,
  ClipboardCheck,
  LoaderCircle,
  RotateCcw,
} from "lucide-react";
import FormField from "../../shared/components/FormField.jsx";
import Modal from "../../shared/components/Modal.jsx";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import { receiveStock } from "./inventoryApi.js";
import {
  formatBusinessDate,
  formatCurrency,
  nextBusinessDate,
} from "./formatters.js";

export default function ReceivingForm({
  context,
  products,
  suppliers,
  onReceived,
  onViewBatch,
  purchaseOrder,
  onPendingChange,
}) {
  const emptyValues = {
    productId: purchaseOrder?.productId || "",
    supplierId: purchaseOrder?.supplierId || "",
    batchCode: "",
    quantity: "",
    unitCost: "",
    receivedOn: context.businessDate,
    expiresOn: "",
  };
  const [values, setValues] = useState(emptyValues);
  const [error, setError] = useState(null);
  const [intent, setIntent] = useState(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [savedReceipt, setSavedReceipt] = useState(null);
  const requestInProgress = useRef(false);
  useEffect(() => { onPendingChange?.(submitting || uncertain || reviewOpen); }, [submitting, uncertain, reviewOpen, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const product = products.find((item) => item.id === values.productId);
  const supplier = suppliers.find((item) => item.id === values.supplierId);
  const fieldErrors = Object.fromEntries(
    (error?.fieldErrors || []).map((field) => [field.field, field.message]),
  );
  if (error?.code === "DUPLICATE_BATCH") fieldErrors.batchCode = error.message;
  const expiryMinimum = nextBusinessDate(
    values.receivedOn > context.businessDate
      ? values.receivedOn
      : context.businessDate,
  );

  function change(event) {
    setValues((previous) => ({
      ...previous,
      [event.target.name]: event.target.value,
    }));
    setIntent(null);
    setError(null);
  }

  function review(event) {
    event.preventDefault();
    setSavedReceipt(null);
    const quantity = Number(values.quantity);
    const maximum = purchaseOrder?.remainingQuantity ?? 1000000;
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > maximum) {
      setError({
        message: "Check the quantity.",
        fieldErrors: [
          {
            field: "quantity",
            message: `Enter a whole quantity from 1 to ${maximum.toLocaleString("en-IN")}.`,
          },
        ],
      });
      return;
    }
    if (
      values.receivedOn > context.businessDate ||
      values.expiresOn <= context.businessDate ||
      values.expiresOn <= values.receivedOn
    ) {
      setError({
        message:
          "Received date cannot be in the future. Expiry must be after today and after the received date.",
      });
      return;
    }
    setError(null);
    setIntent({
      key: crypto.randomUUID(),
      payload: {
        ...values,
        quantity,
        batchCode: values.batchCode.trim(),
        unitCost: values.unitCost.trim(),
        ...(purchaseOrder ? { purchaseOrderId: purchaseOrder.id } : {}),
      },
    });
    setReviewOpen(true);
  }

  function closeReview() {
    setReviewOpen(false);
    if (!uncertain) setIntent(null);
  }

  async function confirm() {
    if (requestInProgress.current || !intent) return;
    requestInProgress.current = true;
    setSubmitting(true);
    setError(null);
    try {
      const receipt = await receiveStock(intent.payload, intent.key);
      setSavedReceipt({ ...receipt, productName: product?.name });
      setValues({ ...emptyValues });
      setIntent(null);
      setUncertain(false);
      setReviewOpen(false);
      onReceived(receipt);
    } catch (failure) {
      setError(failure);
      // An unconfirmed network outcome must reuse the same key and frozen payload.
      setUncertain(
        !failure.status ||
          failure.status >= 500 ||
          failure.code === "INVALID_RESPONSE",
      );
    } finally {
      setSubmitting(false);
      requestInProgress.current = false;
    }
  }

  const activeProducts = products.filter((item) => item.active);
  const activeSuppliers = suppliers.filter((item) => item.active);

  return (
    <section
      className="receiving-form-panel catalog-panel"
      aria-labelledby="delivery-heading"
    >
      <div className="panel-heading">
        <div className="panel-title">
          <ClipboardCheck size={19} />
          <h2 id="delivery-heading">Delivery details</h2>
        </div>
        <span className="store-timezone">{context.timezone}</span>
      </div>
      {purchaseOrder && <div className="fl-receiving-order-context"><strong>Receiving against {purchaseOrder.reference}</strong><span>{purchaseOrder.orderedQuantity} ordered · {purchaseOrder.receivedQuantity} received · {purchaseOrder.remainingQuantity} {purchaseOrder.unit} remaining</span></div>}
      {savedReceipt && (
        <div className="success-notice" role="status">
          <CircleCheck size={21} />
          <div>
            <strong>Stock received successfully</strong>
            <p>
              {savedReceipt.quantity} units of {savedReceipt.productName} saved
              as batch {savedReceipt.batchCode}.
            </p>
            <button
              type="button"
              className="text-button"
              onClick={() => onViewBatch(savedReceipt.batchId)}
            >
              View batch & history
            </button>
          </div>
        </div>
      )}
      {!activeProducts.length || !activeSuppliers.length ? (
        <div className="empty-receiving">
          <h3>Your catalog needs a product and a supplier</h3>
          <p>
            Add an active product and an active supplier from their catalog
            screens, then return here.
          </p>
        </div>
      ) : (
        <form className="receiving-form" onSubmit={review}>
          {error && !reviewOpen && (
            <div className="error-notice" role="alert">
              {error.message}
            </div>
          )}
          {uncertain && !reviewOpen && (
            <div className="error-notice">
              <p>
                The outcome is unconfirmed. Keep these details and retry the
                same submission.
              </p>
              <button
                type="button"
                className="button secondary"
                onClick={() => setReviewOpen(true)}
              >
                <RotateCcw size={15} />
                Retry submission
              </button>
            </div>
          )}
          <fieldset disabled={submitting || uncertain}>
            <div className="receipt-fields">
              <div className="fl-receiving-step">1 <span>Identify the delivery</span></div>
              <div className="form-field">
                <label htmlFor="receipt-product">Product</label>
                <div className="select-wrap">
                  <select
                    id="receipt-product"
                    name="productId"
                    required
                    value={values.productId}
                    disabled={!!purchaseOrder}
                    onChange={change}
                  >
                    <option value="">Choose a product</option>
                    {activeProducts.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} · {item.sku}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </div>
              </div>
              <div className="form-field">
                <label htmlFor="receipt-supplier">Supplier</label>
                <div className="select-wrap">
                  <select
                    id="receipt-supplier"
                    name="supplierId"
                    required
                    value={values.supplierId}
                    disabled={!!purchaseOrder}
                    onChange={change}
                  >
                    <option value="">Choose a supplier</option>
                    {activeSuppliers.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={14} />
                </div>
              </div>
              {product && <div className="fl-receiving-selected-product"><ProductImage src={product.imageUrl} name={product.name} size={64} /><div><strong>{product.name}</strong><small>{product.sku} · {product.unit}</small></div></div>}
              <div className="fl-receiving-step">2 <span>Count and identify the batch</span></div>
              <FormField
                label="Batch code"
                name="batchCode"
                required
                maxLength={80}
                placeholder="e.g. MILK-A-DEC"
                value={values.batchCode}
                onChange={change}
                error={fieldErrors.batchCode}
              />
              <FormField
                label={product ? "Quantity actually received (" + product.unit + ")" : "Quantity actually received"}
                name="quantity"
                type="number"
                min="1"
                max={purchaseOrder?.remainingQuantity ?? 1000000}
                step="1"
                required
                placeholder="Whole units"
                value={values.quantity}
                onChange={change}
                error={fieldErrors.quantity}
              />
              <FormField
                label="Purchase cost per unit (INR)"
                name="unitCost"
                inputMode="decimal"
                required
                pattern="[0-9]{1,12}(\.[0-9]{1,2})?"
                placeholder="0.00"
                value={values.unitCost}
                onChange={change}
                error={fieldErrors.unitCost}
              />
              <div className="receipt-cost-note">
                <span>Purchase cost per unit</span>
                <p>
                  Use the delivery cost. Free stock can have a cost of ₹0.00.
                </p>
              </div>
              <div className="fl-receiving-step">3 <span>Check delivery dates</span></div>
              <FormField
                label="Received date"
                name="receivedOn"
                type="date"
                required
                max={context.businessDate}
                value={values.receivedOn}
                onChange={change}
                error={fieldErrors.receivedOn}
              />
              <FormField
                label="Expiry date"
                name="expiresOn"
                type="date"
                required
                min={expiryMinimum}
                value={values.expiresOn}
                onChange={change}
                error={fieldErrors.expiresOn}
              />
            </div>
          </fieldset>
          <div className="receiving-footer">
            <p>
              Enter only the quantity physically received. Receiving 60 and selling 50 leaves 10 in inventory.
            </p>
            <button
              className="button primary"
              disabled={uncertain || submitting}
            >
              Review receipt
            </button>
          </div>
        </form>
      )}
      {reviewOpen && intent && (
        <Modal
          title="Confirm stock receipt"
          description="Check the delivery before it is added to inventory."
          busy={submitting}
          onClose={closeReview}
        >
          {error && (
            <div className="error-notice" role="alert">
              {error.message}
              {uncertain && (
                <p>Retrying keeps the same request key and delivery details.</p>
              )}
            </div>
          )}
          <div className="fl-receiving-review-product"><ProductImage name={product?.name || 'Product'} size={64} /><strong>{product?.name}</strong></div>
          <dl className="detail-list receipt-review">
            {purchaseOrder && <div><dt>Purchase order</dt><dd>{purchaseOrder.reference}</dd></div>}
            <div>
              <dt>Product</dt>
              <dd>{product?.name}</dd>
            </div>
            <div>
              <dt>Supplier</dt>
              <dd>{supplier?.name}</dd>
            </div>
            <div>
              <dt>Batch code</dt>
              <dd>{intent.payload.batchCode}</dd>
            </div>
            <div>
              <dt>Quantity received</dt>
              <dd>
                {intent.payload.quantity} {product?.unit}
              </dd>
            </div>
            <div>
              <dt>Unit cost</dt>
              <dd>{formatCurrency(intent.payload.unitCost)}</dd>
            </div>
            <div>
              <dt>Received</dt>
              <dd>{formatBusinessDate(intent.payload.receivedOn)}</dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{formatBusinessDate(intent.payload.expiresOn)}</dd>
            </div>
            <div>
              <dt>Recorded as</dt>
              <dd>{context.actorLabel}</dd>
            </div>
          </dl>
          <div className="form-actions">
            <button
              type="button"
              className="button secondary"
              disabled={submitting || uncertain}
              onClick={closeReview}
            >
              Back to form
            </button>
            <button
              type="button"
              className="button primary"
              disabled={submitting}
              onClick={confirm}
            >
              {submitting && <LoaderCircle size={16} className="spin" />}
              {submitting
                ? "Saving…"
                : uncertain
                  ? "Retry same receipt"
                  : "Confirm receipt"}
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}
