const escapeCell = (value) => {
  let text = value === null || value === undefined ? "" : String(value);
  // Stop spreadsheets from running text that starts like a formula (=, +, -, @)
  if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const downloadCsv = (filename, columns, rows) => {
  const header = columns.map((c) => escapeCell(c.label)).join(",");
  const lines = rows.map((row, i) =>
    columns.map((c) => escapeCell(c.value(row, i))).join(",")
  );

  const blob = new Blob(["\uFEFF" + [header, ...lines].join("\r\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};