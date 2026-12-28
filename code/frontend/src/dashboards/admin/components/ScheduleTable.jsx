import DataExplorer from "../../shared/DataExplorer";
import { CalendarDays, Pencil, Trash2 } from "lucide-react";
import { formatDate, formatTime } from "../utils";
import { tableCell, tableHead } from "../styles";
import { Empty } from "./AdminUI";

export default function ScheduleTable({
  assignments,
  names = {},
  onEdit,
  onDelete,
}) {
  if (!assignments.length)
    return (
      <Empty
        icon={CalendarDays}
        title="Aucune affectation"
        description="Aucun horaire ne correspond à cette période."
      />
    );
  const editable = Boolean(onEdit || onDelete);
  return (
    <DataExplorer
      rows={[...assignments].sort((a,b) => b.date.localeCompare(a.date) || b.heureDebut.localeCompare(a.heureDebut) || b.id-a.id)}
      placeholder="Employé, date, horaire, poste…"
      searchValue={a=>[
      names[a.employeId],
      a.date,
      formatDate(a.date),
      formatTime(a.heureDebut),
      formatTime(a.heureFin),
      a.poste
    ]}
      columns={[
      {label:"Employé",value:a=>names[a.employeId]??a.employeId},
      {label:"Date",key:"date"},
      {label:"Heure de début",key:"heureDebut"},
      {label:"Heure de fin",key:"heureFin"},
      {label:"Poste",key:"poste"}
    ]}
      exportName="planning"
    >
      {visible => <div className="overflow-x-auto">
      <table className="w-full min-w-[570px] border-collapse text-left">
        <thead className="bg-platelio-subtle">
          <tr>
            <th scope="col" className={tableHead}>
              Employé
            </th>
            <th scope="col" className={tableHead}>
              Date
            </th>
            <th scope="col" className={tableHead}>
              Horaire
            </th>
            <th scope="col" className={tableHead}>
              Poste
            </th>
            {editable && (
              <th scope="col" className={`${tableHead} text-right`}>
                Actions
              </th>
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-platelio-border">
          {visible.map((item) => (
            <tr key={item.id} className="hover:bg-platelio-background/70">
              <td className={`${tableCell} font-semibold`}>
                {names[item.employeId] || `Employé #${item.employeId}`}
              </td>
              <td
                className={`${tableCell} whitespace-nowrap text-platelio-muted`}
              >
                {formatDate(item.date)}
              </td>
              <td className={`${tableCell} whitespace-nowrap`}>
                <span className="rounded-lg bg-platelio-cream/60 px-2.5 py-1.5 text-xs font-medium">
                  {formatTime(item.heureDebut)} – {formatTime(item.heureFin)}
                </span>
              </td>
              <td className={tableCell}>{item.poste}</td>
              {editable && (
                <td className={tableCell}>
                  <div className="flex justify-end gap-1">
                    {onEdit && (
                      <button
                        type="button"
                        title="Modifier"
                        aria-label={`Modifier l’affectation ${item.id}`}
                        onClick={() => onEdit(item)}
                        className="rounded-lg p-2.5 text-platelio-dark hover:bg-platelio-cream/60"
                      >
                        <Pencil size={17} />
                      </button>
                    )}
                    {onDelete && (
                      <button
                        type="button"
                        title="Supprimer"
                        aria-label={`Supprimer l’affectation ${item.id}`}
                        onClick={() => onDelete(item)}
                        className="rounded-lg p-2.5 text-platelio-primary hover:bg-red-50"
                      >
                        <Trash2 size={17} />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>}
    </DataExplorer>
  );
}
