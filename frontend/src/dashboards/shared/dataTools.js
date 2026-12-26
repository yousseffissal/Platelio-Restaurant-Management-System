// Recherche accent-insensible, multi-mots, sur les valeurs affichées.
export const normalizeSearch = value => String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("fr").replaceAll("_", " ");
export function matchesSearch(value, query) {
  const source = normalizeSearch(Array.isArray(value) ? value.join(" ") : value);
  return normalizeSearch(query).trim().split(/\s+/).filter(Boolean).every(word => source.includes(word));
}

// Les cellules susceptibles d'être interprétées comme des formules sont neutralisées.
export function csvCell(value) {
  let text = String(value ?? "");
  if (typeof value !== "number" && /^[\s]*[=+\-@\t\r]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"', '""') + '"';
}
export function csvText(rows, columns) {
  return '\uFEFF' + [columns.map(c => csvCell(c.label)).join(";"), ...rows.map(row =>
    columns.map(c => csvCell(typeof c.value === "function" ? c.value(row) : row[c.key])).join(";"))].join("\r\n");
}
export function downloadCsv(filename, rows, columns) {
  const blob = new Blob([csvText(rows, columns)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename.replace(/\.csv$/i, "") + ".csv";
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Parcours des pages de l'API, sans contourner ses filtres ou ses permissions.
export async function allPages(fetchPage, signal, identity = row => row.id ?? row.date) {
  const result = [];
  const seen = new Set();
  for (let page = 1; ; page++) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const response = await fetchPage(page, signal);
    if (!Array.isArray(response?.elements) || !(response.taille > 0)) throw new Error("Liste indisponible.");
    for (const row of response.elements) {
      const id = identity(row);
      if (id != null && seen.has(id)) continue;
      if (id != null) seen.add(id);
      result.push(row);
    }
    if (!response.elements.length || page * response.taille >= response.total) return result;
  }
}
