import type { Role } from "@/lib/authz";
import { assertOffice, database, officeToday } from "@/lib/office-input";
import { evaluationSchema } from "@/lib/planner";

// What clients said after their event. They write it in their portal; this only reads it.

export type Review = {
  plannerId: string;
  eventName: string;
  eventDate: string | null;
  submittedAt: string | null;
  average: number | null;
  ratings: { area: string; score: number }[];
  recommend: boolean;
  comments: string;
};

export type ReviewDesk = {
  reviews: Review[];
  summary: { count: number; average: number | null; recommendPercent: number | null; areas: { area: string; average: number; count: number }[] };
  waiting: { plannerId: string; eventName: string; eventDate: string }[];
};

// Events this recent, with nothing sent back yet, are worth a friendly reminder.
const WAITING_DAYS = 90;

const mean = (values: number[]) => (values.length ? Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10 : null);

export async function reviewDesk(role: Role): Promise<ReviewDesk> {
  assertOffice(role, "events.read");
  const today = await officeToday();
  const [stored, waiting] = await Promise.all([
    database().prepare(
      `SELECT p.id, coalesce(e.name, '') AS name, e.event_date::text AS event_date, p.data->'evaluation' AS evaluation
       FROM planner_events p LEFT JOIN events e ON e.id = p.event_id
       WHERE p.data->'evaluation'->>'submittedAt' IS NOT NULL
       ORDER BY p.data->'evaluation'->>'submittedAt' DESC`,
    ).all<{ id: string; name: string; event_date: string | null; evaluation: string }>(),
    database().prepare(
      `SELECT p.id, e.name, e.event_date::text AS event_date
       FROM planner_events p JOIN events e ON e.id = p.event_id
       WHERE e.status <> 'cancelled' AND e.event_date < ?::date AND e.event_date >= ?::date - ${WAITING_DAYS}
         AND p.data->'evaluation'->>'submittedAt' IS NULL
       ORDER BY e.event_date DESC LIMIT 50`,
    ).bind(today, today).all<{ id: string; name: string; event_date: string }>(),
  ]);

  const reviews = stored.results.flatMap((row): Review[] => {
    const parsed = evaluationSchema.safeParse(JSON.parse(row.evaluation));
    if (!parsed.success) {
      console.error("Unreadable evaluation on planner", row.id);
      return [];
    }
    const ratings = Object.entries(parsed.data.ratings).map(([area, score]) => ({ area, score }));
    return [{
      plannerId: row.id,
      eventName: row.name || "Event",
      eventDate: row.event_date,
      submittedAt: parsed.data.submittedAt ?? null,
      average: mean(ratings.map((item) => item.score)),
      ratings,
      recommend: parsed.data.recommend,
      comments: parsed.data.comments,
    }];
  });

  const byArea = new Map<string, number[]>();
  for (const { area, score } of reviews.flatMap((review) => review.ratings)) byArea.set(area, [...(byArea.get(area) ?? []), score]);
  return {
    reviews,
    summary: {
      count: reviews.length,
      average: mean(reviews.flatMap((review) => review.ratings.map((item) => item.score))),
      recommendPercent: reviews.length ? Math.round((reviews.filter((review) => review.recommend).length / reviews.length) * 100) : null,
      areas: [...byArea].map(([area, scores]) => ({ area, average: mean(scores) ?? 0, count: scores.length })).sort((a, b) => b.average - a.average || a.area.localeCompare(b.area)),
    },
    waiting: waiting.results.map((row) => ({ plannerId: row.id, eventName: row.name || "Event", eventDate: row.event_date })),
  };
}
