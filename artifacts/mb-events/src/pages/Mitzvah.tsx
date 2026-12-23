import { mitzvahCopy } from '@/lib/content';
import { OccasionPage } from '@/pages/Occasion';

export function MitzvahPage() {
  return <OccasionPage copy={mitzvahCopy} eventType="Bar / Bat Mitzvah" testId="mitzvah" />;
}
