import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, LoaderCircle } from "lucide-react";
import Modal from "../../shared/components/Modal.jsx";
import { useCatalog } from "../../shared/hooks/useCatalog.js";
import { getBatch } from "./inventoryApi.js";
import { ProductImage } from '../../shared/components/images/ProductImage.jsx';
import {
  formatBusinessDate,
  formatCurrency,
  formatEligibility,
} from "./formatters.js";
import BatchStatusForm from "./BatchStatusForm.jsx";
import BatchStatusHistory from "./BatchStatusHistory.jsx";
import StockCountForm from "./StockCountForm.jsx";
import StockCountHistory from "./StockCountHistory.jsx";
import SupplierReturnForm from "./SupplierReturnForm.jsx";
import SupplierReturnHistory from "./SupplierReturnHistory.jsx";

const movementLabels = {
  RECEIPT: "Stock received",
  SALE: "Stock sold",
  WASTE: "Stock disposed",
  ADJUSTMENT: "Stock-count adjustment",
  SUPPLIER_RETURN: "Stock returned to supplier",
};

export default function BatchDetail({ batchId, parentLabel, onClose, onChanged, canManage = true }) {
  const [batch, setBatch] = useState(null);
  const [error, setError] = useState(null);
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [reloading, setReloading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [formGeneration, setFormGeneration] = useState(0);
  const [notification, setNotification] = useState("");
  const [pendingOperation, setPendingOperation] = useState(null);
  const pending = pendingOperation !== null;
  useEffect(() => {
    if (!pending) return;
    const warn = event => { event.preventDefault(); event.returnValue = ""; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [pending]);
  const movements = useCatalog(
    "batches/" + batchId + "/movements",
    { page, size: 10 },
    revision,
    canManage,
  );
  useEffect(() => {
    const controller = new AbortController();
    getBatch(batchId, controller.signal)
      .then(setBatch)
      .catch((failure) => {
        if (failure.name !== "AbortError") setError(failure);
      });
    return () => controller.abort();
  }, [batchId]);
  async function reloadLatestBatch() {
    setReloading(true);
    setError(null);
    try {
      setBatch(await getBatch(batchId));
      setFormGeneration((value) => value + 1);
      setRevision((value) => value + 1);
      onChanged?.();
    } catch (failure) {
      setError(failure);
    } finally {
      setReloading(false);
    }
  }
  return (
    <Modal
      eyebrow="INVENTORY"
      parentLabel={parentLabel}
      busy={updatingStatus || reloading || pending}
      title={batch?.batchCode || "Batch details"}
      description={canManage ? "Delivery facts, physical balance and stock movement history." : "Delivery facts and physical balance."}
      onClose={onClose}
    >
      {error && (
        <div className="error-notice" role="alert">
          {error.message}
          <button type="button" className="text-button"
            disabled={reloading || updatingStatus || pending} onClick={reloadLatestBatch}>
            Reload batch
          </button>
        </div>
      )}
      {!batch && !error && (
        <p role="status">
          <LoaderCircle size={18} className="spin" />
          Loading batch…
        </p>
      )}
      {batch && (
        <>
          <div className="fl-inventory-detail-product"><ProductImage name={batch.productName} size={80} /><div><strong>{batch.productName}</strong><small>{batch.sku} · {batch.unit} · Batch {batch.batchCode}</small></div></div>
          {notification && (
            <div className="success-notice" role="status">
              {notification}
            </div>
          )}
          <dl className="detail-list">
            <div>
              <dt>Product</dt>
              <dd>{batch.productName}</dd>
            </div>
            <div>
              <dt>Supplier</dt>
              <dd>{batch.supplierName}</dd>
            </div>
            <div>
              <dt>Physical stock</dt>
              <dd>
                {batch.availableQuantity} {batch.unit}
              </dd>
            </div>
            <div>
              <dt>Received</dt>
              <dd>
                {batch.receivedQuantity} {batch.unit} ·{" "}
                {formatBusinessDate(batch.receivedOn)}
              </dd>
            </div>
            <div>
              <dt>Expires</dt>
              <dd>{formatBusinessDate(batch.expiresOn)}</dd>
            </div>
            {batch.unitCost !== null && <div>
              <dt>Unit cost</dt>
              <dd>{formatCurrency(batch.unitCost)}</dd>
            </div>}
            <div>
              <dt>Review status</dt>
              <dd>{batch.status === "BLOCKED" ? "Blocked" : "Active"}</dd>
            </div>
            <div>
              <dt>Eligibility</dt>
              <dd>{formatEligibility(batch.eligibility)}</dd>
            </div>
          </dl>
          {canManage && <StockCountForm
            key={"count-" + batch.version + "-" + formGeneration}
            batch={batch} disabled={updatingStatus || reloading || (pending && pendingOperation !== "count")}
            onBusyChange={busy => setPendingOperation(busy ? "count" : null)} onReload={reloadLatestBatch}
            onSuccess={count => {
              setNotification(`Stock count saved: ${count.previousQuantity} → ${count.countedQuantity} ${batch.unit}`);
              setPage(0);
              reloadLatestBatch();
            }} />}
          {canManage && <StockCountHistory key={"stock-count-history-" + revision} batchId={batchId} unit={batch.unit} revision={revision} />}
          {canManage && <SupplierReturnForm
            key={"return-" + batch.version + "-" + formGeneration}
            batch={batch} disabled={updatingStatus || reloading || (pending && pendingOperation !== "return")}
            onBusyChange={busy => setPendingOperation(busy ? "return" : null)} onReload={reloadLatestBatch}
            onSuccess={value => {
              setNotification(`Supplier return saved: ${value.quantity} ${batch.unit} sent back.`);
              setPage(0); reloadLatestBatch();
            }} />}
          {canManage && <SupplierReturnHistory key={"supplier-return-history-" + revision} batchId={batchId} unit={batch.unit} revision={revision} />}
          {canManage && <BatchStatusForm
            key={"status-form-" + batch.version + "-" + formGeneration}
            batch={batch}
            reloading={reloading || pending}
            onSubmittingChange={setUpdatingStatus}
            onReload={reloadLatestBatch}
            onConflict={() => onChanged?.()}
            onSuccess={(updatedBatch) => {
              setBatch(updatedBatch);
              setNotification(
                updatedBatch.status === "BLOCKED"
                  ? "Batch blocked. Physical stock is unchanged."
                  : "Batch unblocked. Check its current eligibility before sale.",
              );
              setRevision((value) => value + 1);
              setPage(0);
              onChanged?.();
            }}
          />}
          {canManage && <BatchStatusHistory
            key={"status-history-" + revision}
            batchId={batchId}
            revision={revision}
          />}
          {canManage && <><h3 className="movement-heading">Stock history</h3>
          {movements.loading ? (
            <p role="status">Loading history…</p>
          ) : movements.error ? (
            <div className="error-notice" role="alert">
              {movements.error.message}
              <button
                type="button"
                className="text-button"
                onClick={() => setRevision((value) => value + 1)}
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              <ol className="movement-list">
                {movements.data.items.map((movement) => (
                  <li key={movement.id}>
                    <div>
                      <strong>
                        {movementLabels[movement.type] || movement.type}
                      </strong>
                      <span>
                        {movement.delta > 0 ? "+" : ""}
                        {movement.delta} {batch.unit}
                      </span>
                    </div>
                    <p>
                      {movement.actorLabel} ·{" "}
                      {new Date(movement.createdAt).toLocaleString("en-IN")}
                    </p>
                  </li>
                ))}
              </ol>
              {movements.data.totalPages > 1 && (
                <div className="pagination">
                  <button
                    className="icon-button"
                    aria-label="Previous movement page"
                    disabled={page === 0}
                    onClick={() => setPage((value) => value - 1)}
                  >
                    <ChevronLeft size={17} />
                  </button>
                  <span>Page {page + 1}</span>
                  <button
                    className="icon-button"
                    aria-label="Next movement page"
                    disabled={page + 1 >= movements.data.totalPages}
                    onClick={() => setPage((value) => value + 1)}
                  >
                    <ChevronRight size={17} />
                  </button>
                </div>
              )}
            </>
          )}</>}
        </>
      )}
    </Modal>
  );
}
