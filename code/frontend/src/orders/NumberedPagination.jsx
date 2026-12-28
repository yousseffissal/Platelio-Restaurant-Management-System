import { ChevronLeft, ChevronRight } from "lucide-react";
import { secondaryButton, primaryButton } from "../dashboards/admin/styles";

export default function NumberedPagination({ data, onPage }) {
  if (!data) return null;
  const pages = Math.max(1, Math.ceil(data.total / data.taille));
  const current = data.page;
  const numbers = [...new Set([1, current - 1, current, current + 1, pages])]
    .filter(n => n >= 1 && n <= pages).sort((a,b) => a-b);

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 px-1 py-3">
      <p className="text-sm text-platelio-muted">{data.total ? (current - 1) * data.taille + 1 : 0}–{Math.min(current * data.taille, data.total)} sur {data.total} · Page {current} / {pages}</p>
      {pages > 1 && <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          aria-label="Page précédente"
          className={secondaryButton + " !px-3"}
          disabled={current <= 1}
          onClick={() => onPage(Math.min(current - 1, pages))}
        >
          <ChevronLeft size={17} />
        </button>
        {numbers.map((n,i) => <span className="flex items-center gap-1.5" key={n}>
          {i > 0 && n - numbers[i-1] > 1 && <span aria-hidden="true">…</span>}
          <button
            type="button"
            aria-current={n === current ? "page" : undefined}
            className={(n === current ? primaryButton : secondaryButton) + " !px-3"}
            onClick={() => onPage(n)}
          >
            {n}
          </button>
        </span>)}
        <button
          type="button"
          aria-label="Page suivante"
          className={secondaryButton + " !px-3"}
          disabled={current >= pages}
          onClick={() => onPage(current + 1)}
        >
          <ChevronRight size={17} />
        </button>
      </div>}
    </nav>
  );
}
