import { requireAdminPage } from "@/lib/admin";
import { OfficeHome } from "@/components/office/home";

export const dynamic = "force-dynamic";
export const metadata = { title: "Home | MB Office", robots: { index: false, follow: false } };

export default async function AdminHome() {
  await requireAdminPage("/admin");
  return <OfficeHome />;
}
