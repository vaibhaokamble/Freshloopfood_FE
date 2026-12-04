import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useCatalog } from "../../shared/hooks/useCatalog.js";

export default function BatchStatusHistory({ batchId, revision }) {
  const [page, setPage] = useState(0);
  const [refreshCount, setRefreshCount] = useState(0);
  const history = useCatalog(
    "batches/" + batchId + "/status-changes",
    { page, size: 5 },
    revision + refreshCount,
  );
  return (
    <section
      className="status-history"
      aria-label="Batch status review history"
    >
      <h3>Status reviews</h3>
      {history.loading ? (
        <p role="status">Loading reviews…</p>
      ) : history.error ? (
        <div className="error-notice" role="alert">
          {history.error.message}
          <button
            type="button"
            className="text-button"
            onClick={() => setRefreshCount((value) => value + 1)}
          >
            Try again
          </button>
        </div>
      ) : !history.data.items.length ? (
        <p className="field-help">No availability reviews yet.</p>
      ) : (
        <>
          <ol className="status-review-list">
            {history.data.items.map((review) => (
              <li key={review.id}>
                <div>
                  <strong>
                    {review.status === "BLOCKED"
                      ? "Batch blocked"
                      : "Batch unblocked"}
                  </strong>
                  <span>
                    {review.previousStatus === "BLOCKED" ? "Blocked" : "Active"}{" "}
                    → {review.status === "BLOCKED" ? "Blocked" : "Active"}
                  </span>
                </div>
                <p>{review.reason}</p>
                <small>
                  {review.actorLabel} ·{" "}
                  {new Date(review.createdAt).toLocaleString("en-IN")}
                </small>
              </li>
            ))}
          </ol>
          {history.data.totalPages > 1 && (
            <div className="pagination">
              <button
                className="icon-button"
                aria-label="Previous review page"
                disabled={page === 0}
                onClick={() => setPage((value) => value - 1)}
              >
                <ChevronLeft size={17} />
              </button>
              <span>Page {page + 1}</span>
              <button
                className="icon-button"
                aria-label="Next review page"
                disabled={page + 1 >= history.data.totalPages}
                onClick={() => setPage((value) => value + 1)}
              >
                <ChevronRight size={17} />
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
