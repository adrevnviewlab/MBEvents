import { requireAdminPage } from "@/lib/admin";
import { ReviewsView } from "@/components/office/reviews";
import "../../planner/planner.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Client reviews | MB Admin", robots: { index: false, follow: false } };

export default async function ReviewsPage() {
  await requireAdminPage("/admin/reviews", "events.read");
  return <ReviewsView />;
}
