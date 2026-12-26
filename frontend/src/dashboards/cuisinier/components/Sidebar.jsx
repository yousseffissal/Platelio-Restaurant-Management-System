import DashboardSidebar from "../../admin/components/Sidebar";
import { dashboardNavigation } from "../../dashboardNavigation";
import { ROLES } from "../../../tools/roles";

export default function Sidebar(props) {
  return <DashboardSidebar {...props} space={dashboardNavigation[ROLES.CUISINIER]} />;
}
