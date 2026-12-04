import { useEffect, useState } from "react";
import { listRecords } from "../api/httpClient.js";

export function useCatalog(resource, filters, revision, enabled = true) {
  const [result, setResult] = useState({
    data: null,
    loading: true,
    error: null,
  });
  const filterKey = JSON.stringify(filters);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    setResult((previous) => ({ ...previous, loading: true, error: null }));
    listRecords(resource, JSON.parse(filterKey), controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ data, loading: false, error: null });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted && error.name !== "AbortError")
          setResult({ data: null, loading: false, error });
      });
    return () => controller.abort();
  }, [resource, filterKey, revision, enabled]);
  return result;
}

export function useDebouncedValue(value) {
  const [debouncedValue, setDebouncedValue] = useState(value);
  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedValue(value), 300);
    return () => clearTimeout(timeout);
  }, [value]);
  return debouncedValue;
}
