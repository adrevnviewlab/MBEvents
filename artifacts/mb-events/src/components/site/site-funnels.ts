import { createContext, useContext } from 'react';
import type { EventTypeValue, ExperienceId, LeadSource } from '@/lib/content';

export type BuilderOptions = {
  source?: LeadSource;
  selectedType?: EventTypeValue;
  experienceId?: ExperienceId;
  serviceIds?: string[];
  venueName?: string;
  venueId?: string;
  vendorId?: string;
  eventDate?: string;
  eventDateUnknown?: boolean;
  note?: string;
};

export type SiteFunnels = {
  openBuilder: (opts?: BuilderOptions) => void;
  openDate: () => void;
  openVenue: () => void;
};

export const FunnelsContext = createContext<SiteFunnels | null>(null);

/** Opens the site's pop-ups: event builder, date check, and venue finder. */
export function useSiteFunnels() {
  const ctx = useContext(FunnelsContext);
  if (!ctx) throw new Error('useSiteFunnels must be used within SiteShell');
  return ctx;
}
