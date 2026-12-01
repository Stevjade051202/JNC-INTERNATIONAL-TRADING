import AdminShell from "@/components/admin/AdminShell";
import DashboardView from "@/components/admin/views/DashboardView";
export default function AdminPage() {
  return <AdminShell title="Dashboard"><DashboardView /></AdminShell>;
}
