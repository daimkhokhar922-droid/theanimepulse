"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";

export default function AdminPage() {
  const [status, setStatus] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setStatus(null);

    const form = event.currentTarget;
    const data = new FormData(form);

    try {
      const response = await fetch("/api/catalog", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(data.get("adminToken") ? { "x-admin-token": String(data.get("adminToken")) } : {}),
        },
        body: JSON.stringify({
          title: data.get("title"),
          kind: data.get("kind"),
          year: Number(data.get("year")),
          rating: data.get("rating"),
          language: data.get("language"),
          genre: data.get("genre"),
          description: data.get("description"),
          poster: data.get("poster"),
          backdrop: data.get("backdrop") || data.get("poster"),
          streamUrl: data.get("streamUrl"),
          streamType: data.get("streamType"),
          duration: data.get("duration"),
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not upload the title.");

      setStatus({ type: "success", message: `Uploaded “${String(data.get("title"))}” successfully.` });
      form.reset();
    } catch (error) {
      setStatus({ type: "error", message: error instanceof Error ? error.message : "Could not upload the title." });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="admin-page">
      <header className="admin-header">
        <Link className="admin-brand" href="/"><span>THE ANIME</span><b>PULSE</b></Link>
        <Link className="admin-back" href="/">← Back to browse</Link>
      </header>

      <section className="admin-card">
        <div className="admin-heading">
          <span>CONTENT UPLOAD</span>
          <h1>Add a new title</h1>
          <p>Add a movie, series, anime, or K-drama to the local catalog.</p>
        </div>

        <form className="admin-form" onSubmit={handleSubmit}>
          <label><span>Title</span><input name="title" placeholder="Movie or show title" required /></label>
          <div className="admin-grid">
            <label><span>Category</span><select name="kind" defaultValue="Movie"><option>Movie</option><option>Series</option><option>Anime</option><option>K-Drama</option><option>Cartoons</option></select></label>
            <label><span>Release year</span><input name="year" placeholder="2026" type="number" min="1900" max="2100" required /></label>
          </div>
          <div className="admin-grid">
            <label><span>Rating</span><input name="rating" placeholder="PG-13" /></label>
            <label><span>Duration</span><input name="duration" placeholder="2h 10m / 45m" /></label>
          </div>
          <label><span>Language</span><input name="language" defaultValue="Hindi Dubbed" /></label>
          <label><span>Genres</span><input name="genre" placeholder="Action, Drama, Thriller" /></label>
          <label><span>Description</span><textarea name="description" placeholder="Short synopsis" rows={4} /></label>
          <label><span>Poster URL</span><input name="poster" placeholder="https://.../poster.jpg" type="url" required /></label>
          <label><span>Backdrop URL</span><input name="backdrop" placeholder="https://.../backdrop.jpg" type="url" /></label>
          <div className="admin-grid">
            <label><span>Stream type</span><select name="streamType" defaultValue="mp4"><option value="mp4">MP4</option><option value="hls">HLS</option></select></label>
            <label><span>Stream URL</span><input name="streamUrl" placeholder="https://.../video.mp4" type="url" required /></label>
          </div>
          <label><span>Admin token</span><input name="adminToken" placeholder="Upload token (if configured)" type="password" /></label>

          {status ? <div className={`admin-status ${status.type}`} role="status">{status.message}</div> : null}
          <button className="admin-submit" disabled={submitting} type="submit">{submitting ? "Uploading…" : "Upload title"}</button>
        </form>
      </section>
    </main>
  );
}
