import { requireAdminPage } from "@/lib/admin";
import { DataDesk } from "@/components/office/data-desk";
import "../../planner/planner.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Import and export | MB Admin", robots: { index: false, follow: false } };

export default async function DataPage() {
  await requireAdminPage("/admin/data", "customers.read");
  return <DataDesk />;
}
