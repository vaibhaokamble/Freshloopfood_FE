import { useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import BatchDetail from "../inventory/BatchDetail.jsx";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import { formatBusinessDate, formatCurrency } from "../inventory/formatters.js";
import { downloadCsv, toCsv } from "./purchaseOrderCsv.js";

const statusLabels = { OPEN: "Awaiting delivery", PARTIALLY_RECEIVED: "Partly received", RECEIVED: "Fully received", CANCELLED: "Cancelled" };
const auditLabels = { CREATE_PURCHASE_ORDER: "Order created", CANCEL_PURCHASE_ORDER: "Remaining quantity cancelled" };

export default function PurchaseOrderDetail({ orderId, onClose, onChanged }) {
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [batchId, setBatchId] = useState(null);
  const { data, loading, error } = useCatalog(`purchase-orders/${orderId}/deliveries`, { page, size: 5 }, revision);
  const { data: auditData, loading: auditLoading, error: auditError } = useCatalog(`purchase-orders/${orderId}/audit`, { page: 0, size: 10 }, revision);
  const order = data?.order;
  function exportOrder() {
    const deliveryRows = (data?.items || []).map(delivery => ["Delivery", delivery.receiptId, delivery.batchCode, delivery.quantity, order.unit,
      delivery.totalCost, delivery.unitCost, delivery.receivedOn, delivery.expiresOn, delivery.actorLabel]);
    const auditRows = (auditData?.items || []).map(event => ["Activity", event.id, auditLabels[event.action] || event.action, "", "", "", "", "", "", event.actorLabel, event.createdAt]);
    downloadCsv(`freshloop-${order.reference}.csv`, toCsv(["Record type", "ID", "Description / batch", "Quantity", "Unit", "Total cost", "Unit cost", "Received on", "Expires on", "Actor", "Recorded at"], [...deliveryRows, ...auditRows]));
  }

  if (batchId) return <BatchDetail batchId={batchId} parentLabel={order?.reference || "Order details"} onClose={() => { setBatchId(null); setRevision(v => v + 1); }}
    onChanged={() => { setRevision(v => v + 1); onChanged?.(); }} />;

  return <Modal parentLabel="Purchase orders" title={order?.reference || "Order details"}
    description="Delivery quantities and costs are original receipt records. Open a batch to review its current stock."
    onClose={onClose}>
    <div className="purchase-order-detail">
      {loading ? <p role="status">Loading order and deliveries…</p> : error ? <div className="error-notice" role="alert">
        <p>{error.message}</p><button type="button" className="text-button" onClick={() => setRevision(v => v + 1)}>Try again</button>
      </div> : order && <>
        <div className="fl-purchasing-detail-product"><ProductImage name={order.productName} size={80} /><div><strong>{order.productName}</strong><small>{order.sku} · {order.unit} · {order.supplierName}</small></div></div>
        <div className="purchase-order-detail-actions"><button type="button" className="button secondary" onClick={exportOrder} disabled={auditLoading}>Export order CSV</button></div>
        <dl className="detail-list">
          <div><dt>Order reference</dt><dd>{order.reference}</dd></div>
          <div><dt>Product</dt><dd>{order.productName} · {order.sku}</dd></div>
          <div><dt>Supplier</dt><dd>{order.supplierName}</dd></div>
          <div><dt>Status</dt><dd>{statusLabels[order.status] || order.status}</dd></div>
        </dl>
        <dl className="purchase-order-totals">
          <div><dt>Ordered</dt><dd>{order.orderedQuantity} <span>{order.unit}</span></dd></div>
          <div><dt>Received</dt><dd>{order.receivedQuantity} <span>{order.unit}</span></dd></div>
          <div><dt>Cancelled</dt><dd>{order.cancelledQuantity} <span>{order.unit}</span></dd></div>
          <div><dt>Remaining</dt><dd>{order.remainingQuantity} <span>{order.unit}</span></dd></div>
        </dl>
        <div className="purchase-order-progress" aria-label={`${Math.round((Number(order.receivedQuantity) / Math.max(1, Number(order.orderedQuantity))) * 100)} percent of order received`}>
          <div className="purchase-order-progress-heading"><strong>Delivery progress</strong><span>{Math.round((Number(order.receivedQuantity) / Math.max(1, Number(order.orderedQuantity))) * 100)}% received</span></div>
          <progress max="100" value={Math.min(100, Math.round((Number(order.receivedQuantity) / Math.max(1, Number(order.orderedQuantity))) * 100))} />
        </div>
        {order.status === "CANCELLED" && <section className="purchase-order-cancellation-detail" aria-label="Cancellation details">
          <h3>Cancellation</h3>
          <p>{order.cancellationReason}</p>
          <p className="field-help">{order.cancelledByLabel} · {new Date(order.cancelledAt).toLocaleString("en-IN")}</p>
        </section>}
        <section className="purchase-order-activity" aria-label="Order activity">
          <div className="purchase-order-delivery-heading"><h3>Order activity</h3>
            <button type="button" className="text-button" onClick={() => setRevision(v => v + 1)}>Refresh</button></div>
          {auditLoading ? <p className="field-help">Loading activity…</p> : auditError ? <p className="field-help">Activity is unavailable right now.</p> : !auditData?.items.length ? <p className="field-help">No activity recorded.</p> : <ol className="purchase-order-activity-list">
            {auditData.items.map((event) => <li key={event.id}><strong>{auditLabels[event.action] || event.action}</strong><span>{event.actorLabel} · {new Date(event.createdAt).toLocaleString("en-IN")}</span></li>)}
          </ol>}
        </section>
        <section aria-label="Delivery history">
          <div className="purchase-order-delivery-heading"><h3>Delivery history</h3>
            <button type="button" className="text-button" onClick={() => setRevision(v => v + 1)}>Refresh</button></div>
          <p className="field-help">{data.totalElements} {data.totalElements === 1 ? "delivery" : "deliveries"} recorded</p>
          {!data.items.length ? <p>No deliveries have been received against this order.</p> : <>
            <ol className="purchase-order-deliveries">
              {data.items.map(delivery => <li key={delivery.receiptId}>
                <div className="purchase-order-delivery-heading"><strong>{delivery.batchCode}</strong>
                  <button type="button" className="button secondary" onClick={() => setBatchId(delivery.batchId)}
                    aria-label={`View batch ${delivery.batchCode}`}>View batch</button></div>
                <dl className="purchase-order-delivery-facts">
                  <div><dt>Quantity received</dt><dd>{delivery.quantity} {order.unit}</dd></div>
                  <div><dt>Delivery cost</dt><dd>{formatCurrency(delivery.totalCost)}</dd></div>
                  <div><dt>Cost per unit</dt><dd>{formatCurrency(delivery.unitCost)}</dd></div>
                  <div><dt>Received date</dt><dd>{formatBusinessDate(delivery.receivedOn)}</dd></div>
                  <div><dt>Expiry date</dt><dd>{formatBusinessDate(delivery.expiresOn)}</dd></div>
                </dl>
                <p className="field-help">Recorded by {delivery.actorLabel} · {new Date(delivery.createdAt).toLocaleString("en-IN")}</p>
              </li>)}
            </ol>
            {data.totalPages > 1 && <div className="pagination">
              <button type="button" className="button secondary" disabled={page === 0} onClick={() => setPage(v => v - 1)}>Previous</button>
              <span>Page {data.page + 1} of {data.totalPages}</span>
              <button type="button" className="button secondary" disabled={page + 1 >= data.totalPages} onClick={() => setPage(v => v + 1)}>Next</button>
            </div>}
          </>}
        </section>
      </>}
    </div>
  </Modal>;
}
