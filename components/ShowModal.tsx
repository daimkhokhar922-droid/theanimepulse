"use client";

import { Check, ExternalLink, Play, Plus, Send, Star, ThumbsUp, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Show } from "@/types/show";

interface ShowModalProps {
  show: Show | null;
  saved: boolean;
  onClose: () => void;
  onToggleSaved: (show: Show) => void;
}

interface ContentLikeStats {
  viewers: number;
  likes: number;
  percentage: number | null;
}

interface ContentReview {
  rating: number;
  review: string;
  createdAt: string;
}

interface ContentReviewCollection {
  averageRating: number | null;
  reviewCount: number;
  reviews: ContentReview[];
  myReview: ContentReview | null;
}

type ReviewState = {
  slug: string;
  status: "ready" | "unavailable" | "error";
  data?: ContentReviewCollection;
};

const viewerIdKey = "streamo:viewer-id";
const viewerIdPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function getViewerId() {
  const savedId = window.localStorage.getItem(viewerIdKey);
  if (savedId && viewerIdPattern.test(savedId)) return savedId;
  const viewerId = window.crypto.randomUUID();
  window.localStorage.setItem(viewerIdKey, viewerId);
  return viewerId;
}

function formatReviewDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(date);
}

export default function ShowModal({ show, saved, onClose, onToggleSaved }: ShowModalProps) {
  const [seasonNumber, setSeasonNumber] = useState(() => show?.seasons[0]?.seasonNumber ?? 1);
  const [loadedLikeStats, setLoadedLikeStats] = useState<(ContentLikeStats & { slug: string }) | null>(null);
  const [reviewState, setReviewState] = useState<ReviewState | null>(null);
  const [selectedRating, setSelectedRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [reviewMessage, setReviewMessage] = useState("");
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const activeSeason = show?.seasons.find((season) => season.seasonNumber === seasonNumber) ?? show?.seasons[0];
  const playable = show?.seasons.some((season) => season.episodes.some((episode) => episode.streams.length > 0)) ?? false;
  const showSlug = show?.slug;
  const likeStats = showSlug && loadedLikeStats?.slug === showSlug ? loadedLikeStats : null;
  const activeReviewState = showSlug && reviewState?.slug === showSlug ? reviewState : null;
  const reviewData = activeReviewState?.data ?? null;
  const reviewStatus = activeReviewState?.status ?? "loading";

  useEffect(() => {
    if (!showSlug) return;
    let active = true;

    fetch(`/api/engagement?slug=${encodeURIComponent(showSlug)}`, { cache: "no-store" })
      .then(async (response) => response.ok ? response.json() as Promise<ContentLikeStats> : null)
      .then((stats) => {
        if (active && stats) setLoadedLikeStats({ slug: showSlug, ...stats });
      })
      .catch(() => undefined);

    return () => { active = false; };
  }, [showSlug]);

  useEffect(() => {
    if (!showSlug) return;
    let active = true;

    const loadReviews = async () => {
      try {
        const viewerId = getViewerId();
        const query = new URLSearchParams({ slug: showSlug, viewerId });
        const response = await fetch(`/api/reviews?${query}`, { cache: "no-store" });
        if (response.status === 503) {
          if (active) setReviewState({ slug: showSlug, status: "unavailable" });
          return;
        }
        if (!response.ok) throw new Error("Unable to load reviews.");

        const data = await response.json() as ContentReviewCollection;
        if (!active) return;
        setSelectedRating(data.myReview?.rating ?? 0);
        setReviewText(data.myReview?.review ?? "");
        setReviewState({ slug: showSlug, status: "ready", data });
      } catch {
        if (active) setReviewState({ slug: showSlug, status: "error" });
      }
    };

    void loadReviews();
    return () => { active = false; };
  }, [showSlug]);

  useEffect(() => {
    if (!show) return;
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    document.body.classList.add("modal-open");
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      document.body.classList.remove("modal-open");
    };
  }, [show, onClose]);

  if (!show) return null;

  const saveReview = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedRating || isSubmittingReview) return;

    setIsSubmittingReview(true);
    setReviewMessage("");
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: show.slug,
          viewerId: getViewerId(),
          rating: selectedRating,
          review: reviewText.trim(),
        }),
      });
      if (!response.ok) throw new Error("Unable to save review.");

      const data = await response.json() as ContentReviewCollection;
      setReviewState({ slug: show.slug, status: "ready", data });
      setSelectedRating(data.myReview?.rating ?? selectedRating);
      setReviewText(data.myReview?.review ?? reviewText.trim());
      setReviewMessage("Your review is published.");
    } catch {
      setReviewMessage("Could not save your review. Please try again.");
    } finally {
      setIsSubmittingReview(false);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section aria-label={`${show.title} details`} aria-modal="true" className="show-modal" role="dialog">
        <div className="modal-art" style={{ backgroundImage: `url("${show.bannerImage}")` }}>
          <div className="modal-art-shade" />
          {likeStats && <div aria-label={likeStats.percentage === null ? "No viewer ratings yet" : `${likeStats.percentage}% of viewers liked this title`} className="backdrop-like-badge"><ThumbsUp fill="currentColor" size={14} />{likeStats.percentage === null ? <span>No viewer ratings yet</span> : <><strong>{likeStats.percentage}%</strong><span>of viewers liked</span></>}</div>}
          <button aria-label="Close details" className="modal-close" onClick={onClose} type="button"><X size={20} /></button>
          <div className="modal-art-title"><span>THE ANIME PULSE ORIGINALS</span><h2>{show.title}</h2></div>
        </div>
        <div className="modal-body">
          <div className="modal-summary">
            <div className="modal-actions">
              {playable && <Link className="button button-primary" href={`/watch/${show.slug}?season=1&episode=1`} onClick={onClose}><Play fill="currentColor" size={17} /> Play</Link>}
              {show.tmdbUrl && <a className="button button-glass" href={show.tmdbUrl} rel="noreferrer" target="_blank"><ExternalLink size={17} /> TMDB details</a>}
              <button aria-label={saved ? "Remove from My List" : "Add to My List"} className={`round-action ${saved ? "is-saved" : ""}`} onClick={() => onToggleSaved(show)} type="button">{saved ? <Check size={19} /> : <Plus size={19} />}</button>
            </div>
            <div className="modal-meta"><span>{show.year}</span><span className="meta-rating">{show.rating}</span><span>HD</span></div>
            <p>{show.description}</p>
            <div className="genre-line"><span>Genres:</span> {show.genres.join(", ")}</div>
            <div className="genre-line"><span>Audio:</span> {show.language} <i /> English Original</div>
          </div>
          <section aria-labelledby="review-heading" className="review-section">
            <div className="review-section-heading">
              <div><span className="row-eyebrow">COMMUNITY</span><h3 id="review-heading">Ratings &amp; Reviews</h3></div>
              {reviewData && <div className="review-average"><Star aria-hidden="true" fill="currentColor" size={17} /><strong>{reviewData.averageRating?.toFixed(1) ?? "-"}</strong><span>{reviewData.reviewCount} {reviewData.reviewCount === 1 ? "review" : "reviews"}</span></div>}
            </div>
            {reviewStatus === "loading" && <p className="review-notice">Loading reviews...</p>}
            {reviewStatus === "unavailable" && <p className="review-notice">Community reviews are temporarily unavailable.</p>}
            {reviewStatus === "error" && <p className="review-notice">Could not load reviews. Please try again later.</p>}
            {reviewStatus === "ready" && reviewData && <>
              <form className="review-form" onSubmit={saveReview}>
                <div aria-label="Your rating" className="review-rating-picker" role="group">
                  <span>Your rating</span>
                  <div>{[1, 2, 3, 4, 5].map((rating) => <button aria-label={`${rating} star${rating === 1 ? "" : "s"}`} aria-pressed={selectedRating === rating} className={selectedRating >= rating ? "is-selected" : ""} key={rating} onClick={() => setSelectedRating(rating)} type="button"><Star fill="currentColor" size={20} /></button>)}</div>
                </div>
                <label className="review-field">Your review<textarea maxLength={500} onChange={(event) => setReviewText(event.target.value)} placeholder="What did you think?" required rows={3} value={reviewText} /></label>
                <button className="review-submit" disabled={!selectedRating || isSubmittingReview} type="submit"><Send aria-hidden="true" size={15} />{isSubmittingReview ? "Publishing..." : reviewData.myReview ? "Update review" : "Publish review"}</button>
              </form>
              {reviewMessage && <p aria-live="polite" className="review-message">{reviewMessage}</p>}
              <div aria-label="Recent community reviews" className="review-list">
                {reviewData.reviews.length ? reviewData.reviews.map((item, index) => (
                  <article className="review-item" key={`${item.createdAt}-${index}`}>
                    <div className="review-item-heading"><span aria-label={`${item.rating} out of 5 stars`} className="review-stars">{[1, 2, 3, 4, 5].map((star) => <Star aria-hidden="true" fill={star <= item.rating ? "currentColor" : "none"} key={star} size={13} />)}</span><time dateTime={item.createdAt}>{formatReviewDate(item.createdAt)}</time></div>
                    <p>{item.review}</p>
                  </article>
                )) : <p className="review-notice">No reviews yet. Be the first to share one.</p>}
              </div>
            </>}
          </section>
          {show.seasons.length > 0 && <div className="episode-heading">
            <div><span className="row-eyebrow">WATCH THE STORY</span><h3>Episodes &amp; More</h3></div>
            <label className="season-select-label">
              <span className="visually-hidden">Choose season</span>
              <select onChange={(event) => setSeasonNumber(Number(event.target.value))} value={activeSeason?.seasonNumber}>
                {show.seasons.map((season) => <option key={season.seasonNumber} value={season.seasonNumber}>{season.title}</option>)}
              </select>
            </label>
          </div>}
          {show.seasons.length > 0 && <div className="episode-list">
            {activeSeason?.episodes.map((episode) => (
              <Link className="modal-episode" href={`/watch/${show.slug}?season=${activeSeason.seasonNumber}&episode=${episode.episodeNumber}`} key={episode.episodeNumber} onClick={onClose}>
                <span className="episode-number">{String(episode.episodeNumber).padStart(2, "0")}</span>
                <span className="episode-image" style={{ backgroundImage: `url("${episode.thumbnail}")` }}><Play fill="currentColor" size={18} /></span>
                <span className="episode-copy"><b>{episode.title}</b><small>Episode {episode.episodeNumber}</small></span>
                <span className="episode-duration">{episode.duration}</span>
              </Link>
            ))}
          </div>}
        </div>
      </section>
    </div>
  );
}