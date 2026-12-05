import { Play, RefreshCw } from "lucide-react";
import { formatBusinessDate } from "../inventory/formatters.js";
import { formatAnalysisTime } from "./riskFormatters.js";

export default function RiskSnapshot({
  metadata,
  loading,
  running,
  runError,
  onRefresh,
  onRun,
}) {
  const snapshot = metadata?.lastSuccessfulRun;
  const failedAttempt = metadata?.analysisState === "FAILED" ? metadata.lastAttempt : null;
  const stale = snapshot && metadata.freshness === "STALE";
  const dateChanged = stale && metadata.businessDate !== snapshot.businessDate;
  const revisionChanged = stale && metadata.currentRevision != null
    && metadata.currentRevision !== snapshot.inputRevision;

  return (
    <section className="catalog-panel risk-snapshot" aria-labelledby="risk-snapshot-heading">
      <div className="panel-heading risk-snapshot-heading">
        <div className="panel-title">
          <h2 id="risk-snapshot-heading">Analysis snapshot</h2>
          {snapshot && (
            <span className={`status ${stale ? "active" : "inactive"}`}>
              <span />{stale ? "Stale" : "Current"}
            </span>
          )}
        </div>
        <div className="risk-snapshot-actions">
          <button type="button" className="text-button" onClick={onRefresh} disabled={running || loading}>
            <RefreshCw size={15} /> Refresh latest
          </button>
          <button type="button" className="button primary" onClick={onRun} disabled={running || loading}>
            <Play size={15} /> {running ? "Running analysis…" : "Run analysis"}
          </button>
        </div>
      </div>
      <div className="risk-snapshot-body" aria-live="polite">
        {metadata && (
          <dl className="risk-snapshot-facts">
            <div>
              <dt>Last successful run</dt>
              <dd>{snapshot ? formatAnalysisTime(snapshot.completedAt, metadata.timezone) : "Never run successfully"}</dd>
            </div>
            <div>
              <dt>Snapshot business date</dt>
              <dd>{snapshot ? formatBusinessDate(snapshot.businessDate) : "Unavailable"}</dd>
            </div>
            <div>
              <dt>Current store date</dt>
              <dd>{formatBusinessDate(metadata.businessDate)} · {metadata.timezone}</dd>
            </div>
          </dl>
        )}
        {stale && (
          <p className="risk-notice">
            {dateChanged && revisionChanged
              ? "The store date and analysis inputs changed after this snapshot."
              : dateChanged
                ? "The store date changed after this snapshot."
                : "Analysis inputs changed after this snapshot."}{" "}
            Run analysis to update the estimates.
          </p>
        )}
        {failedAttempt && (
          <p className="error-notice" role="alert">
            The latest analysis attempt failed on {formatAnalysisTime(failedAttempt.completedAt, metadata.timezone)}.
            {snapshot && " The last successful snapshot is still available."}
          </p>
        )}
        {running && <p className="risk-notice" role="status">Calculating estimates from recorded stock and sales…</p>}
        {!running && loading && <p className="risk-notice" role="status">Checking for the latest snapshot…</p>}
        {runError && (!failedAttempt || runError.code !== "ANALYSIS_FAILED") && (
          <p className="error-notice" role="alert">{runError.message}</p>
        )}
      </div>
    </section>
  );
}
