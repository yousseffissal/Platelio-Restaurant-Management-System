import { ClipboardList } from "lucide-react";
import { actionLabel, formatDate } from "../utils";
import { tableCell, tableHead } from "../styles";
import { Empty } from "./AdminUI";

export default function ActivityTable({ actions, names = {} }) {
  if (!actions.length)
    return (
      <Empty
        icon={ClipboardList}
        title="Aucune opération"
        description="Les opérations enregistrées apparaîtront ici."
      />
    );
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[620px] border-collapse text-left">
        <thead className="bg-platelio-subtle">
          <tr>
            <th scope="col" className={tableHead}>
              Date et heure
            </th>
            <th scope="col" className={tableHead}>
              Auteur
            </th>
            <th scope="col" className={tableHead}>
              Action
            </th>
            <th scope="col" className={tableHead}>
              Détails
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-platelio-border">
          {actions.map((action) => (
            <tr key={action.id} className="hover:bg-platelio-background/70">
              <td
                className={`${tableCell} whitespace-nowrap text-platelio-muted`}
              >
                {formatDate(action.dateAction, true)}
              </td>
              <td className={`${tableCell} font-medium`}>
                {names[action.employeId] || `Employé #${action.employeId}`}
              </td>
              <td className={tableCell}>
                <span
                  className="inline-block rounded-lg bg-platelio-cream/70 px-2.5 py-1 text-xs font-semibold text-platelio-dark"
                >
                  {actionLabel(action.typeAction)}
                </span>
              </td>
              <td
                className={`${tableCell} max-w-md break-words text-platelio-muted`}
              >
                {action.details || "—"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
