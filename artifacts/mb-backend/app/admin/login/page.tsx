import { redirect } from "next/navigation";
import { AdminLogin } from "@/components/admin-auth";
import { officeOpen } from "@/lib/config";
import "../../planner/planner.css";

export const metadata = { title: "Sign in | MB Admin", robots: { index: false, follow: false } };

export default function AdminLoginPage() {
  if (officeOpen()) redirect("/admin");
  return <AdminLogin />;
}
