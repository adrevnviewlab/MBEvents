import { redirect } from "next/navigation";
import { getActor, requireAdminPage } from "@/lib/admin";
import { can } from "@/lib/authz";
import { PayrollDeskView } from "@/components/office/payroll";
import "../../planner/planner.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Staff pay | MB Admin", robots: { index: false, follow: false } };

export default async function PayrollPage() {
  await requireAdminPage("/admin/payroll", "payments.read");
  const actor = await getActor();
  if (!actor || !can(actor.role, "assignments.read")) redirect("/admin/login?reason=role");
  return <PayrollDeskView />;
}
