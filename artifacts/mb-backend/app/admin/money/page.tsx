import { requireAdminPage } from "@/lib/admin";
import { MoneyBookDesk } from "@/components/office/money-book";
import "../../planner/planner.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Money in & out | MB Admin", robots: { index: false, follow: false } };

export default async function MoneyPage() {
  await requireAdminPage("/admin/money", "payments.read");
  return <MoneyBookDesk />;
}
