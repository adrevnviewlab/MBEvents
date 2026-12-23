import { useEffect, useState } from 'react';

export type LiveVenue = {
  id: string;
  name: string;
  description: string;
  capacity: string;
  area: string;
  serviceArea: string;
  mbProduction: boolean;
  photos: { url: string }[];
};

export type LivePartner = {
  id: string;
  name: string;
  category: string;
  description: string;
  area: string;
  verified: boolean;
  photos: { url: string }[];
};

type Directory = { venues: LiveVenue; partners: LivePartner };

/** Venues or partners the office has published. Empty while loading or if the office can't be reached. */
export function useDirectory<K extends keyof Directory>(kind: K): Directory[K][] {
  const [items, setItems] = useState<Directory[K][]>([]);
  useEffect(() => {
    let gone = false;
    fetch(`/api/${kind}`)
      .then((response) => (response.ok ? response.json() : null))
      .then((body: Record<string, Directory[K][]> | null) => {
        const list = body?.[kind];
        if (!gone && Array.isArray(list)) setItems(list);
      })
      .catch(() => undefined);
    return () => {
      gone = true;
    };
  }, [kind]);
  return items;
}
