import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { apiRequest } from "../../shared/api/httpClient.js";
import { listRecords } from '../../shared/api/httpClient.js';
import { loadCatalogOptions } from '../inventory/inventoryApi.js';
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';

export default function SupplierDetail({
  supplierId,
  onClose,
  onEdit,
  onDelete,
  onNavigate,
}) {
  const [supplier, setSupplier] = useState(null);
  const [error, setError] = useState(null);
  const [related, setRelated] = useState({});
  useEffect(() => {
    const controller = new AbortController();
    apiRequest("/suppliers/" + supplierId, { signal: controller.signal })
      .then(setSupplier)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [supplierId]);
  useEffect(() => {
    const controller = new AbortController();
    setRelated({});
    const tasks = {
      products: () => loadCatalogOptions('products', controller.signal),
      orders: () => listRecords('purchase-orders', { supplierId, page: 0, size: 5 }, controller.signal),
      pending: () => listRecords('purchase-orders', { supplierId, openOnly: true, page: 0, size: 5 }, controller.signal),
    };
    Object.entries(tasks).forEach(([key, task]) => task().then(data => {
      if (!controller.signal.aborted) setRelated(previous => ({ ...previous, [key]: { data } }));
    }).catch(failure => {
      if (!controller.signal.aborted) setRelated(previous => ({ ...previous, [key]: { error: failure.message } }));
    }));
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
          <div className="fl-supplier-related"><h3>Products supplied</h3>
            {related.products?.error ? <p role="alert">Couldn’t load products. {related.products.error}</p> : !related.products ? <p role="status">Loading products…</p> : <><p className="field-help">Products with this supplier selected as preferred.</p>{!related.products.data.some(product => product.preferredSupplierId === supplierId) ? <p>No preferred products linked yet.</p> : <ul>{related.products.data.filter(product => product.preferredSupplierId === supplierId).slice(0, 5).map(product => <li key={product.id}><ProductImage src={product.imageUrl} name={product.name} size={32} /><span>{product.name} · {product.unit}</span></li>)}</ul>}</>}
            <h3>Pending deliveries</h3>
            {related.pending?.error ? <p role="alert">Couldn’t load pending orders. {related.pending.error}</p> : !related.pending ? <p role="status">Loading pending orders…</p> : !related.pending.data.items.length ? <p>No deliveries pending.</p> : <ul>{related.pending.data.items.map(order => <li key={order.id}><span>{order.reference} · {order.productName} · {order.remainingQuantity} {order.unit} remaining</span></li>)}</ul>}
            <h3>Recent purchase orders</h3>
            {related.orders?.error ? <p role="alert">Couldn’t load purchase history. {related.orders.error}</p> : !related.orders ? <p role="status">Loading purchase history…</p> : !related.orders.data.items.length ? <p>No purchase orders yet.</p> : <ul>{related.orders.data.items.map(order => <li key={order.id}><span>{order.reference} · {order.productName} · {order.status.replaceAll('_', ' ').toLowerCase()}</span></li>)}</ul>}
            <p className="field-help">Supplier return history is not available from the current API.</p>
            {onNavigate && <button type="button" className="button secondary" onClick={() => { onClose(); onNavigate('purchase-orders'); }}>Open purchase orders</button>}
          </div>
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
