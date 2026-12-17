import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import FormField from "../../shared/components/FormField.jsx";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import { StatusBadge } from '../../shared/components/data-display/RetailComponents.jsx';
import { getBatch, getReceivingContext, loadCatalogOptions } from "../inventory/inventoryApi.js";
import ReceivingForm from "../inventory/ReceivingForm.jsx";
import BatchDetail from "../inventory/BatchDetail.jsx";
import { createPurchaseOrder, getPurchaseOrder } from "./purchaseOrderApi.js";
import { findDraftProduct } from "./purchaseOrderDraft.js";
import CancelPurchaseOrderDialog from "./CancelPurchaseOrderDialog.jsx";
import PurchaseOrderDetail from "./PurchaseOrderDetail.jsx";
import { downloadCsv, filterOrdersByCreatedDate, toCsv } from "./purchaseOrderCsv.js";
import "./purchasing.css";

const statusLabels = { OPEN: "Awaiting delivery", PARTIALLY_RECEIVED: "Partly received", RECEIVED: "Fully received", CANCELLED: "Cancelled" };

export default function PurchaseOrdersPage({ draft, onDraftConsumed, onPendingChange }) {
  const [catalog, setCatalog] = useState(null);
  const [catalogError, setCatalogError] = useState(null);
  const [reload, setReload] = useState(0);
  const [revision, setRevision] = useState(0);
  const [page, setPage] = useState(0);
  const [openOnly, setOpenOnly] = useState(false);
  const [supplierFilter, setSupplierFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");
  const [selected, setSelected] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [detailOrderId, setDetailOrderId] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState("");
  const [batchId, setBatchId] = useState(null);
  const [pending, setPending] = useState(false);
  const [draftProduct, setDraftProduct] = useState(null);
  const [draftLoading, setDraftLoading] = useState(Boolean(draft?.batchId));
  const [exporting, setExporting] = useState(false);
  const [exportPreview, setExportPreview] = useState(null);
  useEffect(() => { onPendingChange?.(pending); }, [pending, onPendingChange]);
  const orders = useCatalog("purchase-orders", { page, size: 20, openOnly, supplierId: supplierFilter, status: statusFilter }, revision);
  useEffect(() => {
    const controller = new AbortController();
    setCatalogError(null);
    Promise.all([getReceivingContext(controller.signal), loadCatalogOptions("products", controller.signal), loadCatalogOptions("suppliers", controller.signal)])
      .then(([context, products, suppliers]) => {
        if (!controller.signal.aborted) setCatalog({ context, products, suppliers });
      }).catch(failure => { if (!controller.signal.aborted) setCatalogError(failure); });
    return () => controller.abort();
  }, [reload]);

  useEffect(() => {
    if (!draft?.batchId) {
      setDraftProduct(null);
      setDraftLoading(false);
      return;
    }
    if (!catalog) {
      setDraftLoading(true);
      return;
    }
    const controller = new AbortController();
    setDraftLoading(true);
    Promise.all([
      getBatch(draft.batchId, controller.signal),
      loadCatalogOptions("purchase-orders", controller.signal, { openOnly: true }),
    ])
      .then(([batch, openOrders]) => {
        if (!controller.signal.aborted) setDraftProduct(findDraftProduct(catalog.products, catalog.suppliers, batch, openOrders));
      })
      .catch((failure) => {
        if (!controller.signal.aborted) {
          setDraftProduct(null);
          setError(failure);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDraftLoading(false);
      });
    return () => controller.abort();
  }, [catalog, draft]);

  async function openOrder(id, action = "receive") {
    setOpening(true); setError(null);
    try {
      const order = await getPurchaseOrder(id);
      if (order.status === "CANCELLED" || order.remainingQuantity === 0) {
        setCancelling(null);
        setNotice(`${order.reference} is ${order.status === "CANCELLED" ? "cancelled" : "already fully received"}.`);
        setRevision(v => v + 1);
      } else {
        if (action === "cancel") setCancelling(order); else setSelected(order);
        setNotice("");
      }
    }
    catch (failure) { setError(failure); }
    finally { setOpening(false); }
  }

  if (catalogError) return <div className="catalog-panel table-state" role="alert">
    <p>{catalogError.message}</p><button className="button secondary" onClick={() => setReload(v => v + 1)}>Try again</button>
  </div>;
  if (!catalog) return <p role="status">Loading products, suppliers and store date…</p>;
  const draftedCatalogProduct = draftProduct && catalog.products.find((product) => product.id === draftProduct.productId);
  async function exportAllOrders() {
    if (invalidExportRange || exporting) return;
    setExporting(true);
    const controller = new AbortController();
    try {
      const allOrders = await loadCatalogOptions("purchase-orders", controller.signal, { openOnly, supplierId: supplierFilter, status: statusFilter });
      const rows = filterOrdersByCreatedDate(allOrders, exportFrom, exportTo).map(order => [order.reference, order.supplierName, order.productName, order.unit,
        order.orderedQuantity, order.receivedQuantity, order.cancelledQuantity ?? 0, order.remainingQuantity, statusLabels[order.status] || order.status]);
      const filename = `freshloop-purchase-orders${exportFrom || exportTo ? `-${exportFrom || "start"}-${exportTo || "end"}` : ""}.csv`;
      setExportPreview({
        filename,
        csv: toCsv(["Reference", "Supplier", "Product", "Unit", "Ordered", "Received", "Cancelled", "Remaining", "Status"], rows),
        count: rows.length,
        ordered: rows.reduce((total, row) => total + Number(row[4]), 0),
        received: rows.reduce((total, row) => total + Number(row[5]), 0),
        remaining: rows.reduce((total, row) => total + Number(row[7]), 0),
      });
    } catch (failure) {
      setError(failure);
    } finally {
      controller.abort();
      setExporting(false);
    }
  }
  const invalidExportRange = exportFrom && exportTo && exportFrom > exportTo;
  function confirmExport() {
    if (!exportPreview) return;
    downloadCsv(exportPreview.filename, exportPreview.csv);
    setExportPreview(null);
  }

  return <div className="purchase-orders-page fl-purchasing">
    <header className="fl-purchasing-intro"><span className="fl-eyebrow">PURCHASING WORKSPACE</span><h1>Orders and deliveries, together.</h1><p>Create an order, then track what has arrived and what remains.</p></header>
    {notice && <div className="success-notice" role="status">{notice}</div>}
    {error && <div className="error-notice" role="alert">{error.message}</div>}
    {draft?.batchId && <div className="success-notice purchase-order-draft-notice" role="status">
      {draftLoading ? <span>Loading the low-stock product…</span> : draftProduct ? <>
        <strong>Draft order ready{draftedCatalogProduct ? ` · ${draftedCatalogProduct.name}` : ""}</strong>
        <span>{draftProduct.outstandingQuantity} {draftProduct.unit} already ordered · <b>{draftProduct.quantity} {draftProduct.unit}</b> suggested now</span>
        <small>Review the supplier and quantity before submitting. The fields remain editable.</small>
      </> : <span>The low-stock product is unavailable. You can start a normal purchase order instead.</span>}
      {!draftLoading && <button type="button" className="text-button" onClick={onDraftConsumed}>
        Start a different order
      </button>}
    </div>}
    {exportPreview && <section className="catalog-panel purchase-order-export-preview" aria-labelledby="purchase-order-export-heading">
      <div className="panel-heading"><div><span className="eyebrow">EXPORT READY</span><h2 id="purchase-order-export-heading">Review CSV export</h2></div></div>
      <p>Confirm the file contents before downloading <strong>{exportPreview.filename}</strong>.</p>
      <dl className="purchase-order-export-summary">
        <div><dt>Orders</dt><dd>{exportPreview.count}</dd></div>
        <div><dt>Ordered</dt><dd>{exportPreview.ordered}</dd></div>
        <div><dt>Received</dt><dd>{exportPreview.received}</dd></div>
        <div><dt>Remaining</dt><dd>{exportPreview.remaining}</dd></div>
      </dl>
      <div className="receiving-footer"><button type="button" className="button secondary" onClick={() => setExportPreview(null)}>Cancel</button>
        <button type="button" className="button primary" onClick={confirmExport}>Download CSV</button></div>
    </section>}
    {selected ? <>
      <div className="purchase-order-summary">
        <h2>Receive against {selected.reference}</h2>
        <p>{selected.orderedQuantity} ordered · {selected.receivedQuantity} received · <strong>{selected.remainingQuantity} {selected.unit} remaining</strong></p>
        <p>Record one batch per delivery. The server checks the remaining quantity again when saving.</p>
        <button type="button" className="button secondary" disabled={pending} onClick={() => setSelected(null)}>Back to orders</button>
      </div>
      <ReceivingForm key={selected.id} context={catalog.context} products={catalog.products} suppliers={catalog.suppliers}
        purchaseOrder={selected} onPendingChange={setPending} onViewBatch={setBatchId}
        onReceived={() => {
          setSelected(null); setRevision(v => v + 1);
          setNotice(`Delivery saved against ${selected.reference}. Order totals have been refreshed.`);
        }} />
    </> : <PurchaseOrderForm
      key={draftProduct ? `draft-${draftProduct.productId}` : "standard"}
      catalog={catalog}
      disabled={opening || !!cancelling || !!detailOrderId || draftLoading}
      initialProductId={draftProduct?.productId}
      initialSupplierId={draftProduct?.supplierId}
      initialQuantity={draftProduct?.quantity}
      onPendingChange={setPending}
      onCreated={order => {
        onDraftConsumed?.();
        setNotice(`${order.reference} created. No stock has been added yet.`); setPage(0); setRevision(v => v + 1);
      }}
    />}
    <section className="catalog-panel" aria-label="Purchase order history">
      <div className="panel-heading purchase-order-history-heading">
        <h2>Purchase orders {orders.data && <small>· {orders.data.totalElements} matching</small>}</h2>
        <div className="purchase-order-actions">
        <label className="purchase-order-filter"><input type="checkbox" checked={openOnly} onChange={event => {
          setOpenOnly(event.target.checked); setPage(0);
        }} /> Awaiting deliveries only</label>
        <label className="purchase-order-filter">Supplier
          <select value={supplierFilter} onChange={event => { setSupplierFilter(event.target.value); setPage(0); }}>
            <option value="">All suppliers</option>{catalog.suppliers.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </label>
        <label className="purchase-order-filter">Status
          <select value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(0); }}>
            <option value="">All statuses</option>
            <option value="OPEN">Awaiting delivery</option>
            <option value="PARTIALLY_RECEIVED">Partly received</option>
            <option value="RECEIVED">Fully received</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </label>
        {(supplierFilter || statusFilter || openOnly) && <button type="button" className="text-button" onClick={() => {
          setSupplierFilter(""); setStatusFilter(""); setOpenOnly(false); setPage(0);
        }}>Clear filters</button>}
        <label className="purchase-order-filter export-date-filter">Created from
          <input type="date" value={exportFrom} onChange={event => setExportFrom(event.target.value)} aria-invalid={invalidExportRange || undefined} />
        </label>
        <label className="purchase-order-filter export-date-filter">Created to
          <input type="date" value={exportTo} onChange={event => setExportTo(event.target.value)} aria-invalid={invalidExportRange || undefined} />
        </label>
        <button type="button" className="text-button" disabled={exporting || invalidExportRange} onClick={exportAllOrders}>{exporting ? "Exporting…" : "Export all matching"}</button>
        <button type="button" className="text-button" onClick={() => setRevision(v => v + 1)}>Refresh</button>
        </div>
      </div>
      {orders.loading ? <p className="table-state" role="status">Loading orders…</p> : orders.error ? <div className="error-notice" role="alert">
        {orders.error.message}<button className="text-button" onClick={() => setRevision(v => v + 1)}>Try again</button>
      </div> : !orders.data?.items.length ? <p className="table-state">No purchase orders{openOnly ? " awaiting delivery" : " yet"}.</p> : <>
        <div className="purchase-order-table"><table>
          <thead><tr><th>Reference / supplier</th><th>Product</th><th>Ordered</th><th>Received</th><th>Cancelled</th><th>Remaining</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>{orders.data.items.map(order => <tr key={order.id}>
            <td><button type="button" className="text-button purchase-order-reference" disabled={opening || pending || !!selected || !!cancelling}
              aria-label={`View details for ${order.reference}`} onClick={() => setDetailOrderId(order.id)}>{order.reference}</button><br />{order.supplierName}</td>
            <td><div className="fl-purchasing-product"><ProductImage name={order.productName} size={48} /><span><strong>{order.productName}</strong><small>{order.sku} · {order.unit}</small></span></div></td>
            <td>{order.orderedQuantity}</td><td>{order.receivedQuantity}</td><td>{order.cancelledQuantity ?? 0}</td><td>{order.remainingQuantity}</td>
            <td><StatusBadge tone={order.status === 'RECEIVED' ? 'success' : order.status === 'CANCELLED' ? 'neutral' : order.status === 'PARTIALLY_RECEIVED' ? 'warning' : 'info'}>{statusLabels[order.status]}</StatusBadge><div className="fl-purchasing-progress"><progress max={order.orderedQuantity} value={order.receivedQuantity} aria-label={`${order.receivedQuantity} of ${order.orderedQuantity} ${order.unit} received`} /><small>{order.receivedQuantity} of {order.orderedQuantity} received</small></div>{order.status === "CANCELLED" && <details className="purchase-order-cancellation">
              <summary>Cancellation details</summary><p>{order.cancellationReason}</p>
              <small>{order.cancelledByLabel} · {new Date(order.cancelledAt).toLocaleString("en-IN")}</small>
            </details>}</td>
            <td><div className="purchase-order-row-actions">
              <button type="button" className="text-button" disabled={opening || pending || !!selected || !!cancelling}
                onClick={() => setDetailOrderId(order.id)}>View details</button>
              {order.remainingQuantity > 0 && order.status !== "CANCELLED" && <>
                <button type="button" className="button secondary" disabled={opening || pending || !!selected || !!cancelling}
                  onClick={() => openOrder(order.id)}>Receive delivery</button>
                <button type="button" className="text-button danger-text" disabled={opening || pending || !!selected || !!cancelling}
                  onClick={() => openOrder(order.id, "cancel")}>Cancel remaining</button>
              </>}
            </div></td>
          </tr>)}</tbody>
        </table></div>
        {orders.data.totalPages > 1 && <div className="pagination">
          <button className="button secondary" disabled={page === 0} onClick={() => setPage(v => v - 1)}>Previous</button>
          <span>Page {page + 1} of {orders.data.totalPages}</span>
          <button className="button secondary" disabled={page + 1 >= orders.data.totalPages} onClick={() => setPage(v => v + 1)}>Next</button>
        </div>}
      </>}
    </section>
    {batchId && <BatchDetail batchId={batchId} parentLabel="Purchase orders" onClose={() => setBatchId(null)} onChanged={() => setRevision(v => v + 1)} />}
    {detailOrderId && <PurchaseOrderDetail key={detailOrderId} orderId={detailOrderId} onClose={() => setDetailOrderId(null)}
      onChanged={() => setRevision(v => v + 1)} />}
    {cancelling && <CancelPurchaseOrderDialog key={cancelling.id + "-" + cancelling.version} order={cancelling}
      reloading={opening} reloadError={error}
      onClose={() => setCancelling(null)} onPendingChange={setPending}
      onReload={() => openOrder(cancelling.id, "cancel")}
      onCancelled={order => {
        setCancelling(null); setPage(0); setRevision(v => v + 1);
        setNotice(`${order.reference}: ${order.cancelledQuantity} ${order.unit} cancelled. ${order.receivedQuantity} already received; stock is unchanged.`);
      }} />}
  </div>;
}

function PurchaseOrderForm({ catalog, disabled, initialProductId, initialSupplierId, initialQuantity, onCreated, onPendingChange }) {
  const empty = { reference: "", productId: initialProductId ?? "", supplierId: initialSupplierId ?? "", quantity: initialQuantity ?? "" };
  const [values, setValues] = useState(empty);
  const [attempt, setAttempt] = useState(null);
  const [review, setReview] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [error, setError] = useState(null);
  const inFlight = useRef(false);
  useEffect(() => { onPendingChange?.(submitting || uncertain); }, [submitting, uncertain, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const fields = Object.fromEntries((error?.fieldErrors || []).map(field => [field.field, field.message]));
  if (error?.code === "DUPLICATE_ORDER_REFERENCE") fields.reference = error.message;
  const product = catalog.products.find(item => item.id === values.productId);

  function change(event) {
    setValues(previous => ({ ...previous, [event.target.name]: event.target.value })); setAttempt(null); setError(null);
  }
  function reviewOrder(event) {
    event.preventDefault();
    if (inFlight.current || disabled) return;
    const quantity = Number(values.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 1000000 || !values.reference.trim()) return;
    setError(null);
    setReview({ ...values, reference: values.reference.trim(), quantity });
  }
  async function confirmOrder() {
    if (inFlight.current || disabled || !review) return;
    const intent = attempt || { key: crypto.randomUUID(), payload: review };
    setAttempt(intent); setSubmitting(true); setError(null); inFlight.current = true;
    onPendingChange?.(true);
    try {
      const order = await createPurchaseOrder(intent.payload, intent.key);
      setUncertain(false); setAttempt(null); setReview(null); setValues(empty); onCreated(order);
    } catch (failure) {
      setError(failure); setUncertain(!failure.status || failure.status >= 500 || failure.code === "INVALID_RESPONSE");
    } finally { inFlight.current = false; setSubmitting(false); }
  }
  const reviewProduct = review && catalog.products.find(item => item.id === review.productId);
  const reviewSupplier = review && catalog.suppliers.find(item => item.id === review.supplierId);
  if (review) return <section className="catalog-panel receiving-form-panel" aria-labelledby="purchase-order-review-heading">
    <div className="panel-heading"><h2 id="purchase-order-review-heading">Review purchase order</h2></div>
    <div className="purchase-order-review">
      {error && <div className="error-notice" role="alert">{error.message}{uncertain && <p>The outcome is unconfirmed. Retry this same order before leaving.</p>}</div>}
      <p>Check these details before creating the order. No stock changes until a delivery is received.</p>
      <div className="fl-purchasing-product"><ProductImage name={reviewProduct?.name || 'Product'} size={64} /><strong>{reviewProduct?.name}</strong></div>
      <dl className="detail-list">
        <div><dt>Reference</dt><dd>{review.reference}</dd></div>
        <div><dt>Product</dt><dd>{reviewProduct?.name || review.productId}</dd></div>
        <div><dt>Supplier</dt><dd>{reviewSupplier?.name || review.supplierId}</dd></div>
        <div><dt>Quantity</dt><dd>{review.quantity} {reviewProduct?.unit || "units"}</dd></div>
      </dl>
      <div className="receiving-footer">
        <button type="button" className="button secondary" disabled={submitting} onClick={() => { setReview(null); setError(null); }}>Back to edit</button>
        <button type="button" className="button primary" disabled={disabled || submitting} onClick={confirmOrder}>{submitting ? "Saving…" : uncertain ? "Retry same order" : "Confirm and create order"}</button>
      </div>
    </div>
  </section>;
  return <section className="catalog-panel receiving-form-panel" aria-labelledby="purchase-order-heading">
    <div className="panel-heading"><div><span className="fl-eyebrow">NEW ORDER</span><h2 id="purchase-order-heading">Create purchase order</h2><p>Choose a supplier and product, then review before saving.</p></div></div>
    <form className="receiving-form purchase-order-form" onSubmit={reviewOrder}>
      {error && <div className="error-notice" role="alert">{error.message}
        {uncertain && <p>The outcome is unconfirmed. Retry this same order before leaving.</p>}</div>}
      <fieldset disabled={disabled || submitting || uncertain}><div className="receipt-fields">
        <div className="form-field"><label htmlFor="order-supplier">1 · Supplier</label>
          <div className={"select-wrap" + (fields.supplierId ? " is-invalid" : "")}>
          <select id="order-supplier" name="supplierId" required value={values.supplierId} onChange={change}
            aria-invalid={!!fields.supplierId} aria-describedby={fields.supplierId ? "order-supplier-error" : undefined}>
            <option value="">Choose a supplier</option>{catalog.suppliers.filter(s => s.active).map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select><ChevronDown size={14} aria-hidden="true" /></div>
          {fields.supplierId && <p className="field-error" id="order-supplier-error">{fields.supplierId}</p>}</div>
        <div className="form-field"><label htmlFor="order-product">2 · Product</label>
          <div className={"select-wrap" + (fields.productId ? " is-invalid" : "")}>
          <select id="order-product" name="productId" required value={values.productId} onChange={change}
            disabled={Boolean(initialProductId)}
            aria-invalid={!!fields.productId} aria-describedby={fields.productId ? "order-product-error" : undefined}>
            <option value="">Choose a product</option>{catalog.products.filter(p => p.active).map(p => <option key={p.id} value={p.id}>{p.name} · {p.sku}</option>)}
          </select><ChevronDown size={14} aria-hidden="true" /></div>
          {fields.productId && <p className="field-error" id="order-product-error">{fields.productId}</p>}</div>
        {product && <div className="fl-purchasing-selected-product"><ProductImage src={product.imageUrl} name={product.name} size={64} /><span><strong>{product.name}</strong><small>{product.sku} · {product.unit}</small></span></div>}
        <FormField label={`3 · Quantity ordered${product ? ` (${product.unit})` : ""}`} name="quantity" type="number" required min="1" max="1000000" step="1"
          value={values.quantity} onChange={change} error={fields.quantity} />
        <FormField label="4 · Order reference" name="reference" required maxLength={80} value={values.reference}
          onChange={change} placeholder="e.g. PO-2026-001" error={fields.reference} />
      </div></fieldset>
      <div className="receiving-footer"><p>References are unique and saved in uppercase. Inventory changes only when a delivery is received.</p>
        <button className="button primary" disabled={disabled || submitting}>Review purchase order</button></div>
    </form>
  </section>;
}
