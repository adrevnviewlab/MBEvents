import { corporateCopy } from '@/lib/content';
import { OccasionPage } from '@/pages/Occasion';

export function CorporatePage() {
  return <OccasionPage copy={corporateCopy} eventType="Corporate Event" testId="corporate" />;
}
