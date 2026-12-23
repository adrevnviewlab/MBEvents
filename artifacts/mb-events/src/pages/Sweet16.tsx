import { sweet16Copy } from '@/lib/content';
import { OccasionPage } from '@/pages/Occasion';

export function Sweet16Page() {
  return <OccasionPage copy={sweet16Copy} eventType="Sweet 16" testId="sweet16" />;
}
