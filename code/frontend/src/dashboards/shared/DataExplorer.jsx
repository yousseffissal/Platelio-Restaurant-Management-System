import { useId, useMemo, useState } from "react";
import { Download, Search, X } from "lucide-react";
import { inputStyle, secondaryButton } from "../admin/styles";
import NumberedPagination from "../../orders/NumberedPagination";
import { downloadCsv, matchesSearch } from "./dataTools";

export function TextSearch({ value, onChange, placeholder = "Rechercher…", label = "Rechercher" }) {
  const id = useId();
  return <div className="block min-w-[180px] flex-1">
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
    <span className="relative block">
      <Search
        size={17}
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-platelio-muted"
      />
      <input
        id={id}
        className={inputStyle + " !pl-10 !pr-10"}
        type="search"
        value={value}
        onChange={e => onChange(e.target.value)}
        maxLength={150}
        placeholder={placeholder}
      />
      {value && <button
        type="button"
        onClick={() => onChange("")}
        aria-label="Effacer la recherche"
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 hover:bg-platelio-subtle"
      >
        <X size={15} />
      </button>}
    </span>
  </div>;
}

export function ExportButton({ rows, columns, name = "export" }) {
  return <button
    type="button"
    disabled={!rows.length}
    className={secondaryButton}
    onClick={() => downloadCsv(name, rows, columns)}
  ><Download size={16} /> CSV</button>;
}

export default function DataExplorer({ rows = [], searchValue, placeholder, columns, exportName, children, defaultSize = 10, sizes = [
  10,
  20,
  50,
  100
], hideSearch = false, empty = "Aucun résultat." }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(defaultSize);
  const filtered = useMemo(() => rows.filter(row => matchesSearch(searchValue ? searchValue(row) : Object.values(row).filter(v => v == null || typeof v !== "object"), query)), [
    rows,
    searchValue,
    query
  ]);
  const current = Math.max(1, Math.min(page, Math.ceil(filtered.length / size)));
  const visible = filtered.slice((current - 1) * size, current * size);
  return <div className="min-w-0">
    <div className="flex flex-wrap items-end gap-3 border-b border-platelio-border px-4 py-3 sm:px-5">
      {!hideSearch && <TextSearch
        value={query}
        onChange={value => {
        setQuery(value);
        setPage(1);
      }}
        placeholder={placeholder}
      />}
      <label className="text-sm font-medium">Par page
        <select
          className={inputStyle + " mt-1.5 !w-auto"}
          value={size}
          onChange={e => {
          setSize(Number(e.target.value));
          setPage(1);
        }}
        >
          {[...new Set([defaultSize, ...sizes])].sort((a,b) => a-b).map(n => <option key={n} value={n}>
            {n}
          </option>)}
        </select>
      </label>
      {columns && <ExportButton rows={filtered} columns={columns} name={exportName} />}
    </div>
    {visible.length ? children(visible) : <p className="px-5 py-12 text-center text-sm text-platelio-muted">
      {empty}
    </p>}
    <div className="border-t border-platelio-border px-4 sm:px-5">
      <NumberedPagination
        data={{
        page: current,
        taille: size,
        total: filtered.length,
        elements: visible
      }}
        onPage={setPage}
      />
    </div>
  </div>;
}

export function DataTable({ rows, columns, placeholder, exportName, searchValue, actions, defaultSize, empty, rowKey }) {
  return <DataExplorer
    rows={rows}
    columns={exportName ? columns : undefined}
    exportName={exportName}
    searchValue={searchValue || (r => columns.map(c => typeof c.value === "function" ? c.value(r) : r[c.key]))}
    placeholder={placeholder}
    defaultSize={defaultSize}
    empty={empty}
  >
    {visible => <div className="overflow-x-auto">
      <table className="w-full min-w-[580px] border-collapse text-left text-sm">
        <thead className="bg-platelio-subtle">
          <tr>
            {columns.map((c, i) => <th
        key={c.key || i}
        scope="col"
        className="whitespace-nowrap px-4 py-3 text-xs font-bold text-platelio-dark"
      >
        {c.label}
      </th>)}
            {actions && <th scope="col" className="px-4 py-3 text-xs font-bold">Actions</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-platelio-border">
          {visible.map((r, i) => <tr key={rowKey?.(r) ?? r.id ?? r.date ?? i} className="hover:bg-platelio-subtle/60">
        {columns.map((c, j) => <td key={c.key || j} className="px-4 py-3 align-top">
        {c.render ? c.render(r) : (typeof c.value === "function" ? c.value(r) : r[c.key]) ?? "—"}
      </td>)}
        {actions && <td className="px-4 py-3">
        {actions(r)}
      </td>}
      </tr>)}
        </tbody>
      </table>
    </div>}
  </DataExplorer>;
}
