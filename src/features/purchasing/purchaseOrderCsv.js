function escapeCsv(value) {
  const text = value == null ? "" : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map(row => row.map(escapeCsv).join(",")).join("\r\n") + "\r\n";
}

export function filterOrdersByCreatedDate(orders, from, to) {
  return orders.filter(order => {
    const day = order.createdAt?.slice(0, 10) || "";
    return (!from || day >= from) && (!to || day <= to);
  });
}

export function downloadCsv(filename, csv) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
