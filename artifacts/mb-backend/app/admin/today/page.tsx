import { redirect } from "next/navigation";
import { requireAdminPage } from "@/lib/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home | MB Office", robots: { index: false, follow: false } };

// The old Today screen now lives on the office home screen.
export default async function TodayPage() {
  await requireAdminPage("/admin/today", "office.access");
  redirect("/admin");
}
