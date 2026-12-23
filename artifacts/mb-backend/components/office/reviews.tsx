"use client";

import { dayLabel, DeskHead, Stat, useDesk } from "@/components/office/desk-kit";
import type { ReviewDesk } from "@/lib/reviews";

const link = (id: string) => `/admin/planner/${id}?room=documents`;

export function ReviewsView() {
  const { desk, error } = useDesk<ReviewDesk>("/api/admin/reviews");
  return (
    <div className="pl">
      <div className="pl-wrap">
        <DeskHead kicker="Business" title="Client reviews">
          What clients said in their portal after the event, all in one place. Only the office sees this page. Nothing here goes on the website by itself.
        </DeskHead>
        {error && <p className="pl-warn" role="alert">{error}</p>}
        {!desk ? (error ? null : <p className="pl-empty">Loading…</p>) : (
          <>
            <div className="of-stats of-stats-grid">
              <Stat label="Reviews" value={String(desk.summary.count)} />
              <Stat label="Average score" value={desk.summary.average === null ? "None yet" : `${desk.summary.average.toFixed(1)} of 5`} />
              <Stat label="Would recommend you" value={desk.summary.recommendPercent === null ? "None yet" : `${desk.summary.recommendPercent}%`} />
            </div>
            {desk.summary.areas.length ? (
              <section className="pl-card">
                <h2 className="pl-h3">Score by area</h2>
                {desk.summary.areas.map((area) => (
                  <div className="pl-row" key={area.area}><span className="t">{area.area} <small>· {area.count} answer{area.count === 1 ? "" : "s"}</small></span><strong>{area.average.toFixed(1)}</strong></div>
                ))}
              </section>
            ) : null}
            {desk.waiting.length ? (
              <details className="pl-card">
                <summary>{desk.waiting.length} recent event{desk.waiting.length === 1 ? " has" : "s have"} no review yet</summary>
                {desk.waiting.map((item) => <div className="pl-row" key={item.plannerId}><a className="t" href={link(item.plannerId)}>{item.eventName}</a><small>{dayLabel(item.eventDate)}</small></div>)}
              </details>
            ) : null}
            <h2 className="pl-h3">All reviews</h2>
            {desk.reviews.length ? desk.reviews.map((review) => (
              <section className="pl-card" key={review.plannerId}>
                <div className="pl-row">
                  <span className="t"><a href={link(review.plannerId)}><strong>{review.eventName}</strong></a> <small>{dayLabel(review.eventDate)} · sent {dayLabel(review.submittedAt)}</small></span>
                  {review.average === null ? null : <strong>{review.average.toFixed(1)} of 5</strong>}
                  <span className={`pl-tag ${review.recommend ? "ok" : "bad"}`}>{review.recommend ? "Would recommend" : "Would not recommend"}</span>
                </div>
                {review.comments ? <p className="pl-intro" style={{ whiteSpace: "pre-wrap" }}>{review.comments}</p> : null}
                <small>{review.ratings.map((rating) => `${rating.area}: ${rating.score}`).join(" · ")}</small>
              </section>
            )) : <p className="pl-empty">No reviews yet. Clients can send one from the Evaluation tab in their portal.</p>}
          </>
        )}
      </div>
    </div>
  );
}
