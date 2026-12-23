import { birthdayCopy } from '@/lib/content';
import { OccasionPage } from '@/pages/Occasion';

export function BirthdayPage() {
  return <OccasionPage copy={birthdayCopy} eventType="Birthday Party" testId="birthday" />;
}
