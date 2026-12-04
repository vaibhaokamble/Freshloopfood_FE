import { useEffect, useState } from "react";
import Modal from "../../shared/components/Modal.jsx";
import { getWaste } from "./wasteApi.js";
import WasteSummary from "./WasteSummary.jsx";

export default function WasteDetail({ wasteId, timezone, onClose }) {
  const [waste, setWaste] = useState(null);
  const [error, setError] = useState(null);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getWaste(wasteId, controller.signal)
      .then((record) => {
        if (!controller.signal.aborted) setWaste(record);
      })
      .catch((failure) => {
        if (!controller.signal.aborted) setError(failure);
      });
    return () => controller.abort();
  }, [wasteId, reloadCount]);

  return (
    <Modal
      eyebrow="WASTE"
      title="Disposal details"
      description="Recorded batch, quantity and captured cost."
      onClose={onClose}
    >
      {error ? (
        <div className="error-notice" role="alert">
          <p>{error.message}</p>
          <button
            type="button"
            className="text-button"
            onClick={() => {
              setError(null);
              setReloadCount((value) => value + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : waste ? (
        <WasteSummary waste={waste} timezone={timezone} />
      ) : (
        <p role="status">Loading disposal…</p>
      )}
    </Modal>
  );
}
