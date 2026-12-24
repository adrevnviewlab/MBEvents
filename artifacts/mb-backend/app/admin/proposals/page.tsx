import { requireAdminPage } from "@/lib/admin";
import { OfficeNote } from "@/components/office/note";

export const dynamic = "force-dynamic";
export const metadata = { title: "Quotes & contracts | MB Office", robots: { index: false, follow: false } };

export default async function ProposalsPage() {
  await requireAdminPage("/admin/proposals");
  return (
    <OfficeNote kicker="" title="Quotes & contracts">
      <p className="pl-intro">Every quote and contract lives on its event, so the price, the signature, and the payments stay together.</p>
      <ol className="of-steps">
        <li><strong>Open the event.</strong> Pick it from the Events list.</li>
        <li><strong>Send the quote.</strong> The client sees the price and accepts it online.</li>
        <li><strong>Send the contract.</strong> The client signs on their phone. Home shows every contract still waiting.</li>
      </ol>
      <p className="pl-actions">
        <a className="pl-btn" href="/admin/planner">Open events</a>
        <a className="pl-btn ghost" href="/admin">Back to Home</a>
      </p>
    </OfficeNote>
  );
}
