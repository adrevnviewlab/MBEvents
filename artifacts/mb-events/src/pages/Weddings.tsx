import { weddingCopy } from '@/lib/content';
import { OccasionPage } from '@/pages/Occasion';

export function WeddingsPage() {
  return <OccasionPage copy={weddingCopy} eventType="Wedding" testId="wedding" awards />;
}
