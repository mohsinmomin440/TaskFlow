function sanitizeCsvCell(value) {
  const raw = value === null || value === undefined ? '' : String(value);
  // Neutralize CSV formula injection (OWASP recommendation)
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function toCsv(headers, rows) {
  const headerLine = headers.map((h) => sanitizeCsvCell(h.label)).join(',');
  const dataLines = rows.map((row) =>
    headers
      .map((h) => sanitizeCsvCell(typeof h.value === 'function' ? h.value(row) : row[h.key]))
      .join(',')
  );
  return [headerLine, ...dataLines].join('\r\n');
}
