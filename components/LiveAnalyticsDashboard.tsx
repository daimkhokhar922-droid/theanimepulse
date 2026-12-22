"use client";

import {
  Activity,
  ArrowLeft,
  Eye,
  Flame,
  Radio,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface LiveShow {
  slug: string;
  title: string;
  type: string;
  viewers: number;
}

interface TopShow {
  slug: string;
  title: string;
  type: string;
  views: number;
  reach: number;
}

interface MissingQuery {
  query: string;
  count: number;
}

interface StatsResponse {
  configured: boolean;
  liveCount: number;
  totalViews: number;
  totalReach: number;
  liveNow: LiveShow[];
  topShows: TopShow[];
  missingSearches: MissingQuery[];
}

async function fetchAnalyticsStats(): Promise<StatsResponse | null> {
  try {
    const res = await fetch("/api/analytics/stats", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as StatsResponse;
  } catch {
    return null;
  }
}

export default function LiveAnalyticsDashboard() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    const data = await fetchAnalyticsStats();
    if (data) setStats(data);
    window.setTimeout(() => setRefreshing(false), 350);
  }, []);

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      const data = await fetchAnalyticsStats();
      if (!cancelled && data) {
        setStats(data);
      }
    };

    void run();
    const timer = window.setInterval(() => {
      void run();
    }, 15000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, []);

  const maxViews = Math.max(1, ...(stats?.topShows.map((s) => s.views) ?? [1]));
  const maxMissing = Math.max(
    1,
    ...(stats?.missingSearches.map((m) => m.count) ?? [1]),
  );

  return (
    <div className="ap-analytics-page">
      <style>{`
        .ap-analytics-page {
          min-height: 100vh;
          background:
            radial-gradient(900px 420px at 8% -5%, rgba(229, 9, 20, 0.22), transparent 60%),
            radial-gradient(700px 380px at 95% 5%, rgba(185, 28, 28, 0.14), transparent 55%),
            #09090b;
          color: #f4f4f5;
          font-family: inherit;
          padding-bottom: 56px;
        }

        .ap-analytics-header {
          position: sticky;
          top: 0;
          z-index: 30;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          padding: 16px 28px;
          background: rgba(9, 9, 11, 0.82);
          backdrop-filter: blur(12px);
          border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        }

        .ap-back-link {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          color: #e4e4e7;
          text-decoration: none;
          font-size: 0.9rem;
          font-weight: 500;
          padding: 8px 14px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.05);
          border: 1px solid rgba(255, 255, 255, 0.1);
          transition: all 0.2s ease;
        }

        .ap-back-link:hover {
          background: rgba(229, 9, 20, 0.18);
          border-color: rgba(229, 9, 20, 0.5);
          color: #fff;
        }

        .ap-brand {
          letter-spacing: 0.14em;
          font-size: 0.95rem;
          color: #fff;
          text-transform: uppercase;
        }

        .ap-brand b {
          color: #e50914;
        }

        .ap-live-pill {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 6px 12px;
          border-radius: 999px;
          font-size: 0.78rem;
          font-weight: 600;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: #fecaca;
          background: rgba(229, 9, 20, 0.16);
          border: 1px solid rgba(229, 9, 20, 0.42);
        }

        .ap-pulse-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #ff2a36;
          box-shadow: 0 0 0 0 rgba(255, 42, 54, 0.8);
          animation: apPulse 1.8s infinite;
        }

        .ap-container {
          max-width: 1180px;
          margin: 0 auto;
          padding: 36px 24px 0;
        }

        .ap-hero {
          display: flex;
          flex-wrap: wrap;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 28px;
          animation: apFadeUp 0.5s ease both;
        }

        .ap-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          font-size: 0.75rem;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: #ff4752;
          margin-bottom: 8px;
        }

        .ap-title {
          margin: 0;
          font-size: clamp(1.7rem, 3vw, 2.35rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          color: #fff;
        }

        .ap-subtitle {
          margin: 6px 0 0;
          color: #a1a1aa;
          font-size: 0.95rem;
        }

        .ap-refresh-btn {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          padding: 9px 16px;
          border-radius: 10px;
          border: 1px solid rgba(255, 255, 255, 0.12);
          background: rgba(255, 255, 255, 0.04);
          color: #f4f4f5;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .ap-refresh-btn:hover {
          background: rgba(229, 9, 20, 0.2);
          border-color: rgba(229, 9, 20, 0.55);
        }

        .ap-spin {
          animation: apSpin 0.8s linear infinite;
        }

        .ap-alert {
          margin-bottom: 24px;
          padding: 14px 18px;
          border-radius: 12px;
          background: rgba(229, 9, 20, 0.12);
          border: 1px solid rgba(229, 9, 20, 0.45);
          color: #fecaca;
          font-size: 0.9rem;
          animation: apFadeUp 0.55s ease both;
        }

        .ap-kpi-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 26px;
        }

        .ap-kpi-card {
          position: relative;
          overflow: hidden;
          border-radius: 16px;
          padding: 22px;
          background: linear-gradient(160deg, rgba(24, 24, 27, 0.92), rgba(12, 12, 15, 0.95));
          border: 1px solid rgba(255, 255, 255, 0.08);
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
          animation: apFadeUp 0.6s ease both;
        }

        .ap-kpi-card:nth-child(2) { animation-delay: 0.08s; }
        .ap-kpi-card:nth-child(3) { animation-delay: 0.16s; }

        .ap-kpi-card::before {
          content: "";
          position: absolute;
          top: 0;
          left: 0;
          right: 0;
          height: 2px;
          background: linear-gradient(90deg, transparent, #e50914, transparent);
          opacity: 0.75;
        }

        .ap-kpi-card:hover {
          transform: translateY(-4px);
          border-color: rgba(229, 9, 20, 0.45);
          box-shadow: 0 14px 36px rgba(229, 9, 20, 0.14);
        }

        .ap-kpi-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          color: #a1a1aa;
          font-size: 0.78rem;
          font-weight: 700;
          letter-spacing: 0.09em;
          text-transform: uppercase;
        }

        .ap-kpi-icon {
          width: 34px;
          height: 34px;
          border-radius: 10px;
          display: grid;
          place-items: center;
          color: #ff4752;
          background: rgba(229, 9, 20, 0.14);
          border: 1px solid rgba(229, 9, 20, 0.3);
        }

        .ap-kpi-value {
          margin: 14px 0 4px;
          font-size: clamp(2rem, 4vw, 2.75rem);
          font-weight: 800;
          line-height: 1;
          color: #fff;
          font-variant-numeric: tabular-nums;
        }

        .ap-kpi-value.is-red {
          color: #ff3b47;
          text-shadow: 0 0 24px rgba(229, 9, 20, 0.45);
        }

        .ap-kpi-hint {
          margin: 0;
          font-size: 0.8rem;
          color: #71717a;
        }

        .ap-panels-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }

        .ap-panel {
          border-radius: 16px;
          padding: 22px;
          background: linear-gradient(180deg, rgba(20, 20, 24, 0.9), rgba(11, 11, 14, 0.94));
          border: 1px solid rgba(255, 255, 255, 0.08);
          min-height: 260px;
          display: flex;
          flex-direction: column;
          animation: apFadeUp 0.65s ease both;
        }

        .ap-panel:nth-child(2) { animation-delay: 0.1s; }
        .ap-panel:nth-child(3) { animation-delay: 0.18s; }

        .ap-panel-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding-bottom: 14px;
          margin-bottom: 16px;
          border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        }

        .ap-panel-title {
          margin: 0;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          font-size: 1rem;
          font-weight: 700;
          color: #fff;
        }

        .ap-panel-title svg {
          color: #e50914;
        }

        .ap-count-badge {
          font-size: 0.72rem;
          font-weight: 700;
          padding: 3px 9px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.06);
          color: #d4d4d8;
        }

        .ap-list {
          list-style: none;
          padding: 0;
          margin: 0;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }

        .ap-item {
          display: flex;
          flex-direction: column;
          gap: 6px;
          padding: 10px 12px;
          border-radius: 10px;
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.05);
          transition: background 0.2s ease, border-color 0.2s ease;
        }

        .ap-item:hover {
          background: rgba(229, 9, 20, 0.08);
          border-color: rgba(229, 9, 20, 0.3);
        }

        .ap-item-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          font-size: 0.88rem;
        }

        .ap-item-link {
          color: #f4f4f5;
          text-decoration: none;
          font-weight: 600;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .ap-item-link:hover {
          color: #ff4752;
        }

        .ap-item-meta {
          flex-shrink: 0;
          font-size: 0.76rem;
          color: #a1a1aa;
          font-variant-numeric: tabular-nums;
        }

        .ap-live-tag {
          flex-shrink: 0;
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-size: 0.72rem;
          font-weight: 700;
          color: #ff6b73;
          background: rgba(229, 9, 20, 0.16);
          border: 1px solid rgba(229, 9, 20, 0.35);
          padding: 2px 8px;
          border-radius: 999px;
        }

        .ap-bar-track {
          width: 100%;
          height: 5px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.08);
          overflow: hidden;
        }

        .ap-bar-fill {
          height: 100%;
          border-radius: 999px;
          background: linear-gradient(90deg, #991b1b, #e50914, #ff4d58);
          transition: width 0.6s ease;
        }

        .ap-empty {
          margin: auto 0;
          padding: 26px 12px;
          text-align: center;
          color: #71717a;
          font-size: 0.88rem;
          border: 1px dashed rgba(255, 255, 255, 0.1);
          border-radius: 12px;
        }

        .ap-loading {
          min-height: 100vh;
          display: grid;
          place-items: center;
          background: #09090b;
          color: #e4e4e7;
          font-size: 1rem;
          gap: 12px;
        }

        .ap-loader-ring {
          width: 36px;
          height: 36px;
          border-radius: 50%;
          border: 3px solid rgba(229, 9, 20, 0.25);
          border-top-color: #e50914;
          animation: apSpin 0.8s linear infinite;
          margin: 0 auto 12px;
        }

        @keyframes apPulse {
          0% { box-shadow: 0 0 0 0 rgba(255, 42, 54, 0.75); }
          70% { box-shadow: 0 0 0 9px rgba(255, 42, 54, 0); }
          100% { box-shadow: 0 0 0 0 rgba(255, 42, 54, 0); }
        }

        @keyframes apFadeUp {
          from { opacity: 0; transform: translateY(14px); }
          to { opacity: 1; transform: translateY(0); }
        }

        @keyframes apSpin {
          to { transform: rotate(360deg); }
        }

        @media (max-width: 960px) {
          .ap-kpi-grid,
          .ap-panels-grid {
            grid-template-columns: 1fr;
          }
          .ap-analytics-header {
            padding: 14px 16px;
          }
          .ap-brand {
            display: none;
          }
        }
      `}</style>

      <header className="ap-analytics-header">
        <Link className="ap-back-link" href="/">
          <ArrowLeft size={16} />
          <span>Back to browse</span>
        </Link>
        <div className="ap-brand">
          THE ANIME <b>PULSE</b>
        </div>
        <div className="ap-live-pill">
          <span className="ap-pulse-dot" />
          Live · 15s
        </div>
      </header>

      {!stats ? (
        <div className="ap-loading">
          <div>
            <div className="ap-loader-ring" />
            <div>Loading live analytics...</div>
          </div>
        </div>
      ) : (
        <main className="ap-container">
          <div className="ap-hero">
            <div>
              <div className="ap-eyebrow">
                <Activity size={14} /> Real-Time Telemetry
              </div>
              <h1 className="ap-title">Live Website Analytics</h1>
              <p className="ap-subtitle">
                Abhi kaun sa show play ho raha hai, total views, reach aur missing searches.
              </p>
            </div>
            <button
              className="ap-refresh-btn"
              onClick={() => void handleRefresh()}
              type="button"
            >
              <RefreshCw className={refreshing ? "ap-spin" : ""} size={15} />
              Refresh Now
            </button>
          </div>

          {!stats.configured && (
            <div className="ap-alert">
              Upstash Redis env variables abhi set nahi hain. Vercel mein Upstash Redis connect karte hi real-time stats live update hone lagenge.
            </div>
          )}

          <section className="ap-kpi-grid">
            <div className="ap-kpi-card">
              <div className="ap-kpi-top">
                <span>Playing Right Now</span>
                <div className="ap-kpi-icon">
                  <Radio size={17} />
                </div>
              </div>
              <div className="ap-kpi-value is-red">{stats.liveCount}</div>
              <p className="ap-kpi-hint">Active concurrent streams (CCU)</p>
            </div>

            <div className="ap-kpi-card">
              <div className="ap-kpi-top">
                <span>Total Views</span>
                <div className="ap-kpi-icon">
                  <Eye size={17} />
                </div>
              </div>
              <div className="ap-kpi-value">{stats.totalViews}</div>
              <p className="ap-kpi-hint">Cumulative video plays</p>
            </div>

            <div className="ap-kpi-card">
              <div className="ap-kpi-top">
                <span>Estimated Reach</span>
                <div className="ap-kpi-icon">
                  <Users size={17} />
                </div>
              </div>
              <div className="ap-kpi-value">{stats.totalReach}</div>
              <p className="ap-kpi-hint">Unique viewer sessions</p>
            </div>
          </section>

          <section className="ap-panels-grid">
            <div className="ap-panel">
              <div className="ap-panel-head">
                <h2 className="ap-panel-title">
                  <Radio size={17} /> Live Playing Now
                </h2>
                <span className="ap-count-badge">{stats.liveNow.length}</span>
              </div>
              {stats.liveNow.length === 0 ? (
                <div className="ap-empty">Abhi koi active stream nahi chal raha.</div>
              ) : (
                <ul className="ap-list">
                  {stats.liveNow.map((item) => (
                    <li className="ap-item" key={item.slug}>
                      <div className="ap-item-row">
                        <Link className="ap-item-link" href={`/watch/${item.slug}`}>
                          {item.title}
                        </Link>
                        <span className="ap-live-tag">
                          <span className="ap-pulse-dot" />
                          {item.viewers} live
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ap-panel">
              <div className="ap-panel-head">
                <h2 className="ap-panel-title">
                  <Flame size={17} /> Most Watched & Reach
                </h2>
                <span className="ap-count-badge">{stats.topShows.length}</span>
              </div>
              {stats.topShows.length === 0 ? (
                <div className="ap-empty">Abhi views data collect ho raha hai.</div>
              ) : (
                <ul className="ap-list">
                  {stats.topShows.map((item, idx) => (
                    <li className="ap-item" key={item.slug}>
                      <div className="ap-item-row">
                        <Link className="ap-item-link" href={`/watch/${item.slug}`}>
                          {idx + 1}. {item.title}
                        </Link>
                        <span className="ap-item-meta">
                          {item.views} views · {item.reach} reach
                        </span>
                      </div>
                      <div className="ap-bar-track">
                        <div
                          className="ap-bar-fill"
                          style={{
                            width: `${Math.max(8, Math.round((item.views / maxViews) * 100))}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="ap-panel">
              <div className="ap-panel-head">
                <h2 className="ap-panel-title">
                  <Search size={17} /> Missing Searches
                </h2>
                <span className="ap-count-badge">{stats.missingSearches.length}</span>
              </div>
              {stats.missingSearches.length === 0 ? (
                <div className="ap-empty">Koi missing search record nahi hai.</div>
              ) : (
                <ul className="ap-list">
                  {stats.missingSearches.map((item) => (
                    <li className="ap-item" key={item.query}>
                      <div className="ap-item-row">
                        <span className="ap-item-link" style={{ textTransform: "capitalize" }}>
                          {item.query}
                        </span>
                        <span className="ap-item-meta">{item.count} searches</span>
                      </div>
                      <div className="ap-bar-track">
                        <div
                          className="ap-bar-fill"
                          style={{
                            width: `${Math.max(8, Math.round((item.count / maxMissing) * 100))}%`,
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </main>
      )}
    </div>
  );
}