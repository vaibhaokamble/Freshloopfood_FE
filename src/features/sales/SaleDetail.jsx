import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { getSale } from "./salesApi.js";
import SaleSummary from "./SaleSummary.jsx";

export default function SaleDetail({ saleId, onClose }) {
  const [sale, setSale] = useState(null),
    [error, setError] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    getSale(saleId, controller.signal)
      .then(setSale)
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [saleId]);
  return (
    <Modal
      eyebrow="SALES"
      title="Sale details"
      description="Captured price and the batches used for this completed sale."
      onClose={onClose}
    >
      {error ? (
        <div className="error-notice" role="alert">
          {error.message}
        </div>
      ) : !sale ? (
        <p role="status">Loading sale…</p>
      ) : (
        <SaleSummary sale={sale} />
      )}
    </Modal>
  );
}
